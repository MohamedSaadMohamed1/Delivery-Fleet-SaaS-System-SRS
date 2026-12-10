import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL 16 (RLS Enforced via asateel_app role)');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Executes a Prisma interactive transaction strictly scoped to `tenantId`
   * via PostgreSQL Row-Level Security (`SET LOCAL app.current_tenant`).
   * NEVER falls back to any default tenant.
   */
  async withTenant<T>(
    tenantId: string | undefined | null,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const cleanTenant = (tenantId || '').trim();
    if (!cleanTenant) {
      throw new UnauthorizedException('معرّف الشركة (Tenant Context) مفقود — يرجى تسجيل الدخول');
    }

    return this.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant', ${cleanTenant}, true)`;
        await tx.$executeRaw`SELECT set_config('app.auth_bypass', 'false', true)`;
        return fn(tx);
      },
      { maxWait: 15000, timeout: 20000 },
    );
  }

  /**
   * Explicit narrow bypass ONLY for pre-authentication lookups (login, register, refresh, driver auth).
   * Scoped strictly to `SET LOCAL` inside a single transaction.
   */
  async withAuthBypass<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.auth_bypass', 'true', true)`;
        return fn(tx);
      },
      { maxWait: 15000, timeout: 20000 },
    );
  }

  /**
   * Concurrency-safe immutable ledger insertion using PostgreSQL row-level locking
   * (`SELECT ... FOR UPDATE`) to guarantee a strictly linear SHA-256 hash chain under load.
   */
  async appendImmutableLedgerEntryTx(
    tx: Prisma.TransactionClient,
    params: {
      tenantId: string;
      entryType: string;
      accountDebit: string;
      accountCredit: string;
      amountSar: number;
      entityRef: string;
      performer?: string;
    },
  ) {
    // Per-tenant advisory transaction lock guarantees strictly linear SHA-256 chaining under concurrent INSERTs
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${params.tenantId}))`;

    const lastRows = await tx.$queryRaw<Array<{ sha256_hash: string }>>`
      SELECT "sha256_hash"
      FROM "ledger_entries"
      WHERE "tenant_id" = ${params.tenantId}
      ORDER BY "seq" DESC
      LIMIT 1
      FOR UPDATE
    `;

    const prevHash =
      lastRows.length > 0 && lastRows[0].sha256_hash
        ? lastRows[0].sha256_hash
        : '0000000000000000000000000000000000000000000000000000000000000000';

    const id = `GL-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const amount = Number(params.amountSar || 0);
    const sha256_hash = crypto
      .createHash('sha256')
      .update(`${id}:${params.tenantId}:${params.entryType}:${amount}:${prevHash}`)
      .digest('hex');

    return tx.ledgerEntry.create({
      data: {
        id,
        tenant_id: params.tenantId,
        timestamp: new Date(),
        entry_type: params.entryType,
        account_debit: params.accountDebit,
        account_credit: params.accountCredit,
        amount_sar: amount,
        entity_ref: params.entityRef,
        performer: params.performer || 'Asateel Enterprise Core',
        prev_hash: prevHash,
        sha256_hash,
        immutable_verified: true,
      },
    });
  }
}
