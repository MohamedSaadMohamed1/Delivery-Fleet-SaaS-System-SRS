import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../common/services/redis.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { FinanceService } from './finance.service';
import { buildUtf8Csv, buildXlsxWorkbook } from './xlsx-builder.util';

export type PayrollExportFormat = 'XLSX' | 'CSV' | 'SIF';

export interface PayrollExportJobRecord {
  id: string;
  tenant_id: string;
  period: string;
  format: PayrollExportFormat;
  status: 'QUEUED' | 'CALCULATING' | 'GENERATING_FILE' | 'UPLOADING_S3' | 'COMPLETED' | 'FAILED';
  progress: number;
  stage_label: string;
  processed_drivers: number;
  total_drivers: number;
  total_net_payout_sar: number;
  total_contract_revenue_sar: number;
  file_key: string | null;
  filename: string | null;
  file_size_bytes: number;
  ledger_hash: string | null;
  requested_by: string;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

const JOB_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days history in Redis
const MAX_HISTORY_PER_TENANT = 40;

export function getPreviousMonthPeriod(refDate = new Date()): string {
  const d = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth() - 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

@Injectable()
export class PayrollExportService {
  private readonly logger = new Logger(PayrollExportService.name);

  constructor(
    private readonly financeService: FinanceService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly realtime: RealtimeEventsService,
  ) {}

  private jobKey(tenantId: string, jobId: string) {
    return `payroll:job:${tenantId}:${jobId}`;
  }

  private indexKey(tenantId: string) {
    return `payroll:jobs:index:${tenantId}`;
  }

  private lockKey(tenantId: string, period: string, format: string) {
    return `lock:payroll:export:${tenantId}:${period}:${format}`;
  }

  private async saveJob(job: PayrollExportJobRecord): Promise<void> {
    await this.redis.set(this.jobKey(job.tenant_id, job.id), JSON.stringify(job), JOB_TTL_SECONDS);
  }

  private async appendJobToIndex(tenantId: string, jobId: string): Promise<void> {
    const raw = await this.redis.get(this.indexKey(tenantId));
    let ids: string[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) ids = parsed;
      } catch {
        ids = [];
      }
    }
    const next = [jobId, ...ids.filter((x) => x !== jobId)].slice(0, MAX_HISTORY_PER_TENANT);
    await this.redis.set(this.indexKey(tenantId), JSON.stringify(next), JOB_TTL_SECONDS);
  }

  private async hydrateJob(tenantId: string, job: PayrollExportJobRecord) {
    const downloadUrl = job.file_key
      ? await this.storage.getTenantSignedUrl(tenantId, job.file_key).catch(() => null)
      : null;
    return { ...job, download_url: downloadUrl };
  }

