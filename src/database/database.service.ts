import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  loadDb,
  saveDb,
  filterByTenant,
  calculateNetPayout,
} from './db-engine';

@Injectable()
export class DatabaseService {
  getDb(): any {
    return loadDb();
  }

  persist(db: any): void {
    saveDb(db);
  }

  filterTenant<T = any>(list: T[], tenantId?: string): T[] {
    return filterByTenant(list || [], tenantId || 'TENANT-KSA-01');
  }

  computeNetPayout(paystub: any): number {
    return calculateNetPayout(paystub);
  }

  appendImmutableLedgerEntry(
    db: any,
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
    const prevHash =
      db.ledger_entries && db.ledger_entries[0]
        ? db.ledger_entries[0].sha256_hash
        : '0000000000000000000000000000000000000000000000000000000000000000';
    const id = 'GL-2025-' + Math.floor(100000 + Math.random() * 900000);
    const sha256_hash = crypto
      .createHash('sha256')
      .update(`${id}:${params.entryType}:${params.amountSar}:${prevHash}`)
      .digest('hex');

    const entry = {
      id,
      tenant_id: params.tenantId || 'TENANT-KSA-01',
      timestamp: new Date().toISOString(),
      entry_type: params.entryType,
      account_debit: params.accountDebit,
      account_credit: params.accountCredit,
      amount_sar: Number(params.amountSar || 0),
      entity_ref: params.entityRef,
      performer: params.performer || 'م. فهد السديري (NestJS Core)',
      prev_hash: prevHash,
      sha256_hash,
      immutable_verified: true,
    };

    if (!db.ledger_entries) db.ledger_entries = [];
    db.ledger_entries.unshift(entry);
    return entry;
  }
}
