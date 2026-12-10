import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  BulkImportDriversDto,
  CreateDriverDto,
  UpdateDriverDocumentsDto,
} from './dto/drivers.dto';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { RedisService } from '../common/services/redis.service';
import { SmsGatewayService } from '../common/services/sms-gateway.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { FleetPolicyService } from '../vehicles/fleet-policy.service';

function computeDaysUntil(dateStr?: string | null): number | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(clean)) return null;
  const target = new Date(`${clean.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target.getTime() - todayUtc) / (1000 * 60 * 60 * 24));
}

export function evaluateDriverDocuments(d: {
  id: string;
  full_name: string;
  iqama_expiry_date?: string | null;
  license_expiry_date?: string | null;
  iqama_image_key?: string | null;
  license_image_key?: string | null;
  extra_data?: any;
}) {
  const iqamaDays = computeDaysUntil(d.iqama_expiry_date);
  const licenseDays = computeDaysUntil(d.license_expiry_date);
  const daysList = [iqamaDays, licenseDays].filter((x): x is number => x !== null);
  const minDays = daysList.length > 0 ? Math.min(...daysList) : null;

  let docStatus: 'EXPIRED' | 'EXPIRING_SOON' | 'COMPLIANT' = 'COMPLIANT';
  if (minDays !== null && minDays < 0) docStatus = 'EXPIRED';
  else if (minDays !== null && minDays <= 30) docStatus = 'EXPIRING_SOON';

  const alerts: Array<Record<string, any>> = [];
  const checkDoc = (
    label: string,
    dateVal: string | null | undefined,
    days: number | null,
    docKey: string,
  ) => {
    if (days === null) return;
    if (days < 0) {
      alerts.push({
        id: `ALT-${d.id}-${docKey}-EXP`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: docKey,
        expiry_date: dateVal,
        days_left: days,
        title: `انتهاء صلاحية ${label} — يتطلب تجديد فوري (FR-2.3)`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ الانتهاء: ${dateVal} (منتهية منذ ${Math.abs(days)} يوم)`,
        badge: `منتهية منذ ${Math.abs(days)} يوم`,
        severity: 'CRITICAL',
      });
    } else if (days <= 7) {
      alerts.push({
        id: `ALT-${d.id}-${docKey}-7D`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: docKey,
        expiry_date: dateVal,
        days_left: days,
        title: `تنبيه حرج (7 أيام): قرب انتهاء ${label}`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ الانتهاء: ${dateVal} (متبقي ${days} أيام فقط)`,
        badge: `متبقي ${days} أيام`,
        severity: 'CRITICAL',
      });
    } else if (days <= 30) {
      alerts.push({
        id: `ALT-${d.id}-${docKey}-30D`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: docKey,
        expiry_date: dateVal,
        days_left: days,
        title: `تنبيه استباقي (30 يوماً): قرب انتهاء ${label}`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ الانتهاء: ${dateVal} (متبقي ${days} يوم)`,
        badge: `متبقي ${days} يوم`,
        severity: 'WARNING',
      });
    } else if (days <= 60) {
      alerts.push({
        id: `ALT-${d.id}-${docKey}-60D`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: docKey,
        expiry_date: dateVal,
        days_left: days,
        title: `تذكير مبكر (60 يوماً): موعد تجديد ${label}`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ الانتهاء: ${dateVal} (متبقي ${days} يوم)`,
        badge: `متبقي ${days} يوم`,
        severity: 'INFO',
      });
    }
  };

  checkDoc('الهوية / الإقامة', d.iqama_expiry_date, iqamaDays, 'iqama');
  checkDoc('رخصة القيادة', d.license_expiry_date, licenseDays, 'license');

  // Driver Employment Contract expiry alert (when contract_end_date is recorded)
  const extraData = (d.extra_data as Record<string, any>) || {};
  const contractEndDate = extraData.contract_end_date || null;
  const contractDays = computeDaysUntil(contractEndDate);
  if (contractEndDate && contractDays !== null) {
    if (contractDays < 0) {
      docStatus = 'EXPIRED';
      alerts.push({
        id: `ALT-${d.id}-DRIVER_CONTRACT-EXPIRED`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: 'driver_contract',
        expiry_date: contractEndDate,
        days_left: contractDays,
        title: `انتهى عقد عمل السائق منذ ${Math.abs(contractDays)} يوم`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ نهاية العقد: ${contractEndDate} — يرجى تجديد العقد ورفع نسخة PDF المحدثة.`,
        badge: 'عقد منتهي',
        severity: 'CRITICAL',
      });
    } else if (contractDays <= 15) {
      if (docStatus !== 'EXPIRED') docStatus = 'EXPIRING_SOON';
      alerts.push({
        id: `ALT-${d.id}-DRIVER_CONTRACT-15D`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: 'driver_contract',
        expiry_date: contractEndDate,
        days_left: contractDays,
        title: `تنبيه عاجل: ينتهي عقد السائق خلال ${contractDays} يوم`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ نهاية العقد: ${contractEndDate} — بادر بتجديد عقد العمل.`,
        badge: `عقد: ${contractDays} يوم`,
        severity: 'CRITICAL',
      });
    } else if (contractDays <= 30) {
      if (docStatus === 'COMPLIANT') docStatus = 'EXPIRING_SOON';
      alerts.push({
        id: `ALT-${d.id}-DRIVER_CONTRACT-30D`,
        driver_id: d.id,
        driver_name: d.full_name,
        doc_type: 'driver_contract',
        expiry_date: contractEndDate,
        days_left: contractDays,
        title: `تنبيه استباقي: اقترب انتهاء عقد السائق خلال ${contractDays} يوم`,
        detail: `السائق: ${d.full_name} (#${d.id}) | تاريخ نهاية العقد: ${contractEndDate}.`,
        badge: `عقد: ${contractDays} يوم`,
        severity: 'WARNING',
      });
    }
  }

  if (!d.iqama_image_key || !d.license_image_key) {
    const missing: string[] = [];
    if (!d.iqama_image_key) missing.push('صورة الإقامة');
    if (!d.license_image_key) missing.push('صورة رخصة القيادة');
    alerts.push({
      id: `ALT-${d.id}-MISSING-DOCS`,
      driver_id: d.id,
      driver_name: d.full_name,
      doc_type: 'missing_images',
      days_left: null,
      title: `وثائق ناقصة في ملف السائق: ${missing.join(' و ')}`,
      detail: `السائق: ${d.full_name} (#${d.id}) — يرجى رفع ${missing.join(' و ')} وتسجيل تواريخ الانتهاء.`,
      badge: 'وثائق ناقصة',
      severity: 'INFO',
    });
  }

  return {
    iqama_days_left: iqamaDays,
    license_days_left: licenseDays,
    doc_status: docStatus,
    doc_alerts: alerts,
  };
}