  /**
   * Non-blocking 202 Accepted entry point:
   * - Defaults to PREVIOUS MONTH (e.g. 2026-11 when today is 2026-12)
   * - Acquires Redis distributed lock to prevent duplicate parallel computations
   * - Schedules chunked worker off the HTTP request cycle via setImmediate
   */
  async enqueueExportJob(
    authUser: AuthenticatedUser,
    body: { period?: string; format?: string; recalculate?: boolean } = {},
  ) {
    const period =
      body.period && /^\d{4}-\d{2}$/.test(body.period.trim())
        ? body.period.trim()
        : getPreviousMonthPeriod();
    const rawFmt = String(body.format || 'XLSX').trim().toUpperCase();
    const format: PayrollExportFormat =
      rawFmt === 'SIF' ? 'SIF' : rawFmt === 'CSV' ? 'CSV' : 'XLSX';
    const shouldRecalculate = body.recalculate !== false;

    const lock = this.lockKey(authUser.tenantId, period, format);
    const jobId = `PEXP-${period.replace('-', '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const acquired = await this.redis.acquireLock(lock, jobId, 180);
    if (!acquired) {
      const runningJobId = await this.redis.get(lock);
      throw new ConflictException(
        `جاري بالفعل احتساب وتصدير رواتب شهر ${period} (${format}) في الخلفية — رقم المهمة: ${runningJobId || 'ACTIVE'}`,
      );
    }

    const job: PayrollExportJobRecord = {
      id: jobId,
      tenant_id: authUser.tenantId,
      period,
      format,
      status: 'QUEUED',
      progress: 5,
      stage_label: `تمت جدولة احتساب وتصدير مسير ${period} في الخلفية...`,
      processed_drivers: 0,
      total_drivers: 0,
      total_net_payout_sar: 0,
      total_contract_revenue_sar: 0,
      file_key: null,
      filename: null,
      file_size_bytes: 0,
      ledger_hash: null,
      requested_by: authUser.fullName,
      error_message: null,
      created_at: new Date().toISOString(),
      completed_at: null,
    };

    await this.saveJob(job);
    await this.appendJobToIndex(authUser.tenantId, jobId);

    this.realtime.emit(authUser.tenantId, 'payroll.export.progress', {
      job_id: jobId,
      period,
      format,
      status: job.status,
      progress: job.progress,
      stage_label: job.stage_label,
    });

    // Fire-and-forget background chunked execution (never blocks the HTTP response!)
    setImmediate(() => {
      this.processJobAsync(authUser, job, shouldRecalculate, lock).catch((err) => {
        this.logger.error(`Payroll export job ${jobId} failed: ${err?.message || err}`);
      });
    });

    return {
      accepted: true,
      job_id: jobId,
      period,
      format,
      job,
      message: `تمت جدولة احتساب وتصدير مسير شهر ${period} في الخلفية بدون التأثير على سرعة المنصة.`,
    };
  }

  private async processJobAsync(
    authUser: AuthenticatedUser,
    job: PayrollExportJobRecord,
    shouldRecalculate: boolean,
    lock: string,
  ) {
    const emitProgress = async (patch: Partial<PayrollExportJobRecord>) => {
      Object.assign(job, patch);
      await this.saveJob(job);
      this.realtime.emit(authUser.tenantId, 'payroll.export.progress', {
        job_id: job.id,
        period: job.period,
        format: job.format,
        status: job.status,
        progress: job.progress,
        stage_label: job.stage_label,
        processed_drivers: job.processed_drivers,
        total_drivers: job.total_drivers,
      });
    };

    try {
      await emitProgress({
        status: 'CALCULATING',
        progress: 12,
        stage_label: `جاري احتساب رواتب شهر ${job.period} على دفعات (50 سائق/دفعة)...`,
      });

      let paystubs: any[] = [];
      if (shouldRecalculate) {
        const recalc = await this.financeService.recalculatePayroll(
          authUser,
          job.period,
          async (processed, total) => {
            const pct = total > 0 ? Math.min(75, 15 + Math.round((processed / total) * 60)) : 75;
            await emitProgress({
              processed_drivers: processed,
              total_drivers: total,
              progress: pct,
              stage_label: `تم احتساب ${processed} من ${total} سائق لشهر ${job.period}...`,
            });
          },
        );
        paystubs = recalc.paystubs || [];
      } else {
        const fetched = await this.financeService.getPayroll(authUser.tenantId, undefined, {
          period: job.period,
          limit: 5000,
        });
        paystubs = fetched.paystubs || [];
      }

      const totalNet = Number(
        paystubs.reduce((s, p) => s + Number(p.net_payout_sar ?? p.net_payout ?? 0), 0).toFixed(2),
      );
      const totalRev = Number(
        paystubs.reduce((s, p) => s + Number(p.contract_revenue_sar || 0), 0).toFixed(2),
      );

      await emitProgress({
        status: 'GENERATING_FILE',
        progress: 82,
        processed_drivers: paystubs.length,
        total_drivers: paystubs.length,
        total_net_payout_sar: totalNet,
        total_contract_revenue_sar: totalRev,
        stage_label: `جاري تجهيز ملف ${job.format} لشهر ${job.period}...`,
      });

      // Yield before file serialization
      await new Promise<void>((r) => setImmediate(r));

      let buffer: Buffer;
      let filename: string;
      let contentType: string;

      if (job.format === 'SIF') {
        const sif = await this.financeService.generateWpsSifFile(authUser.tenantId, job.period);
        buffer = Buffer.from(sif.content, 'utf8');
        filename = sif.filename;
        contentType = 'text/plain; charset=utf-8';
      } else {
        const headers = [
          'معرّف السائق',
          'اسم السائق',
          'الفترة',
          'القطاع / الشريك',
          'العقد المطبّق',
          'سعر الطلب (ر.س)',
          'الطلبات المنجزة',
          'الشريحة المحققة',
          'الراتب الأساسي (ر.س)',
          'مكافأة العقد (ر.س)',
          'بدل المركبات (ر.س)',
          'خصم المخالفات (ر.س)',
          'قسط الحوادث 25% (ر.س)',
          'صافي الراتب (ر.س)',
          'إيراد العقد (ر.س)',
          'صافي الربحية (ر.س)',
          'رقم الحساب IBAN',
        ];
        const rows = paystubs.map((p) => [
          p.driver_id || '',
          p.driver_name || '',
          p.period || job.period,
          p.assigned_partner_name || 'غير محدد',
          p.applied_contract_id || 'بدون عقد نشط',
          Number(p.contract_rate_sar || 0),
          Number(p.completed_orders_count || 0),
          p.tier_achieved || '—',
          Number(p.base_salary || 0),
          Number(p.orders_bonus ?? p.order_bonus_sar ?? 0),
          Number(p.vehicle_allowance_sar || 0),
          Number(p.violations_deductions || p.traffic_violations_deduction || 0),
          Number(p.accident_repair_deduction || 0),
          Number(p.net_payout_sar ?? p.net_payout ?? 0),
          Number(p.contract_revenue_sar || 0),
          Number(p.driver_profitability_sar || 0),
          p.iban || '',
        ]);

        if (job.format === 'CSV') {
          buffer = buildUtf8Csv(headers, rows);
          filename = `asateel-payroll-${job.period}.csv`;
          contentType = 'text/csv; charset=utf-8';
        } else {
          // Build Sector Summary second worksheet
          const sectorMap = new Map<
            string,
            { drivers: number; orders: number; net: number; rev: number; bonuses: number }
          >();
          for (const p of paystubs) {
            const key = p.assigned_partner_name || 'غير محدد';
            const cur = sectorMap.get(key) || { drivers: 0, orders: 0, net: 0, rev: 0, bonuses: 0 };
            cur.drivers += 1;
            cur.orders += Number(p.completed_orders_count || 0);
            cur.net += Number(p.net_payout_sar ?? p.net_payout ?? 0);
            cur.rev += Number(p.contract_revenue_sar || 0);
            cur.bonuses += Number(p.orders_bonus ?? p.order_bonus_sar ?? 0);
            sectorMap.set(key, cur);
          }
          const summaryHeaders = [
            'القطاع / الشريك',
            'عدد السائقين',
            'إجمالي الطلبات',
            'مكافآت الشرائح (ر.س)',
            'إجمالي الرواتب (ر.س)',
            'إيراد العقود (ر.س)',
            'هامش التشغيل (ر.س)',
          ];
          const summaryRows = Array.from(sectorMap.entries()).map(([sector, s]) => [
            sector,
            s.drivers,
            s.orders,
            Number(s.bonuses.toFixed(2)),
            Number(s.net.toFixed(2)),
            Number(s.rev.toFixed(2)),
            Number((s.rev - s.net).toFixed(2)),
          ]);

          buffer = buildXlsxWorkbook([
            { name: `رواتب ${job.period}`, headers, rows },
            { name: 'ملخص القطاعات', headers: summaryHeaders, rows: summaryRows },
          ]);
          filename = `asateel-payroll-${job.period}.xlsx`;
          contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        }
      }

      await emitProgress({
        status: 'UPLOADING_S3',
        progress: 92,
        stage_label: 'جاري حفظ الملف بأمان في MinIO S3 وتوثيقه بـ SHA-256...',
      });

      const uploaded = await this.storage.uploadPrivateBuffer({
        tenantId: authUser.tenantId,
        folder: 'payroll-exports',
        entityId: job.id,
        filename,
        contentType,
        buffer,
      });

      const ledger = await this.prisma.withTenant(authUser.tenantId, (tx) =>
        this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'WPS_PAYROLL_EXPORTED',
          accountDebit: 'تصدير مسيرات الرواتب (Async Worker)',
          accountCredit: `تصدير مسير ${job.period} (${job.format}) لـ ${paystubs.length} سائق — ${uploaded.filename}`,
          amountSar: totalNet,
          entityRef: job.id,
          performer: authUser.fullName,
        }),
      );

      job.status = 'COMPLETED';
      job.progress = 100;
      job.stage_label = `جاهز للتحميل (${paystubs.length} سائق • ${totalNet.toLocaleString()} ر.س)`;
      job.file_key = uploaded.key;
      job.filename = uploaded.filename;
      job.file_size_bytes = uploaded.sizeBytes;
      job.ledger_hash = ledger.sha256_hash;
      job.completed_at = new Date().toISOString();
      await this.saveJob(job);

      const hydrated = await this.hydrateJob(authUser.tenantId, job);
      this.realtime.emit(authUser.tenantId, 'payroll.export.ready', {
        job_id: job.id,
        period: job.period,
        format: job.format,
        filename: job.filename,
        total_drivers: job.total_drivers,
        total_net_payout_sar: job.total_net_payout_sar,
        download_url: hydrated.download_url,
      });
    } catch (err: any) {
      await emitProgress({
        status: 'FAILED',
        stage_label: 'فشل احتساب أو تصدير الملف',
        error_message: String(err?.message || err),
      });
    } finally {
      await this.redis.del(lock);
    }
  }

  async listExportJobs(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 10, 50);
    const raw = await this.redis.get(this.indexKey(tenantId));
    let ids: string[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) ids = parsed;
      } catch {
        ids = [];
      }
    }

    const total = ids.length;
    const slicedIds = ids.slice(pg.skip, pg.skip + pg.limit);
    const loaded: any[] = [];
    for (const id of slicedIds) {
      const itemRaw = await this.redis.get(this.jobKey(tenantId, id));
      if (!itemRaw) continue;
      try {
        const parsed = JSON.parse(itemRaw) as PayrollExportJobRecord;
        loaded.push(await this.hydrateJob(tenantId, parsed));
      } catch {
        // skip corrupted cache entry
      }
    }

    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return {
      tenant_id: tenantId,
      default_previous_period: getPreviousMonthPeriod(),
      count: total,
      items: loaded,
      jobs: loaded,
      meta,
    };
  }

  async getExportJob(tenantId: string, jobId: string) {
    const raw = await this.redis.get(this.jobKey(tenantId, jobId));
    if (!raw) throw new NotFoundException('مهمة التصدير غير موجودة أو منتهية الصلاحية');
    const parsed = JSON.parse(raw) as PayrollExportJobRecord;
    return {
      tenant_id: tenantId,
      job: await this.hydrateJob(tenantId, parsed),
    };
  }
}
