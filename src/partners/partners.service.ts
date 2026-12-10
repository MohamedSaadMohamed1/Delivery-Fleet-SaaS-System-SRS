import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';

@Injectable()
export class PartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private flatten(item: any) {
    return { ...((item.extra_data as Record<string, any>) || {}), ...item };
  }

  async findAllPartners(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (pg.search) where.name = { contains: pg.search, mode: 'insensitive' };
      const [total, rows] = await Promise.all([
        tx.deliveryPartner.count({ where }),
        tx.deliveryPartner.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const partners = rows.map((r) => this.flatten(r));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return { tenant_id: tenantId, count: total, items: partners, partners, meta };
    });
  }

  async findPartner(tenantId: string, id: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const row = await tx.deliveryPartner.findUnique({ where: { id } });
      if (!row) throw new NotFoundException('الشريك غير موجود');
      return { tenant_id: tenantId, partner: this.flatten(row) };
    });
  }

  async createPartner(authUser: AuthenticatedUser, body: Record<string, any>) {
    const id = `PRT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const created = await tx.deliveryPartner.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          name: String(body.name || body.company_name || 'شريك / قطاع جديد'),
          entity_kind: String(body.entity_kind || 'BROKER_3PL'),
          status: String(body.status || 'ACTIVE'),
          extra_data: body,
        },
      });
      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'PARTNER_REGISTERED',
        accountDebit: 'إدارة الشركاء والقطاعات',
        accountCredit: `إضافة شريك/قطاع: ${created.name}`,
        amountSar: 0,
        entityRef: created.id,
        performer: authUser.fullName,
      });
      return { success: true, partner: this.flatten(created) };
    });
  }

  async updatePartner(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.deliveryPartner.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('الشريك غير موجود');
      const updated = await tx.deliveryPartner.update({
        where: { id },
        data: {
          ...(body.name ? { name: String(body.name) } : {}),
          ...(body.status ? { status: String(body.status) } : {}),
          extra_data: { ...((existing.extra_data as any) || {}), ...body },
        },
      });
      return { success: true, partner: this.flatten(updated) };
    });
  }

  private enrichContract(row: any) {
    const flat = this.flatten(row);
    const startDate = flat.start_date || null;
    const endDate = flat.end_date || null;
    let daysRemaining: number | null = null;
    let isExpired = false;
    if (endDate) {
      const diffMs = new Date(`${endDate}T23:59:59Z`).getTime() - Date.now();
      daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      isExpired = daysRemaining < 0;
    }
    return {
      ...flat,
      base_order_rate_sar: Number(flat.base_order_rate_sar ?? flat.base_rate_sar ?? 14),
      surge_bonus_sar: Number(flat.surge_bonus_sar ?? 0),
      monthly_target: Number(flat.monthly_target ?? 350),
      tier1_bonus_sar: Number(flat.tier1_bonus_sar ?? 0),
      tier2_bonus_sar: Number(flat.tier2_bonus_sar ?? 0),
      tier3_bonus_sar: Number(flat.tier3_bonus_sar ?? 0),
      sla_target_minutes: Number(flat.sla_target_minutes ?? 35),
      start_date: startDate,
      end_date: endDate,
      days_remaining: daysRemaining,
      is_expired: isExpired,
    };
  }

  private validateContractDates(startDate?: string | null, endDate?: string | null) {
    if (!startDate || !endDate) {
      throw new BadRequestException('يجب تحديد تاريخ بداية العقد وتاريخ نهايته.');
    }
    const start = new Date(`${startDate}T00:00:00Z`).getTime();
    const end = new Date(`${endDate}T00:00:00Z`).getTime();
    if (Number.isNaN(start) || Number.isNaN(end)) {
      throw new BadRequestException('صيغة تاريخ بداية أو نهاية العقد غير صالحة.');
    }
    if (end < start) {
      throw new BadRequestException('تاريخ نهاية العقد يجب أن يكون بعد تاريخ البداية.');
    }
  }

  private async hydrateContract(tenantId: string, row: any) {
    const enriched = this.enrichContract(row);
    const pdfKey = enriched.contract_pdf_key || null;
    const pdfUrl = pdfKey
      ? await this.storage.getTenantSignedUrl(tenantId, pdfKey).catch(() => null)
      : null;
    return {
      ...enriched,
      contract_pdf_key: pdfKey,
      contract_pdf_filename: enriched.contract_pdf_filename || (pdfKey ? `${enriched.id}_contract.pdf` : null),
      contract_pdf_url: pdfUrl,
    };
  }

  async findAllContracts(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 20, 100);
    const rows = await this.prisma.withTenant(tenantId, (tx) =>
      tx.partnerContract.findMany({ orderBy: { created_at: 'desc' } }),
    );
    const allHydrated = await Promise.all(rows.map((r) => this.hydrateContract(tenantId, r)));

    const activeAll = allHydrated.filter((c) => c.status === 'ACTIVE');
    const suspendedAll = allHydrated.filter((c) => c.status === 'SUSPENDED');
    const expiringAll = allHydrated.filter(
      (c) => c.status === 'ACTIVE' && typeof c.days_remaining === 'number' && c.days_remaining <= 30,
    );
    const avgPool = activeAll.length > 0 ? activeAll : allHydrated;
    const avgRateSar =
      avgPool.length > 0
        ? Number(
            (
              avgPool.reduce((s, c) => s + Number(c.base_order_rate_sar || 0), 0) / avgPool.length
            ).toFixed(2),
          )
        : 0;

    const statusParam = String(query.status || 'ALL').toUpperCase();
    const filtered = allHydrated.filter((c) => {
      if (statusParam === 'ACTIVE' && c.status !== 'ACTIVE') return false;
      if (statusParam === 'SUSPENDED' && c.status !== 'SUSPENDED') return false;
      if (
        statusParam === 'EXPIRING' &&
        !(c.status === 'ACTIVE' && typeof c.days_remaining === 'number' && c.days_remaining <= 30)
      ) {
        return false;
      }
      if (pg.search) {
        const q = pg.search.toLowerCase();
        return (
          String(c.title || '').toLowerCase().includes(q) ||
          String(c.id || '').toLowerCase().includes(q) ||
          String(c.partner_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const total = filtered.length;
    const paged = filtered.slice(pg.skip, pg.skip + pg.limit);
    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });

    return {
      tenant_id: tenantId,
      count: total,
      items: paged,
      contracts: paged,
      meta,
      summary: {
        total: allHydrated.length,
        active: activeAll.length,
        suspended: suspendedAll.length,
        expiring_soon: expiringAll.length,
        expiring_titles: expiringAll.map((c) => ({
          id: c.id,
          title: c.title,
          days_remaining: c.days_remaining,
        })),
        avg_rate_sar: avgRateSar,
      },
    };
  }

  async createContract(authUser: AuthenticatedUser, body: Record<string, any>) {
    const title = String(body.title || '').trim();
    if (!title) throw new BadRequestException('عنوان العقد أو اللائحة مطلوب.');
    this.validateContractDates(body.start_date, body.end_date);

    const id = `CNT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    let uploadedPdf: { key: string; filename: string; sizeBytes: number } | null = null;
    if (body.contract_pdf_base64) {
      uploadedPdf = await this.storage.uploadBase64Pdf({
        tenantId: authUser.tenantId,
        folder: 'partner-contracts',
        entityId: id,
        filename: body.contract_pdf_filename,
        base64Input: String(body.contract_pdf_base64),
      });
    }

    const { created, ledgerHash } = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      let partnerName = body.partner_name || 'عام — جميع القطاعات';
      if (body.partner_id) {
        const partner = await tx.deliveryPartner.findUnique({ where: { id: String(body.partner_id) } });
        if (partner) partnerName = partner.name;
      }

      const extraData = {
        partner_name: partnerName,
        start_date: String(body.start_date),
        end_date: String(body.end_date),
        base_order_rate_sar: Number(body.base_order_rate_sar ?? 16),
        surge_bonus_sar: Number(body.surge_bonus_sar ?? 0),
        monthly_target: Number(body.monthly_target ?? 350),
        tier1_bonus_sar: Number(body.tier1_bonus_sar ?? 0),
        tier2_bonus_sar: Number(body.tier2_bonus_sar ?? 0),
        tier3_bonus_sar: Number(body.tier3_bonus_sar ?? 0),
        sla_target_minutes: Number(body.sla_target_minutes ?? 35),
        notes: body.notes ? String(body.notes) : '',
        ...(uploadedPdf
          ? {
              contract_pdf_key: uploadedPdf.key,
              contract_pdf_filename: uploadedPdf.filename,
              contract_pdf_uploaded_at: new Date().toISOString(),
            }
          : {}),
      };

      const row = await tx.partnerContract.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          partner_id: body.partner_id ? String(body.partner_id) : null,
          title,
          status: body.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
          extra_data: extraData,
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'CONTRACT_CREATED',
        accountDebit: 'إدارة العقود والتسعير',
        accountCredit: `إنشاء عقد: ${row.title} (${extraData.start_date} ← ${extraData.end_date})`,
        amountSar: extraData.base_order_rate_sar,
        entityRef: row.id,
        performer: authUser.fullName,
      });

      return { created: row, ledgerHash: ledger.sha256_hash };
    });

    return {
      success: true,
      contract: await this.hydrateContract(authUser.tenantId, created),
      ledger_hash: ledgerHash,
    };
  }

  async updateContract(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    let uploadedPdf: { key: string; filename: string; sizeBytes: number } | null = null;
    if (body.contract_pdf_base64) {
      uploadedPdf = await this.storage.uploadBase64Pdf({
        tenantId: authUser.tenantId,
        folder: 'partner-contracts',
        entityId: id,
        filename: body.contract_pdf_filename,
        base64Input: String(body.contract_pdf_base64),
      });
    }

    const { updated, ledgerHash } = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.partnerContract.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('العقد غير موجود.');

      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const nextStart = body.start_date ?? prevExtra.start_date;
      const nextEnd = body.end_date ?? prevExtra.end_date;
      if (nextStart || nextEnd) {
        this.validateContractDates(nextStart, nextEnd);
      }

      let partnerName = body.partner_name ?? prevExtra.partner_name ?? 'عام — جميع القطاعات';
      const nextPartnerId = body.partner_id !== undefined ? (body.partner_id || null) : existing.partner_id;
      if (nextPartnerId) {
        const partner = await tx.deliveryPartner.findUnique({ where: { id: String(nextPartnerId) } });
        if (partner) partnerName = partner.name;
      }

      const nextExtra = {
        ...prevExtra,
        partner_name: partnerName,
        ...(nextStart ? { start_date: String(nextStart) } : {}),
        ...(nextEnd ? { end_date: String(nextEnd) } : {}),
        ...(body.base_order_rate_sar !== undefined ? { base_order_rate_sar: Number(body.base_order_rate_sar) } : {}),
        ...(body.surge_bonus_sar !== undefined ? { surge_bonus_sar: Number(body.surge_bonus_sar) } : {}),
        ...(body.monthly_target !== undefined ? { monthly_target: Number(body.monthly_target) } : {}),
        ...(body.tier1_bonus_sar !== undefined ? { tier1_bonus_sar: Number(body.tier1_bonus_sar) } : {}),
        ...(body.tier2_bonus_sar !== undefined ? { tier2_bonus_sar: Number(body.tier2_bonus_sar) } : {}),
        ...(body.tier3_bonus_sar !== undefined ? { tier3_bonus_sar: Number(body.tier3_bonus_sar) } : {}),
        ...(body.sla_target_minutes !== undefined ? { sla_target_minutes: Number(body.sla_target_minutes) } : {}),
        ...(body.notes !== undefined ? { notes: String(body.notes) } : {}),
        ...(uploadedPdf
          ? {
              contract_pdf_key: uploadedPdf.key,
              contract_pdf_filename: uploadedPdf.filename,
              contract_pdf_uploaded_at: new Date().toISOString(),
            }
          : {}),
      };

      const row = await tx.partnerContract.update({
        where: { id },
        data: {
          ...(body.title ? { title: String(body.title).trim() } : {}),
          partner_id: nextPartnerId,
          extra_data: nextExtra,
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'CONTRACT_UPDATED',
        accountDebit: 'إدارة العقود والتسعير',
        accountCredit: `تعديل عقد: ${row.title} (${nextExtra.base_order_rate_sar} ر.س/طلب)`,
        amountSar: Number(nextExtra.base_order_rate_sar || 0),
        entityRef: row.id,
        performer: authUser.fullName,
      });

      return { updated: row, ledgerHash: ledger.sha256_hash };
    });

    return {
      success: true,
      contract: await this.hydrateContract(authUser.tenantId, updated),
      ledger_hash: ledgerHash,
    };
  }

  async uploadContractPdf(
    authUser: AuthenticatedUser,
    id: string,
    body: { contract_pdf_base64: string; contract_pdf_filename?: string },
  ) {
    const existing = await this.prisma.withTenant(authUser.tenantId, (tx) =>
      tx.partnerContract.findUnique({ where: { id } }),
    );
    if (!existing) throw new NotFoundException('العقد غير موجود.');

    const uploaded = await this.storage.uploadBase64Pdf({
      tenantId: authUser.tenantId,
      folder: 'partner-contracts',
      entityId: id,
      filename: body.contract_pdf_filename,
      base64Input: String(body.contract_pdf_base64 || ''),
    });

    const { updated, ledgerHash } = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const row = await tx.partnerContract.update({
        where: { id },
        data: {
          extra_data: {
            ...prevExtra,
            contract_pdf_key: uploaded.key,
            contract_pdf_filename: uploaded.filename,
            contract_pdf_uploaded_at: new Date().toISOString(),
          },
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'CONTRACT_PDF_UPLOADED',
        accountDebit: 'توثيق العقود (MinIO S3)',
        accountCredit: `رفع ملف PDF للعقد: ${row.title} (${uploaded.filename})`,
        amountSar: 0,
        entityRef: row.id,
        performer: authUser.fullName,
      });

      return { updated: row, ledgerHash: ledger.sha256_hash };
    });

    return {
      success: true,
      contract: await this.hydrateContract(authUser.tenantId, updated),
      ledger_hash: ledgerHash,
    };
  }

  async setContractStatus(
    authUser: AuthenticatedUser,
    id: string,
    status: 'ACTIVE' | 'SUSPENDED',
    reason?: string,
  ) {
    if (status !== 'ACTIVE' && status !== 'SUSPENDED') {
      throw new BadRequestException('حالة العقد يجب أن تكون ACTIVE أو SUSPENDED.');
    }
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.partnerContract.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('العقد غير موجود.');

      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const updated = await tx.partnerContract.update({
        where: { id },
        data: {
          status,
          extra_data: {
            ...prevExtra,
            status_changed_at: new Date().toISOString(),
            status_changed_by: authUser.fullName,
            ...(reason ? { suspension_reason: String(reason) } : {}),
          },
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: status === 'SUSPENDED' ? 'CONTRACT_SUSPENDED' : 'CONTRACT_ACTIVATED',
        accountDebit: 'حوكمة العقود والتسعير',
        accountCredit: `${status === 'SUSPENDED' ? 'إيقاف تنشيط' : 'إعادة تنشيط'} عقد: ${updated.title}`,
        amountSar: 0,
        entityRef: updated.id,
        performer: authUser.fullName,
      });

      return { success: true, contract: this.enrichContract(updated), ledger_hash: ledger.sha256_hash };
    });
  }

  async deleteContract(authUser: AuthenticatedUser, id: string) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.partnerContract.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('العقد غير موجود.');

      if (existing.status === 'ACTIVE') {
        throw new ConflictException(
          'CONTRACT_ACTIVE_CANNOT_DELETE: لا يمكن حذف عقد نشط مباشرة؛ يجب إيقاف تنشيط العقد أولاً قبل الحذف.',
        );
      }

      await tx.partnerContract.delete({ where: { id } });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'CONTRACT_DELETED',
        accountDebit: 'حوكمة العقود والتسعير',
        accountCredit: `حذف عقد موقوف نهائياً: ${existing.title} (#${existing.id})`,
        amountSar: 0,
        entityRef: existing.id,
        performer: authUser.fullName,
      });

      return { success: true, deleted_id: id, ledger_hash: ledger.sha256_hash };
    });
  }

  async findAllTemplates(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 20, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.search) {
        where.name = { contains: pg.search, mode: 'insensitive' };
      }
      const [total, rows] = await Promise.all([
        tx.partnerImportTemplate.count({ where }),
        tx.partnerImportTemplate.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const templates = rows.map((r) => this.flatten(r));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return { tenant_id: tenantId, count: total, items: templates, templates, meta };
    });
  }

  async findAllQueues(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (pg.search) where.filename = { contains: pg.search, mode: 'insensitive' };
      const [total, rows] = await Promise.all([
        tx.sheetProcessingQueue.count({ where }),
        tx.sheetProcessingQueue.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const queues = rows.map((r) => this.flatten(r));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return { tenant_id: tenantId, count: total, items: queues, queues, meta };
    });
  }

  async enqueueSheet(authUser: AuthenticatedUser, body: Record<string, any>) {
    const id = `SHQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const row = await tx.sheetProcessingQueue.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          partner_id: body.partner_id || null,
          filename: String(body.filename || 'sheet.xlsx'),
          status: 'PROCESSED',
          extra_data: body,
        },
      });
      return { success: true, queue: this.flatten(row) };
    });
  }
}