@Injectable()
export class DriversService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
    private readonly smsGateway: SmsGatewayService,
    private readonly realtime: RealtimeEventsService,
    private readonly policyService: FleetPolicyService,
  ) {}

  private async hydrateDriverResponse(tenantId: string, d: any, companyName?: string) {
    const extra = (d.extra_data as Record<string, any>) || {};
    const contractPdfKey = extra.contract_pdf_key || null;
    const [iqamaSigned, licenseSigned, contractPdfSigned] = await Promise.all([
      d.iqama_image_key
        ? this.storage.getTenantSignedUrl(tenantId, d.iqama_image_key).catch(() => null)
        : Promise.resolve(null),
      d.license_image_key
        ? this.storage.getTenantSignedUrl(tenantId, d.license_image_key).catch(() => null)
        : Promise.resolve(null),
      contractPdfKey
        ? this.storage.getTenantSignedUrl(tenantId, contractPdfKey).catch(() => null)
        : Promise.resolve(null),
    ]);
    const evalInfo = evaluateDriverDocuments(d);
    const contractDaysLeft = computeDaysUntil(extra.contract_end_date || null);
    const contractStatus =
      !extra.contract_end_date
        ? 'MISSING'
        : contractDaysLeft !== null && contractDaysLeft < 0
          ? 'EXPIRED'
          : contractDaysLeft !== null && contractDaysLeft <= 30
            ? 'EXPIRING_SOON'
            : 'VALID';
    const hasPlate =
      Boolean(d.assigned_vehicle_id) &&
      Boolean(d.assigned_vehicle_plate) &&
      d.assigned_vehicle_plate !== 'غير معينة';

    return {
      ...extra,
      id: d.id,
      tenant_id: d.tenant_id,
      company_name: companyName ?? extra.company_name ?? null,
      full_name: d.full_name,
      nationality: d.nationality,
      national_id_iqama: d.national_id_iqama,
      phone: d.phone,
      iqama_image_key: d.iqama_image_key,
      iqama_image_url: iqamaSigned,
      iqama_expiry_date: d.iqama_expiry_date,
      license_image_key: d.license_image_key,
      license_image_url: licenseSigned,
      license_expiry_date: d.license_expiry_date,
      contract_start_date: extra.contract_start_date || null,
      contract_end_date: extra.contract_end_date || null,
      contract_days_left: contractDaysLeft,
      contract_status: contractStatus,
      contract_pdf_key: contractPdfKey,
      contract_pdf_filename: extra.contract_pdf_filename || (contractPdfKey ? `${d.id}_contract.pdf` : null),
      contract_pdf_url: contractPdfSigned,
      tga_card_number: d.tga_card_number,
      sponsorship_type: d.sponsorship_type,
      scheme_type: d.scheme_type,
      base_salary: d.base_salary,
      monthly_target_orders: d.monthly_target_orders,
      iban: d.iban,
      assigned_partner_id: d.assigned_partner_id,
      assigned_partner_name: d.assigned_partner_name,
      assigned_vehicle_id: d.assigned_vehicle_id,
      assigned_vehicle_plate: d.assigned_vehicle_plate,
      assigned_vehicle_model: extra.assigned_vehicle_model ?? null,
      assigned_vehicle_type: extra.assigned_vehicle_type ?? 'CAR',
      assigned_power_source: extra.assigned_power_source ?? 'PETROL',
      allowed_vehicle_types:
        Array.isArray(d.allowed_vehicle_types) && d.allowed_vehicle_types.length > 0
          ? d.allowed_vehicle_types
          : ['CAR'],
      license_expiries: (d.license_expiries as Record<string, any>) || {},
      active_custody: hasPlate && Boolean(extra.active_custody ?? true),
      is_online: Boolean(extra.telemetry_online ?? false),
      today_orders: Number(extra.today_orders ?? 0),
      current_month_orders: Number(extra.current_month_orders ?? 0),
      sla_rate: Number(extra.sla_rate ?? 100),
      rating: Number(extra.rating ?? 5.0),
      wallet_balance: d.wallet_balance,
      compliance_status: evalInfo.doc_status === 'EXPIRED' ? 'SUSPENDED' : d.compliance_status,
      status: d.status,
      status_label: d.status_label,
      ...evalInfo,
    };
  }

  async findAll(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 100);
    const { total, rows } = await this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (query.compliance_status && query.compliance_status !== 'ALL') {
        where.compliance_status = String(query.compliance_status);
      }
      if (pg.search) {
        where.OR = [
          { full_name: { contains: pg.search, mode: 'insensitive' } },
          { id: { contains: pg.search, mode: 'insensitive' } },
          { national_id_iqama: { contains: pg.search, mode: 'insensitive' } },
          { phone: { contains: pg.search, mode: 'insensitive' } },
          { assigned_vehicle_plate: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [cnt, data] = await Promise.all([
        tx.driver.count({ where }),
        tx.driver.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      return { total: cnt, rows: data };
    });
    const drivers = await Promise.all(
      rows.map((r) => this.hydrateDriverResponse(tenantId, r)),
    );
    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return {
      tenant_id: tenantId,
      count: total,
      items: drivers,
      drivers,
      meta,
    };
  }

  async findOne(tenantId: string, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    const { row, tenant } = await this.prisma.withTenant(tenantId, async (tx) => {
      const drv = await tx.driver.findFirst({
        where: {
          OR: [
            { id: { equals: cleanId, mode: 'insensitive' } },
            { national_id_iqama: cleanId },
          ],
        },
      });
      const t = await tx.tenant.findUnique({ where: { id: tenantId } });
      return { row: drv, tenant: t };
    });
    if (!row) throw new NotFoundException('السائق غير موجود');
    return {
      tenant_id: tenantId,
      driver: await this.hydrateDriverResponse(tenantId, row, tenant?.company_name),
    };
  }

  async getDriverTargets(tenantId: string, driverId: string) {
    const cleanId = decodeURIComponent(driverId || '').replace(/^#/, '');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const driver = await tx.driver.findFirst({
        where: { id: { equals: cleanId, mode: 'insensitive' } },
      });
      if (!driver) throw new NotFoundException('السائق غير موجود');
      const extra = (driver.extra_data as Record<string, any>) || {};
      const monthTarget = Number(driver.monthly_target_orders || 350);
      const todayTarget = Math.max(1, Math.round(monthTarget / 26));
      const todayCompleted = Number(extra.today_orders || 0);
      const monthCompleted = Number(extra.current_month_orders || 0);

      const tier1Req = Math.round(monthTarget * 0.65);
      const tier2Req = Math.round(monthTarget * 0.85);
      const tier3Req = monthTarget;

      return {
        success: true,
        tenant_id: tenantId,
        driver_id: driver.id,
        partner_name: driver.assigned_partner_name || 'أسطول خاص مباشر',
        today_completed_orders: todayCompleted,
        today_target_orders: todayTarget,
        peak_hour_bonus_sar: 45.0,
        month_completed_orders: monthCompleted,
        month_target_orders: monthTarget,
        tiers: [
          {
            title: `الشريحة الأولى (${tier1Req} طلب)`,
            required_orders: tier1Req,
            bonus_sar: 300.0,
            is_completed: monthCompleted >= tier1Req,
          },
          {
            title: `الشريحة الثانية (${tier2Req} طلب)`,
            required_orders: tier2Req,
            bonus_sar: 450.0,
            is_completed: monthCompleted >= tier2Req,
          },
          {
            title: `الشريحة الذهبية (${tier3Req} طلب)`,
            required_orders: tier3Req,
            bonus_sar: 650.0,
            is_completed: monthCompleted >= tier3Req,
          },
        ],
      };
    });
  }

  async create(authUser: AuthenticatedUser, dto: CreateDriverDto) {
    const driverId = `DRV-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

    const iqamaKey = dto.iqama_image_base64
      ? await this.storage.uploadBase64Image({
          tenantId: authUser.tenantId,
          folder: 'driver-docs',
          entityId: driverId,
          kind: 'iqama',
          base64Input: dto.iqama_image_base64,
        })
      : null;

    const licenseKey = dto.license_image_base64
      ? await this.storage.uploadBase64Image({
          tenantId: authUser.tenantId,
          folder: 'driver-docs',
          entityId: driverId,
          kind: 'license',
          base64Input: dto.license_image_base64,
        })
      : null;

    const created = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      try {
        const drv = await tx.driver.create({
          data: {
            id: driverId,
            tenant_id: authUser.tenantId,
            full_name: dto.full_name.trim(),
            nationality: dto.nationality || 'سعودي',
            national_id_iqama: dto.national_id_iqama.trim(),
            phone: dto.phone || '',
            iqama_image_key: iqamaKey,
            iqama_expiry_date: dto.iqama_expiry_date || null,
            license_image_key: licenseKey,
            license_expiry_date: dto.license_expiry_date || null,
            tga_card_number: `TGA-${new Date().getUTCFullYear()}-${crypto.randomInt(1000, 9999)}`,
            sponsorship_type: dto.sponsorship_type || 'كفالة الشركة المباشرة',
            scheme_type: dto.scheme_type || 'FIXED_PLUS_TIERED_BONUS',
            base_salary: Number(dto.base_salary || 0),
            monthly_target_orders: Number(dto.monthly_target_orders || 350),
            iban: dto.iban || '',
            assigned_partner_id: dto.assigned_partner_id || '',
            assigned_partner_name: dto.assigned_partner_name || 'أسطول خاص مباشر',
            assigned_vehicle_plate: 'غير معينة',
            compliance_status: 'COMPLIANT',
            status: 'ACTIVE',
            status_label: 'نشط ميدانياً (مسجل حديثاً)',
            extra_data: {
              today_orders: 0,
              current_month_orders: 0,
              sla_rate: 100,
              rating: 5,
            },
          },
        });

        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'DRIVER_ONBOARDED',
          accountDebit: 'شؤون السائقين والامتثال',
          accountCredit: `تسجيل سائق جديد: ${drv.full_name} (#${drv.id})`,
          amountSar: drv.base_salary,
          entityRef: drv.id,
          performer: authUser.fullName,
        });

        return drv;
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException('رقم الهوية / الإقامة مسجل مسبقاً لدى شركتك');
        }
        throw err;
      }
    });

    return {
      success: true,
      driver: await this.hydrateDriverResponse(authUser.tenantId, created),
    };
  }

  async bulkImport(authUser: AuthenticatedUser, dto: BulkImportDriversDto) {
    if (!dto.drivers || dto.drivers.length === 0) {
      throw new BadRequestException('قائمة السائقين فارغة');
    }
    if (dto.drivers.length > 500) {
      throw new BadRequestException('الحد الأقصى للاستيراد في الدفعة الواحدة هو 500 سائق');
    }

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existingRows = await tx.driver.findMany({
        select: { national_id_iqama: true },
      });
      const existingIds = new Set(existingRows.map((r) => r.national_id_iqama));

      const added: any[] = [];
      const skipped: Array<{ full_name: string; national_id_iqama: string; reason: string }> = [];
      let totalSalary = 0;

      for (const item of dto.drivers) {
        const nid = (item.national_id_iqama || '').trim();
        const name = (item.full_name || '').trim();
        if (!name || !nid) {
          skipped.push({ full_name: name || '—', national_id_iqama: nid || '—', reason: 'الاسم أو الهوية فارغ' });
          continue;
        }
        if (existingIds.has(nid)) {
          skipped.push({ full_name: name, national_id_iqama: nid, reason: 'رقم الهوية مسجل مسبقاً' });
          continue;
        }

        const id = `DRV-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
        const drv = await tx.driver.create({
          data: {
            id,
            tenant_id: authUser.tenantId,
            full_name: name,
            nationality: item.nationality || 'سعودي',
            national_id_iqama: nid,
            phone: item.phone || '',
            iqama_expiry_date: item.iqama_expiry_date || null,
            license_expiry_date: item.license_expiry_date || null,
            tga_card_number: `TGA-${new Date().getUTCFullYear()}-${crypto.randomInt(1000, 9999)}`,
            sponsorship_type: item.sponsorship_type || 'كفالة الشركة المباشرة',
            scheme_type: item.scheme_type || 'FIXED_PLUS_TIERED_BONUS',
            base_salary: Number(item.base_salary || 0),
            monthly_target_orders: Number(item.monthly_target_orders || 350),
            iban: item.iban || '',
            assigned_partner_name: item.assigned_partner_name || 'أسطول خاص مباشر',
            assigned_vehicle_plate: 'غير معينة',
            compliance_status: 'COMPLIANT',
            status: 'ACTIVE',
            status_label: 'نشط ميدانياً (استيراد جماعي)',
            extra_data: { today_orders: 0, current_month_orders: 0, sla_rate: 100, rating: 5 },
          },
        });
        existingIds.add(nid);
        added.push(drv);
        totalSalary += drv.base_salary;
      }

      if (added.length > 0) {
        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'DRIVERS_BULK_IMPORT',
          accountDebit: 'شؤون السائقين والامتثال',
          accountCredit: `استيراد جماعي لـ ${added.length} سائق (تخطي ${skipped.length})`,
          amountSar: totalSalary,
          entityRef: `BULK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          performer: authUser.fullName,
        });
      }

      return {
        success: true,
        added_count: added.length,
        skipped_count: skipped.length,
        added_drivers: added,
        skipped_rows: skipped,
      };
    });
  }

  async update(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    const updated = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.driver.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('السائق غير موجود');

      const currentExtra = (existing.extra_data as Record<string, any>) || {};
      return tx.driver.update({
        where: { id: cleanId },
        data: {
          ...(body.full_name ? { full_name: String(body.full_name).trim() } : {}),
          ...(body.phone !== undefined ? { phone: String(body.phone) } : {}),
          ...(body.nationality ? { nationality: String(body.nationality) } : {}),
          ...(body.status ? { status: String(body.status) } : {}),
          ...(body.status_label ? { status_label: String(body.status_label) } : {}),
          ...(body.compliance_status ? { compliance_status: String(body.compliance_status) } : {}),
          ...(body.base_salary !== undefined ? { base_salary: Number(body.base_salary) } : {}),
          ...(body.assigned_partner_name !== undefined
            ? { assigned_partner_name: String(body.assigned_partner_name) }
            : {}),
          ...(body.iqama_expiry_date !== undefined
            ? { iqama_expiry_date: body.iqama_expiry_date || null }
            : {}),
          ...(body.license_expiry_date !== undefined
            ? { license_expiry_date: body.license_expiry_date || null }
            : {}),
          extra_data: { ...currentExtra, ...(body.extra_data || {}) },
        },
      });
    });

    return {
      success: true,
      driver: await this.hydrateDriverResponse(authUser.tenantId, updated),
    };
  }

  async updateDocuments(
    authUser: AuthenticatedUser,
    id: string,
    dto: UpdateDriverDocumentsDto,
  ) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');

    // Verify driver exists under caller's RLS tenant BEFORE uploading to S3/MinIO
    const existing = await this.prisma.withTenant(authUser.tenantId, (tx) =>
      tx.driver.findUnique({ where: { id: cleanId } }),
    );
    if (!existing) throw new NotFoundException('السائق غير موجود');

    const iqamaKey = dto.iqama_image_base64
      ? await this.storage.uploadBase64Image({
          tenantId: authUser.tenantId,
          folder: 'driver-docs',
          entityId: cleanId,
          kind: 'iqama',
          base64Input: dto.iqama_image_base64,
        })
      : existing.iqama_image_key;

    const licenseKey = dto.license_image_base64
      ? await this.storage.uploadBase64Image({
          tenantId: authUser.tenantId,
          folder: 'driver-docs',
          entityId: cleanId,
          kind: 'license',
          base64Input: dto.license_image_base64,
        })
      : existing.license_image_key;

    const updated = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const drv = await tx.driver.update({
        where: { id: cleanId },
        data: {
          iqama_image_key: iqamaKey,
          license_image_key: licenseKey,
          ...(dto.iqama_expiry_date !== undefined
            ? { iqama_expiry_date: dto.iqama_expiry_date || null }
            : {}),
          ...(dto.license_expiry_date !== undefined
            ? { license_expiry_date: dto.license_expiry_date || null }
            : {}),
        },
      });

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'DRIVER_DOCUMENTS_UPDATED',
        accountDebit: 'الامتثال والوثائق (FR-2.3)',
        accountCredit: `تحديث وثائق السائق: ${drv.full_name} (#${drv.id})`,
        amountSar: 0,
        entityRef: drv.id,
        performer: authUser.fullName,
      });

      return drv;
    });

    return {
      success: true,
      driver: await this.hydrateDriverResponse(authUser.tenantId, updated),
    };
  }

  async updateDriverContract(
    authUser: AuthenticatedUser,
    id: string,
    body: {
      contract_start_date?: string;
      contract_end_date?: string;
      contract_pdf_base64?: string;
      contract_pdf_filename?: string;
    },
  ) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    const existing = await this.prisma.withTenant(authUser.tenantId, (tx) =>
      tx.driver.findUnique({ where: { id: cleanId } }),
    );
    if (!existing) throw new NotFoundException('السائق غير موجود');

    const prevExtra = (existing.extra_data as Record<string, any>) || {};
    const startDate = body.contract_start_date ?? prevExtra.contract_start_date ?? null;
    const endDate = body.contract_end_date ?? prevExtra.contract_end_date ?? null;

    if (startDate && endDate && new Date(`${endDate}T00:00:00Z`) < new Date(`${startDate}T00:00:00Z`)) {
      throw new BadRequestException('تاريخ نهاية عقد السائق يجب أن يكون بعد تاريخ البداية.');
    }

    let uploadedPdf: { key: string; filename: string; sizeBytes: number } | null = null;
    if (body.contract_pdf_base64) {
      uploadedPdf = await this.storage.uploadBase64Pdf({
        tenantId: authUser.tenantId,
        folder: 'driver-contracts',
        entityId: cleanId,
        filename: body.contract_pdf_filename,
        base64Input: body.contract_pdf_base64,
      });
    }

    const { updated, ledgerHash } = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const nextExtra = {
        ...prevExtra,
        ...(startDate !== null ? { contract_start_date: String(startDate) } : {}),
        ...(endDate !== null ? { contract_end_date: String(endDate) } : {}),
        ...(uploadedPdf
          ? {
              contract_pdf_key: uploadedPdf.key,
              contract_pdf_filename: uploadedPdf.filename,
              contract_pdf_uploaded_at: new Date().toISOString(),
            }
          : {}),
      };
      const drv = await tx.driver.update({
        where: { id: cleanId },
        data: { extra_data: nextExtra },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'DRIVER_CONTRACT_UPDATED',
        accountDebit: 'عقود السائقين والامتثال',
        accountCredit: `تحديث عقد السائق ${drv.full_name} (${startDate || '—'} ← ${endDate || '—'})`,
        amountSar: 0,
        entityRef: drv.id,
        performer: authUser.fullName,
      });

      return { updated: drv, ledgerHash: ledger.sha256_hash };
    });

    const daysLeft = computeDaysUntil(endDate);
    if (daysLeft !== null && daysLeft <= 30) {
      this.realtime.emit(authUser.tenantId, 'alert.created', {
        type: 'DRIVER_CONTRACT_EXPIRY',
        driver_id: updated.id,
        driver_name: updated.full_name,
        expiry_date: endDate,
        days_left: daysLeft,
        severity: daysLeft <= 15 ? 'CRITICAL' : 'WARNING',
        title:
          daysLeft < 0
            ? `عقد السائق ${updated.full_name} منتهي الصلاحية`
            : `اقترب انتهاء عقد السائق ${updated.full_name} خلال ${daysLeft} يوم`,
      });
    }

    return {
      success: true,
      ledger_hash: ledgerHash,
      driver: await this.hydrateDriverResponse(authUser.tenantId, updated),
    };
  }

  async remove(authUser: AuthenticatedUser, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.driver.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('السائق غير موجود');
      await tx.driver.delete({ where: { id: cleanId } });
      return { success: true, removed: existing };
    });
  }

  async completeOrder(tenantId: string, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const d = await tx.driver.findUnique({ where: { id: cleanId } });
      if (!d) throw new NotFoundException('السائق غير موجود');
      const extra = (d.extra_data as Record<string, any>) || {};
      const updated = await tx.driver.update({
        where: { id: cleanId },
        data: {
          extra_data: {
            ...extra,
            today_orders: Number(extra.today_orders || 0) + 1,
            current_month_orders: Number(extra.current_month_orders || 0) + 1,
          },
        },
      });
      return { success: true, driver: updated };
    });
  }

  async getComplianceAlerts(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 200);
    const { drivers, contracts } = await this.prisma.withTenant(tenantId, async (tx) => {
      const [drvRows, cntRows] = await Promise.all([
        tx.driver.findMany({ orderBy: { created_at: 'desc' } }),
        tx.partnerContract.findMany({ where: { status: 'ACTIVE' }, orderBy: { created_at: 'desc' } }),
      ]);
      return { drivers: drvRows, contracts: cntRows };
    });

    const allAlerts: any[] = [];
    for (const d of drivers) {
      const info = evaluateDriverDocuments(d);
      allAlerts.push(...info.doc_alerts);
    }

    // Platform & Sector Contract Expiry Alerts (ACTIVE contracts approaching or past end_date)
    for (const c of contracts) {
      const extra = (c.extra_data as Record<string, any>) || {};
      const endDate = extra.end_date || null;
      const days = computeDaysUntil(endDate);
      if (!endDate || days === null) continue;
      if (days < 0) {
        allAlerts.push({
          id: `ALT-${c.id}-CONTRACT-EXPIRED`,
          contract_id: c.id,
          driver_id: c.id,
          driver_name: c.title,
          doc_type: 'platform_contract',
          expiry_date: endDate,
          days_left: days,
          title: `انتهى سريان عقد القطاع/المنصة منذ ${Math.abs(days)} يوم`,
          detail: `العقد: ${c.title} (#${c.id}) | انتهى بتاريخ ${endDate} — توقف تطبيقه على مسيرات الرواتب تلقائياً.`,
          badge: 'عقد منتهي',
          severity: 'CRITICAL',
        });
      } else if (days <= 15) {
        allAlerts.push({
          id: `ALT-${c.id}-CONTRACT-15D`,
          contract_id: c.id,
          driver_id: c.id,
          driver_name: c.title,
          doc_type: 'platform_contract',
          expiry_date: endDate,
          days_left: days,
          title: `تنبيه عاجل: ينتهي عقد القطاع/المنصة خلال ${days} يوم`,
          detail: `العقد: ${c.title} (#${c.id}) | تاريخ الانتهاء: ${endDate} — يرجى تجديد العقد ورفع PDF المعتمد.`,
          badge: `متبقي ${days} يوم`,
          severity: 'CRITICAL',
        });
      } else if (days <= 30) {
        allAlerts.push({
          id: `ALT-${c.id}-CONTRACT-30D`,
          contract_id: c.id,
          driver_id: c.id,
          driver_name: c.title,
          doc_type: 'platform_contract',
          expiry_date: endDate,
          days_left: days,
          title: `تنبيه استباقي: اقترب انتهاء عقد القطاع/المنصة خلال ${days} يوم`,
          detail: `العقد: ${c.title} (#${c.id}) | تاريخ الانتهاء: ${endDate}.`,
          badge: `متبقي ${days} يوم`,
          severity: 'WARNING',
        });
      }
    }

    const order = { CRITICAL: 0, WARNING: 1, INFO: 2 } as Record<string, number>;
    allAlerts.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));

    const sevParam = String(query.severity || 'ALL').toUpperCase();
    const docTypeParam = String(query.doc_type || 'ALL').toLowerCase();
    const filtered = allAlerts.filter((a) => {
      if (sevParam !== 'ALL' && a.severity !== sevParam) return false;
      if (docTypeParam !== 'all' && String(a.doc_type || '').toLowerCase() !== docTypeParam) return false;
      if (pg.search) {
        const q = pg.search.toLowerCase();
        return (
          String(a.title || '').toLowerCase().includes(q) ||
          String(a.detail || '').toLowerCase().includes(q) ||
          String(a.driver_name || '').toLowerCase().includes(q)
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
      alerts: paged,
      meta,
      summary: {
        total: allAlerts.length,
        critical: allAlerts.filter((a) => a.severity === 'CRITICAL').length,
        warning: allAlerts.filter((a) => a.severity === 'WARNING').length,
        info: allAlerts.filter((a) => a.severity === 'INFO').length,
      },
    };
  }

  async getTelemetryDirectory(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 200);
    const rows = await this.prisma.withTenant(tenantId, (tx) =>
      tx.driver.findMany({ orderBy: { full_name: 'asc' } }),
    );
    const allDrivers = rows.map((d) => {
      const extra = (d.extra_data as Record<string, any>) || {};
      return {
        id: d.id,
        full_name: d.full_name,
        phone: d.phone,
        national_id_iqama: d.national_id_iqama,
        assigned_partner_name: d.assigned_partner_name || 'أسطول خاص مباشر',
        assigned_vehicle_plate: d.assigned_vehicle_plate || 'غير معينة',
        assigned_vehicle_model: extra.assigned_vehicle_model || '—',
        online: Boolean(extra.telemetry_online),
        in_trip: Boolean(extra.in_trip),
        speed_kmh: Number(extra.speed_kmh || 0),
        battery_pct: extra.battery_pct ?? null,
        lat: typeof extra.lat === 'number' ? extra.lat : null,
        lng: typeof extra.lng === 'number' ? extra.lng : null,
        last_seen: extra.last_seen || null,
        status: d.status,
      };
    });

    const onlineFilter = String(query.online || 'ALL').toUpperCase();
    const filtered = allDrivers.filter((d) => {
      if (onlineFilter === 'ONLINE' && !d.online) return false;
      if (onlineFilter === 'OFFLINE' && d.online) return false;
      if (onlineFilter === 'IN_TRIP' && !d.in_trip) return false;
      if (pg.search) {
        const q = pg.search.toLowerCase();
        return (
          String(d.full_name || '').toLowerCase().includes(q) ||
          String(d.id || '').toLowerCase().includes(q) ||
          String(d.assigned_vehicle_plate || '').toLowerCase().includes(q)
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
      drivers: paged,
      meta,
      summary: {
        total: allDrivers.length,
        online: allDrivers.filter((d) => d.online).length,
        in_trip: allDrivers.filter((d) => d.in_trip).length,
      },
    };
  }

  private flattenTrip(t: any) {
    const extra = (t.extra_data as Record<string, any>) || {};
    return {
      ...extra,
      ...t,
      route_points: Array.isArray(extra.route_points) ? extra.route_points : [],
      distance_km: Number(extra.distance_km ?? 0),
      fare_sar: Number(extra.fare_sar ?? 25),
    };
  }

  async recordHeartbeat(tenantId: string, body: Record<string, any>) {
    const driverId = String(body.driver_id || '').trim();
    if (!driverId) throw new BadRequestException('driver_id مطلوب');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const d = await tx.driver.findUnique({ where: { id: driverId } });
      if (!d) throw new NotFoundException('السائق غير موجود');
      const extra = (d.extra_data as Record<string, any>) || {};
      const lat = Number(body.latitude ?? body.lat ?? extra.lat ?? 24.7136);
      const lng = Number(body.longitude ?? body.lng ?? extra.lng ?? 46.6753);
      const speedKmh = Number(body.speed_kmh ?? body.speed ?? extra.speed_kmh ?? 0);
      const batteryPct = Number(body.battery_level ?? body.battery_pct ?? body.battery ?? extra.battery_pct ?? 100);
      const isOnline = body.is_online !== undefined ? Boolean(body.is_online) : true;
      await tx.driver.update({
        where: { id: driverId },
        data: {
          extra_data: {
            ...extra,
            telemetry_online: isOnline,
            lat,
            lng,
            speed_kmh: speedKmh,
            battery_pct: batteryPct,
            is_charging: body.is_charging ?? extra.is_charging ?? false,
            network_type: body.network_type ?? extra.network_type ?? 'Wi-Fi',
            current_area: body.current_area ?? extra.current_area ?? '',
            last_seen: new Date().toISOString(),
          },
        },
      });
      return { success: true, driver_id: driverId, is_online: isOnline, timestamp: new Date().toISOString() };
    });
  }

  async recordBreadcrumb(tenantId: string, body: Record<string, any>) {
    const driverId = String(body.driver_id || '').trim();
    if (!driverId) throw new BadRequestException('driver_id مطلوب');
    const wp = (body.waypoint as Record<string, any>) || body;
    const lat = Number(wp.latitude ?? wp.lat ?? 24.7136);
    const lng = Number(wp.longitude ?? wp.lng ?? 46.6753);
    const speed = Number(wp.speed_kmh ?? wp.speed ?? 0);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const bc = await tx.tripBreadcrumb.create({
        data: {
          id: `BC-${crypto.randomUUID()}`,
          tenant_id: tenantId,
          driver_id: driverId,
          trip_id: body.trip_id || null,
          lat,
          lng,
          speed,
          extra_data: body,
        },
      });
      return { success: true, breadcrumb: bc };
    });
  }

  async recordTelemetryBatch(
    tenantId: string,
    driverId: string,
    body: Record<string, any>,
  ) {
    if (!driverId) throw new BadRequestException('driver_id مطلوب');
    const rawPoints: Array<Record<string, any>> = Array.isArray(body.points)
      ? body.points.slice(0, 100)
      : [body];
    if (rawPoints.length === 0) {
      return { success: true, ingested: 0 };
    }

    const latest = rawPoints[rawPoints.length - 1];
    const lat = Number(latest.latitude ?? latest.lat);
    const lng = Number(latest.longitude ?? latest.lng);
    const speedKmh = Number(latest.speed_kmh ?? latest.speed ?? 0);
    const batteryPct = Number(latest.battery_level ?? latest.battery_pct ?? 100);
    const isCharging = Boolean(latest.is_charging ?? false);
    const isOnline = latest.is_online !== false;
    const area = String(latest.current_area || latest.street_or_area || '');
    const nowIso = new Date().toISOString();

    await this.prisma.withTenant(tenantId, async (tx) => {
      const drv = await tx.driver.findUnique({ where: { id: driverId } });
      if (drv) {
        const prevExtra = (drv.extra_data as Record<string, any>) || {};
        await tx.driver.update({
          where: { id: driverId },
          data: {
            extra_data: {
              ...prevExtra,
              ...(Number.isFinite(lat) ? { lat } : {}),
              ...(Number.isFinite(lng) ? { lng } : {}),
              speed_kmh: Number.isFinite(speedKmh) ? speedKmh : prevExtra.speed_kmh ?? 0,
              battery_pct: Number.isFinite(batteryPct) ? batteryPct : prevExtra.battery_pct ?? 100,
              is_charging: isCharging,
              is_online: isOnline,
              ...(area ? { current_area: area } : {}),
              last_seen: nowIso,
            },
          },
        });
      }

      const validWaypoints = rawPoints
        .map((pt) => {
          const pLat = Number(pt.latitude ?? pt.lat);
          const pLng = Number(pt.longitude ?? pt.lng);
          if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
          const recorded = pt.timestamp ? new Date(pt.timestamp) : new Date();
          return {
            id: `BC-${crypto.randomUUID().slice(0, 12).toUpperCase()}`,
            tenant_id: tenantId,
            driver_id: driverId,
            trip_id: pt.trip_id || body.trip_id || null,
            lat: pLat,
            lng: pLng,
            speed: Number(pt.speed_kmh ?? pt.speed ?? 0) || 0,
            recorded_at: Number.isNaN(recorded.getTime()) ? new Date() : recorded,
            extra_data: pt,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (validWaypoints.length > 0) {
        await tx.tripBreadcrumb.createMany({ data: validWaypoints });
      }
    });

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      await this.redis.geoAdd(`geo:drivers:${tenantId}`, lng, lat, driverId);
    }

    // Sub-1ms Redis Active Session lookup + 2-point GPS Overspeed Debouncing (>= 2s) + 60s Cooldown
    let activeSession: {
      vehicleType: string;
      plateNumber: string;
      overspeedLimitKmh: number;
      driverName?: string;
    } | null = null;

    const cachedSessionRaw = await this.redis.get(`session:active:${driverId}`);
    if (cachedSessionRaw) {
      try {
        activeSession = JSON.parse(cachedSessionRaw);
      } catch {
        activeSession = null;
      }
    } else {
      // Lazy cache-miss fallback if Redis restarted mid-shift
      const activeLog = await this.prisma.withTenant(tenantId, async (tx) => {
        const log = await tx.vehicleCustodyLog.findFirst({
          where: { driver_id: driverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
          orderBy: { created_at: 'desc' },
        });
        if (!log) return null;
        const v = log.vehicle_id ? await tx.vehicle.findUnique({ where: { id: log.vehicle_id } }) : null;
        return { log, v };
      });
      if (activeLog) {
        const vType = activeLog.v?.vehicle_type || activeLog.log.vehicle_type || 'CAR';
        const pol = await this.policyService.getPolicyByType(tenantId, vType);
        activeSession = {
          vehicleType: vType,
          plateNumber: activeLog.v?.plate_number || '',
          overspeedLimitKmh: pol.overspeed_limit_kmh,
        };
        await this.redis.set(`session:active:${driverId}`, JSON.stringify(activeSession), 86400);
      }
    }

    let overspeedConfirmed = false;
    let overspeedDebounced = false;
    const speedLimit = activeSession?.overspeedLimitKmh ?? 120;
    const streakKey = `overspeed:streak:${driverId}`;
    const cooldownKey = `overspeed:cooldown:${driverId}`;

    if (activeSession && Number.isFinite(speedKmh) && speedKmh > speedLimit) {
      const nowMs = Date.now();
      const prevStreakRaw = await this.redis.get(streakKey);
      if (!prevStreakRaw) {
        // First spike -> debounce (wait for 2nd consecutive reading >= 2s later)
        overspeedDebounced = true;
        await this.redis.set(streakKey, JSON.stringify({ firstAt: nowMs, speed: speedKmh }), 30);
      } else {
        const prev = JSON.parse(prevStreakRaw) as { firstAt: number; speed: number };
        const elapsedMs = nowMs - prev.firstAt;
        if (elapsedMs >= 2000) {
          overspeedConfirmed = true;
          await this.redis.del(streakKey);
          const inCooldown = await this.redis.get(cooldownKey);
          if (!inCooldown) {
            await this.redis.set(cooldownKey, '1', 60);
            this.realtime.emit(tenantId, 'alert.created', {
              alert_type: 'OVERSPEED_VIOLATION',
              severity: 'CRITICAL',
              driver_id: driverId,
              driver_name: activeSession.driverName || driverId,
              vehicle_type: activeSession.vehicleType,
              plate_number: activeSession.plateNumber,
              speed_kmh: speedKmh,
              limit_kmh: speedLimit,
              message: `تجاوز سرعة (${activeSession.vehicleType}): ${Math.round(speedKmh)} كم/س (الحد الأقصى ${speedLimit} كم/س)`,
            });
          }
        } else {
          overspeedDebounced = true;
        }
      }
    } else if (Number.isFinite(speedKmh) && speedKmh <= speedLimit) {
      await this.redis.del(streakKey);
    }

    this.realtime.emit(tenantId, 'telemetry.updated', {
      driver_id: driverId,
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
      speed_kmh: speedKmh,
      battery_pct: batteryPct,
      is_online: isOnline,
      current_area: area,
      vehicle_type: activeSession?.vehicleType || 'CAR',
      overspeed_alert: overspeedConfirmed,
    });

    return {
      success: true,
      ingested: rawPoints.length,
      driver_id: driverId,
      recorded_at: nowIso,
      overspeed_limit_kmh: speedLimit,
      overspeed_alert: overspeedConfirmed,
      overspeed_debounced: overspeedDebounced,
    };
  }

  async getDriverTrips(
    tenantId: string,
    driverId?: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 20, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (driverId) where.driver_id = driverId;
      if (pg.status) where.status = pg.status;
      if (pg.from || pg.to) {
        where.created_at = {};
        if (pg.from) where.created_at.gte = pg.from;
        if (pg.to) where.created_at.lte = pg.to;
      }

      const [total, trips] = await Promise.all([
        tx.driverTrip.count({ where }),
        tx.driverTrip.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);

      const flattened = trips.map((t) => this.flattenTrip(t));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        tenant_id: tenantId,
        driver_id: driverId || null,
        count: total,
        items: flattened,
        trips: flattened,
        meta,
      };
    });
  }

  async getActiveTrip(tenantId: string, driverId: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const active = await tx.driverTrip.findFirst({
        where: { driver_id: driverId, status: { in: ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'] } },
        orderBy: { created_at: 'desc' },
      });
      return {
        success: true,
        has_active_trip: Boolean(active),
        trip: active ? this.flattenTrip(active) : null,
      };
    });
  }

  async acceptTrip(tenantId: string, body: Record<string, any>) {
    const driverId = String(body.driver_id || '').trim();
    if (!driverId) throw new BadRequestException('driver_id مطلوب');
    return this.prisma.withTenant(tenantId, async (tx) => {
      // Redlock FR-3.2: Driver MUST hold an active vehicle custody before accepting any trip
      const activeCustody = await tx.vehicleCustodyLog.findFirst({
        where: { driver_id: driverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
      });
      if (!activeCustody) {
        throw new BadRequestException(
          'قفل الوردية (Redlock FR-3.2): لا يمكنك استقبال رحلة قبل استلام وتوثيق عهدة مركبة مسجلة في شركتك.',
        );
      }

      const startLat = Number(body.start_latitude ?? body.lat ?? 24.7136);
      const startLng = Number(body.start_longitude ?? body.lng ?? 46.6753);
      const startArea = String(body.start_area || 'موقع الاستقبال الميداني');
      const nowIso = new Date().toISOString();

      const trip = await tx.driverTrip.create({
        data: {
          id: `TRP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          tenant_id: tenantId,
          driver_id: driverId,
          status: 'ACCEPTED',
          extra_data: {
            ...body,
            accepted_at: nowIso,
            start_latitude: startLat,
            start_longitude: startLng,
            start_area: startArea,
            current_area: startArea,
            distance_km: 0,
            fare_sar: Number(body.fare_sar ?? 25),
            custody_id: activeCustody.id,
            vehicle_id: activeCustody.vehicle_id,
            route_points: [
              { timestamp: nowIso, latitude: startLat, longitude: startLng, speed_kmh: 0, area: startArea },
            ],
          },
        },
      });
      return { success: true, trip: this.flattenTrip(trip) };
    });
  }

  async startTrip(authUser: AuthenticatedUser, tripId: string, body: Record<string, any>) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.driverTrip.findUnique({ where: { id: tripId } });
      if (!existing) throw new NotFoundException('الرحلة غير موجودة');
      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const lat = Number(body.latitude ?? prevExtra.start_latitude ?? 24.7136);
      const lng = Number(body.longitude ?? prevExtra.start_longitude ?? 46.6753);
      const speedKmh = Number(body.speed_kmh ?? 0);
      const area = String(body.area || prevExtra.start_area || 'نقطة الانطلاق');
      const nowIso = new Date().toISOString();

      const trip = await tx.driverTrip.update({
        where: { id: tripId },
        data: {
          status: 'IN_PROGRESS',
          extra_data: {
            ...prevExtra,
            started_at: nowIso,
            current_area: area,
            speed_kmh: speedKmh,
            route_points: [
              ...(Array.isArray(prevExtra.route_points) ? prevExtra.route_points : []),
              { timestamp: nowIso, latitude: lat, longitude: lng, speed_kmh: speedKmh, area },
            ],
          },
        },
      });

      const driver = await tx.driver.findUnique({ where: { id: existing.driver_id } });
      if (driver) {
        const dExtra = (driver.extra_data as Record<string, any>) || {};
        await tx.driver.update({
          where: { id: driver.id },
          data: {
            extra_data: {
              ...dExtra,
              telemetry_online: true,
              in_trip: true,
              active_trip_id: trip.id,
              lat,
              lng,
              speed_kmh: speedKmh,
              current_area: area,
              last_seen: nowIso,
            },
          },
        });
      }

      return { success: true, trip: this.flattenTrip(trip) };
    });
  }

  async recordTripWaypoint(authUser: AuthenticatedUser, tripId: string, body: Record<string, any>) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.driverTrip.findUnique({ where: { id: tripId } });
      if (!existing) throw new NotFoundException('الرحلة غير موجودة');
      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const lat = Number(body.latitude ?? body.lat ?? 24.7136);
      const lng = Number(body.longitude ?? body.lng ?? 46.6753);
      const speedKmh = Number(body.speed_kmh ?? body.speed ?? 0);
      const area = String(body.area || prevExtra.current_area || '');
      const nowIso = new Date().toISOString();

      const points = Array.isArray(prevExtra.route_points) ? [...prevExtra.route_points] : [];
      points.push({ timestamp: nowIso, latitude: lat, longitude: lng, speed_kmh: speedKmh, area });

      const trip = await tx.driverTrip.update({
        where: { id: tripId },
        data: {
          extra_data: {
            ...prevExtra,
            current_area: area,
            speed_kmh: speedKmh,
            route_points: points.slice(-500),
          },
        },
      });

      const driver = await tx.driver.findUnique({ where: { id: existing.driver_id } });
      if (driver) {
        const dExtra = (driver.extra_data as Record<string, any>) || {};
        await tx.driver.update({
          where: { id: driver.id },
          data: {
            extra_data: {
              ...dExtra,
              telemetry_online: true,
              in_trip: true,
              lat,
              lng,
              speed_kmh: speedKmh,
              current_area: area,
              last_seen: nowIso,
            },
          },
        });
      }

      return { success: true, trip: this.flattenTrip(trip) };
    });
  }

  async endTrip(authUser: AuthenticatedUser, tripId: string, body: Record<string, any>) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.driverTrip.findUnique({ where: { id: tripId } });
      if (!existing) throw new NotFoundException('الرحلة غير موجودة');
      const prevExtra = (existing.extra_data as Record<string, any>) || {};
      const endLat = Number(body.end_latitude ?? prevExtra.start_latitude ?? 24.7136);
      const endLng = Number(body.end_longitude ?? prevExtra.start_longitude ?? 46.6753);
      const endArea = String(body.end_area || 'نقطة الوصول');
      const distanceKm = Number(body.distance_km ?? prevExtra.distance_km ?? 0);
      const fareSar = Number(prevExtra.fare_sar ?? 25);
      const nowIso = new Date().toISOString();

      const trip = await tx.driverTrip.update({
        where: { id: tripId },
        data: {
          status: 'COMPLETED',
          extra_data: {
            ...prevExtra,
            ended_at: nowIso,
            end_latitude: endLat,
            end_longitude: endLng,
            end_area: endArea,
            current_area: endArea,
            distance_km: distanceKm,
            speed_kmh: 0,
          },
        },
      });

      let todayTrips = 1;
      const driver = await tx.driver.findUnique({ where: { id: existing.driver_id } });
      if (driver) {
        const dExtra = (driver.extra_data as Record<string, any>) || {};
        todayTrips = Number(dExtra.today_orders || 0) + 1;
        const monthTrips = Number(dExtra.current_month_orders || 0) + 1;
        await tx.driver.update({
          where: { id: driver.id },
          data: {
            extra_data: {
              ...dExtra,
              in_trip: false,
              active_trip_id: null,
              speed_kmh: 0,
              lat: endLat,
              lng: endLng,
              today_orders: todayTrips,
              current_month_orders: monthTrips,
              last_seen: nowIso,
            },
          },
        });
      }

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'TRIP_COMPLETED',
        accountDebit: 'الرحلات والتشغيل الميداني',
        accountCredit: `إتمام رحلة #${trip.id} (${distanceKm.toFixed(1)} كم) بواسطة ${authUser.fullName}`,
        amountSar: fareSar,
        entityRef: trip.id,
        performer: authUser.fullName,
      });

      return { success: true, trip: this.flattenTrip(trip), today_trips: todayTrips };
    });
  }

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private async issueDriverSessionTokens(
    driver: { id: string; tenant_id: string; full_name: string },
    deviceId?: string,
  ) {
    const accessToken = await this.jwtService.signAsync(
      {
        sub: driver.id,
        email: `${driver.id}@driver.asateel.local`,
        tenantId: driver.tenant_id,
        role: 'DRIVER',
        fullName: driver.full_name,
      },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: (process.env.JWT_DRIVER_ACCESS_EXPIRES || '15m') as any,
      },
    );

    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const tokenHash = this.hashToken(rawRefresh);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await this.prisma.withAuthBypass(async (tx) => {
      await tx.driverRefreshToken.create({
        data: {
          id: `DRT-${crypto.randomUUID()}`,
          driver_id: driver.id,
          tenant_id: driver.tenant_id,
          token_hash: tokenHash,
          device_id: deviceId || null,
          expires_at: expiresAt,
        },
      });
    });

    return {
      token: accessToken,
      access_token: accessToken,
      refresh_token: rawRefresh,
      expires_in: 900,
    };
  }

  // Real Driver OTP Challenge backed by Redis + Rate Limit + SmsGatewayService
  async driverSendOtp(body: Record<string, any>) {
    const identifier = String(body.phone || body.identifier || '').trim();
    if (!identifier) {
      throw new BadRequestException('يرجى إدخال رقم الجوال المسجل');
    }

    const rlKey = `otp_rl:${identifier.replace(/[^0-9a-zA-Z]/g, '').toLowerCase()}`;
    const sendCount = await this.redis.incrWithTtl(rlKey, 600); // 10 minutes window
    if (sendCount > 3) {
      throw new HttpException(
        'تجاوزت الحد المسموح لطلب رمز التحقق (3 محاولات كل 10 دقائق). يرجى المحاولة لاحقاً.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const driver = await this.prisma.withAuthBypass(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; tenant_id: string; full_name: string }>>`
        SELECT id, tenant_id, full_name FROM lookup_driver_for_login(${identifier})
      `;
      return rows[0] || null;
    });

    if (!driver) {
      throw new NotFoundException('رقم الجوال غير مسجل لأي سائق في المنصة');
    }

    const code = String(crypto.randomInt(100000, 999999));
    const otpKey = `otp:${identifier}`;
    await this.redis.set(
      otpKey,
      JSON.stringify({
        code,
        driverId: driver.id,
        tenantId: driver.tenant_id,
        attempts: 0,
      }),
      300, // 5 minutes TTL
    );

    const smsResult = await this.smsGateway.sendOtpSms(identifier, code);

    return {
      success: true,
      message: 'تم إرسال رمز التحقق إلى رقم الجوال المسجل (صالح لمدة 5 دقائق)',
      phone: identifier,
      provider: smsResult.provider,
    };
  }

  async driverVerifyOtp(body: Record<string, any>) {
    const identifier = String(body.phone || body.identifier || '').trim();
    const code = String(body.code || '').trim();
    if (!identifier || !code) {
      throw new BadRequestException('يرجى إدخال رقم الجوال ورمز التحقق');
    }

    const otpKey = `otp:${identifier}`;
    const raw = await this.redis.get(otpKey);
    if (!raw) {
      throw new UnauthorizedException('انتهت صلاحية رمز التحقق أو لم يتم طلبه، يرجى طلب رمز جديد');
    }

    const entry = JSON.parse(raw) as {
      code: string;
      driverId: string;
      tenantId: string;
      attempts: number;
    };

    entry.attempts += 1;
    if (entry.attempts > 5) {
      await this.redis.del(otpKey);
      throw new UnauthorizedException('تجاوزت الحد المسموح للمحاولات، يرجى طلب رمز جديد');
    }

    if (entry.code !== code) {
      await this.redis.set(otpKey, JSON.stringify(entry), 300);
      throw new UnauthorizedException('رمز التحقق غير صحيح');
    }

    await this.redis.del(otpKey);
    return this.driverAuthLogin({
      driver_id: entry.driverId,
      device_id: body.device_id,
      _otpVerified: true,
    });
  }

  async driverRefreshToken(body: Record<string, any>) {
    const rawRefresh = String(body.refresh_token || '').trim();
    if (!rawRefresh) {
      throw new UnauthorizedException('رمز التحديث (refresh_token) مطلوب');
    }
    const tokenHash = this.hashToken(rawRefresh);

    const record = await this.prisma.withAuthBypass((tx) =>
      tx.driverRefreshToken.findUnique({ where: { token_hash: tokenHash } }),
    );

    if (!record || record.revoked_at || record.expires_at < new Date()) {
      throw new UnauthorizedException('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً');
    }

    const { fullDriver, tenant } = await this.prisma.withTenant(record.tenant_id, async (tx) => {
      const d = await tx.driver.findUnique({ where: { id: record.driver_id } });
      const t = await tx.tenant.findUnique({ where: { id: record.tenant_id } });
      return { fullDriver: d, tenant: t };
    });

    if (!fullDriver || fullDriver.status === 'SUSPENDED' || !tenant?.is_active) {
      throw new UnauthorizedException('حساب السائق موقوف أو غير نشط');
    }

    // Rotate refresh token: revoke old token immediately
    await this.prisma.withAuthBypass((tx) =>
      tx.driverRefreshToken.update({
        where: { id: record.id },
        data: { revoked_at: new Date() },
      }),
    );

    const tokens = await this.issueDriverSessionTokens(fullDriver, record.device_id || undefined);
    return {
      success: true,
      ...tokens,
      driver: await this.hydrateDriverResponse(fullDriver.tenant_id, fullDriver, tenant.company_name),
    };
  }

  async driverLogout(user: AuthenticatedUser, body: Record<string, any>) {
    const rawRefresh = String(body.refresh_token || '').trim();
    await this.prisma.withAuthBypass(async (tx) => {
      if (rawRefresh) {
        const tokenHash = this.hashToken(rawRefresh);
        await tx.driverRefreshToken.updateMany({
          where: { token_hash: tokenHash },
          data: { revoked_at: new Date() },
        });
      } else {
        await tx.driverRefreshToken.updateMany({
          where: { driver_id: user.sub, tenant_id: user.tenantId, revoked_at: null },
          data: { revoked_at: new Date() },
        });
      }
    });
    return { success: true, message: 'تم تسجيل الخروج وإلغاء الجلسة بنجاح' };
  }

  async setDriverPassword(user: AuthenticatedUser, body: Record<string, any>) {
    const newPassword = String(body.new_password || body.password || '').trim();
    if (newPassword.length < 6) {
      throw new BadRequestException('يجب أن تتكون كلمة المرور من 6 أحرف على الأقل');
    }
    const targetDriverId =
      user.role === 'DRIVER' ? user.sub : String(body.driver_id || '').trim();
    if (!targetDriverId) {
      throw new BadRequestException('معرف السائق مطلوب');
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.withTenant(user.tenantId, async (tx) => {
      await tx.driver.update({
        where: { id: targetDriverId },
        data: {
          password_hash: passwordHash,
          failed_login_attempts: 0,
          locked_until: null,
          token_version: { increment: 1 },
        },
      });
    });
    return { success: true, message: 'تم تحديث كلمة المرور بنجاح' };
  }

  async registerDeviceToken(user: AuthenticatedUser, body: Record<string, any>) {
    const fcmToken = String(body.fcm_token || body.token || '').trim();
    const deviceId = String(body.device_id || '').trim();
    if (!fcmToken) {
      throw new BadRequestException('fcm_token مطلوب');
    }
    await this.prisma.withTenant(user.tenantId, async (tx) => {
      await tx.driver.update({
        where: { id: user.sub },
        data: {
          fcm_token: fcmToken,
          ...(deviceId ? { device_id: deviceId } : {}),
        },
      });
    });
    return { success: true, message: 'تم تسجيل رمز الإشعارات الفورية للجهاز بنجاح' };
  }

  // Real Driver Self-Registration bound to an existing company (requires real company_code / tenant_id)
  async driverSelfRegister(body: Record<string, any>) {
    const companyCode = String(body.company_code || body.tenant_id || '').trim();
    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').trim();
    const nationalId = String(body.national_id_iqama || '').trim();
    const rawPassword = String(body.password || '').trim();

    if (!companyCode) {
      throw new BadRequestException('يرجى إدخال كود الشركة (Company Code) المعتمد من مدير التشغيل');
    }
    if (!fullName || fullName.length < 3 || !nationalId || !phone) {
      throw new BadRequestException('يرجى استكمال الاسم الكامل ورقم الهوية/الإقامة ورقم الجوال');
    }

    const tenant = await this.prisma.withAuthBypass((tx) =>
      tx.tenant.findFirst({
        where: { id: { equals: companyCode, mode: 'insensitive' } },
      }),
    );

    if (!tenant) {
      throw new NotFoundException('كود الشركة غير صحيح أو غير مسجل في المنصة');
    }

    const driverId = `DRV-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
    const passwordHash = rawPassword.length >= 6 ? await bcrypt.hash(rawPassword, 12) : null;

    const created = await this.prisma.withTenant(tenant.id, async (tx) => {
      try {
        const drv = await tx.driver.create({
          data: {
            id: driverId,
            tenant_id: tenant.id,
            full_name: fullName,
            nationality: String(body.nationality || 'سعودي'),
            national_id_iqama: nationalId,
            phone,
            password_hash: passwordHash,
            tga_card_number: `TGA-${new Date().getUTCFullYear()}-${crypto.randomInt(1000, 9999)}`,
            sponsorship_type: 'كفالة الشركة المباشرة',
            scheme_type: 'FIXED_PLUS_TIERED_BONUS',
            base_salary: 0,
            monthly_target_orders: 350,
            iban: '',
            assigned_partner_id: '',
            assigned_partner_name: String(body.city ? `القطاع الميداني — ${body.city}` : 'أسطول خاص مباشر'),
            assigned_vehicle_plate: 'غير معينة',
            compliance_status: 'COMPLIANT',
            status: 'ACTIVE',
            status_label: 'نشط (تسجيل عبر تطبيق السائق)',
            extra_data: {
              city: body.city || '',
              today_orders: 0,
              current_month_orders: 0,
              sla_rate: 100,
              rating: 5,
            },
          },
        });

        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: tenant.id,
          entryType: 'DRIVER_SELF_REGISTERED',
          accountDebit: 'شؤون السائقين والامتثال',
          accountCredit: `انضمام سائق عبر التطبيق: ${drv.full_name} (#${drv.id})`,
          amountSar: 0,
          entityRef: drv.id,
          performer: drv.full_name,
        });

        return drv;
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException('رقم الهوية / الإقامة مسجل مسبقاً لدى هذه الشركة — يمكنك تسجيل الدخول مباشرة');
        }
        throw err;
      }
    });

    const tokens = await this.issueDriverSessionTokens(created, body.device_id);

    return {
      success: true,
      ...tokens,
      driver: await this.hydrateDriverResponse(tenant.id, created, tenant.company_name),
    };
  }

  // Mobile Driver App Auth (issues signed JWT access_token + rotatable refresh_token)
  async driverAuthLogin(body: Record<string, any>) {
    const identifier = String(
      body.identifier || body.phone || body.national_id_iqama || body.driver_id || '',
    ).trim();
    if (!identifier) {
      throw new UnauthorizedException('يرجى إدخال رقم الجوال أو الهوية أو كود السائق');
    }

    const driver = await this.prisma.withAuthBypass(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; tenant_id: string; full_name: string }>>`
        SELECT id, tenant_id, full_name FROM lookup_driver_for_login(${identifier})
      `;
      return rows[0] || null;
    });

    if (!driver) {
      throw new UnauthorizedException('حساب السائق غير مسجل في المنصة، يرجى التأكد من البيانات أو التواصل مع مدير التشغيل');
    }

    const { fullDriver, tenant } = await this.prisma.withTenant(driver.tenant_id, async (tx) => {
      const d = await tx.driver.findUnique({ where: { id: driver.id } });
      const t = await tx.tenant.findUnique({ where: { id: driver.tenant_id } });
      return { fullDriver: d, tenant: t };
    });
    if (!fullDriver || !tenant?.is_active) {
      throw new UnauthorizedException('حساب السائق غير مسجل في المنصة');
    }
    if (fullDriver.status === 'SUSPENDED') {
      throw new UnauthorizedException('تم إيقاف حساب السائق من قِبل الإدارة');
    }

    // Account lockout check (5 failed attempts -> 15 min lockout)
    if (fullDriver.locked_until && fullDriver.locked_until > new Date()) {
      throw new HttpException(
        'تم تعليق تسجيل الدخول مؤقتاً بسبب محاولات خاطئة متكررة — يرجى المحاولة بعد 15 دقيقة',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otpVerified = body._otpVerified === true;
    const requirePassword = process.env.REQUIRE_DRIVER_PASSWORD === 'true';
    const providedPassword = typeof body.password === 'string' ? body.password.trim() : '';

    if (!otpVerified && (requirePassword || (providedPassword.length > 0 && fullDriver.password_hash))) {
      if (!providedPassword || !fullDriver.password_hash) {
        throw new UnauthorizedException('يرجى إدخال كلمة المرور أو تسجيل الدخول عبر رمز التحقق (OTP)');
      }
      const valid = await bcrypt.compare(providedPassword, fullDriver.password_hash);
      if (!valid) {
        const nextAttempts = (fullDriver.failed_login_attempts || 0) + 1;
        const lockUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await this.prisma.withTenant(fullDriver.tenant_id, (tx) =>
          tx.driver.update({
            where: { id: fullDriver.id },
            data: {
              failed_login_attempts: nextAttempts,
              locked_until: lockUntil,
            },
          }),
        );
        throw new UnauthorizedException('كلمة المرور غير صحيحة');
      }
    }

    if ((fullDriver.failed_login_attempts || 0) > 0 || fullDriver.locked_until) {
      await this.prisma.withTenant(fullDriver.tenant_id, (tx) =>
        tx.driver.update({
          where: { id: fullDriver.id },
          data: { failed_login_attempts: 0, locked_until: null },
        }),
      );
    }

    const tokens = await this.issueDriverSessionTokens(fullDriver, body.device_id);

    return {
      success: true,
      ...tokens,
      driver: await this.hydrateDriverResponse(fullDriver.tenant_id, fullDriver, tenant?.company_name),
    };
  }
}
