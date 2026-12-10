import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { Observable, of } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../services/redis.service';

const IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60; // 24 hours

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(
    private readonly redis: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();

    if (!req || !['POST', 'PUT'].includes(String(req.method || '').toUpperCase())) {
      return next.handle();
    }

    const rawKey = req.headers?.['idempotency-key'] || req.headers?.['x-idempotency-key'];
    const idempotencyKey = typeof rawKey === 'string' ? rawKey.trim() : '';
    const tenantId = req.user?.tenantId;

    if (!idempotencyKey || !tenantId || idempotencyKey.length > 128) {
      return next.handle();
    }

    const cacheKey = `idem:${tenantId}:${idempotencyKey}`;

    // 1. Fast-path check in Redis
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        res.setHeader('X-Idempotency-Replayed', 'true');
        return of(parsed);
      } catch {
        // continue to DB check
      }
    }

    // 2. Durable check in PostgreSQL (tenant-isolated RLS)
    try {
      const existing = await this.prisma.withTenant(tenantId, (tx) =>
        tx.idempotencyRecord.findUnique({
          where: {
            tenant_id_key: {
              tenant_id: tenantId,
              key: idempotencyKey,
            },
          },
        }),
      );
      if (existing && existing.expires_at > new Date()) {
        await this.redis.set(
          cacheKey,
          JSON.stringify(existing.response_json),
          IDEMPOTENCY_TTL_SECONDS,
        );
        res.setHeader('X-Idempotency-Replayed', 'true');
        return of(existing.response_json);
      }
    } catch (err: any) {
      this.logger.warn(`Idempotency lookup skipped: ${err?.message || err}`);
    }

    // 3. Execute handler once and persist idempotent response
    return next.handle().pipe(
      mergeMap(async (body) => {
        try {
          const serialized = JSON.stringify(body ?? {});
          await this.redis.set(cacheKey, serialized, IDEMPOTENCY_TTL_SECONDS);
          const expiresAt = new Date(Date.now() + IDEMPOTENCY_TTL_SECONDS * 1000);
          await this.prisma.withTenant(tenantId, (tx) =>
            tx.idempotencyRecord.upsert({
              where: {
                tenant_id_key: {
                  tenant_id: tenantId,
                  key: idempotencyKey,
                },
              },
              update: {
                response_json: body ?? {},
                status_code: res.statusCode || 200,
                expires_at: expiresAt,
              },
              create: {
                id: `IDEM-${crypto.randomUUID()}`,
                tenant_id: tenantId,
                key: idempotencyKey,
                method: req.method,
                path: req.originalUrl || req.url || '',
                status_code: res.statusCode || 200,
                response_json: body ?? {},
                expires_at: expiresAt,
              },
            }),
          );
        } catch (err: any) {
          this.logger.warn(`Idempotency persist warning: ${err?.message || err}`);
        }
        return body;
      }),
    );
  }
}
