import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { RedisService } from '../common/services/redis.service';
import { FleetPolicyService } from './fleet-policy.service';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

@Injectable()
export class VehiclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly realtime: RealtimeEventsService,
    private readonly redis: RedisService,
    private readonly policyService: FleetPolicyService,
  ) {}

  private flatten(v: any) {
    const extra = (v.extra_data as Record<string, any>) || {};
    const specs = (v.specs as Record<string, any>) || {};
    const vehicleType = String(v.vehicle_type || extra.vehicle_type || 'CAR').toUpperCase();
    const powerSource = String(v.power_source || extra.power_source || 'PETROL').toUpperCase();
    const odo = Number(v.odometer_km ?? extra.current_odometer ?? 0);
    const interval = Number(v.maintenance_interval_km ?? (vehicleType === 'MOTORCYCLE' ? 2000 : 10000));
    const nextSvc = Number(v.next_service_odometer_km || odo + interval);
    return {
      ...extra,
      ...v,
      vehicle_type: vehicleType,
      power_source: powerSource,
      specs,
      model_name: v.model ?? extra.model_name ?? '',
      current_odometer: odo,
      maintenance_interval_km: interval,
      next_service_odometer_km: nextSvc,
      km_until_service: nextSvc - odo,
      fuel_level_pct: extra.fuel_level_pct ?? specs.battery_soc_pct ?? 100,
    };
  }

  private checkDriverLicenseEligibility(
    driver: { allowed_vehicle_types?: string[]; license_expiries?: any; license_expiry_date?: string | null },
    vehicleType: string,
  ): { allowed: boolean; code?: string; reason?: string } {
    const vType = String(vehicleType || 'CAR').toUpperCase();
    const allowedList =
      Array.isArray(driver.allowed_vehicle_types) && driver.allowed_vehicle_types.length > 0
        ? driver.allowed_vehicle_types.map((t) => String(t).toUpperCase())
        : ['CAR'];

    if (!allowedList.includes(vType)) {
      return {
        allowed: false,
        code: 'LICENSE_CATEGORY_NOT_ALLOWED',
        reason:
          vType === 'MOTORCYCLE'
            ? 'غير مصرح لك بقيادة الدراجات النارية! رخصة القيادة المسجلة لا تشمل فئة MOTORCYCLE.'
            : `رخصة القيادة المسجلة لك لا تشمل فئة المركبة (${vType}).`,
      };
    }

    const expiries = (driver.license_expiries as Record<string, any>) || {};
    const classExpiry = expiries[vType] || (vType === 'CAR' ? driver.license_expiry_date : undefined);
    if (classExpiry) {
      const expTs = new Date(String(classExpiry)).getTime();
      if (!Number.isNaN(expTs) && expTs < Date.now()) {
        return {
          allowed: false,
          code: 'LICENSE_CATEGORY_EXPIRED',
          reason:
            vType === 'MOTORCYCLE'
              ? 'رخصة قيادة الدراجات النارية منتهية الصلاحية — يُمنع استلام الدراجة حتى التجديد.'
              : `رخصة قيادة فئة (${vType}) منتهية الصلاحية — يُمنع استلام المركبة حتى التجديد.`,
        };
      }
    }

    return { allowed: true };
  }

  async findAll(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (query.vehicle_type && query.vehicle_type !== 'ALL') {
        where.vehicle_type = String(query.vehicle_type).toUpperCase();
      }
      if (query.power_source && query.power_source !== 'ALL') {
        where.power_source = String(query.power_source).toUpperCase();
      }
      if (pg.search) {
        where.OR = [
          { plate_number: { contains: pg.search, mode: 'insensitive' } },
          { model: { contains: pg.search, mode: 'insensitive' } },
          { id: { contains: pg.search, mode: 'insensitive' } },
          { vin: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [total, rows] = await Promise.all([
        tx.vehicle.count({ where }),
        tx.vehicle.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const vehicles = rows.map((r) => this.flatten(r));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        tenant_id: tenantId,
        count: total,
        items: vehicles,
        vehicles,
        meta,
      };
    });
  }

  async findAvailable(
    tenantId: string,
    query: Record<string, any> = {},
    driverId?: string,
  ) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = { status: { in: ['AVAILABLE', 'READY'] } };
      if (query.vehicle_type && query.vehicle_type !== 'ALL') {
        where.vehicle_type = String(query.vehicle_type).toUpperCase();
      }
      if (query.power_source && query.power_source !== 'ALL') {
        where.power_source = String(query.power_source).toUpperCase();
      }
      if (pg.search) {
        where.OR = [
          { plate_number: { contains: pg.search, mode: 'insensitive' } },
          { model: { contains: pg.search, mode: 'insensitive' } },
          { id: { contains: pg.search, mode: 'insensitive' } },
        ];
      }

      // Filter strictly by Driver's valid non-expired vehicle license categories
      if (driverId) {
        const drv = await tx.driver.findUnique({ where: { id: driverId } });
        if (drv) {
          const validTypes = ['CAR', 'MOTORCYCLE', 'VAN'].filter(
            (vt) => this.checkDriverLicenseEligibility(drv, vt).allowed,
          );
          if (where.vehicle_type) {
            if (!validTypes.includes(where.vehicle_type)) {
              const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total: 0 });
              return { success: true, tenant_id: tenantId, count: 0, items: [], vehicles: [], meta };
            }
          } else {
            where.vehicle_type = { in: validTypes.length > 0 ? validTypes : ['__NONE__'] };
          }
        }
      }

      const [total, rows] = await Promise.all([
        tx.vehicle.count({ where }),
        tx.vehicle.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const vehicles = rows.map((r) => this.flatten(r));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        success: true,
        tenant_id: tenantId,
        count: total,
        items: vehicles,
        vehicles,
        meta,
      };
    });
  }

  async getVehicleComplianceAlerts(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 200);
    const policies = await this.policyService.getPoliciesForTenant(tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    return this.prisma.withTenant(tenantId, async (tx) => {
      const vehicles = await tx.vehicle.findMany();
      const now = Date.now();
      const alerts: Array<Record<string, any>> = [];

      for (const v of vehicles) {
        const extra = (v.extra_data as Record<string, any>) || {};
        const vType = String(v.vehicle_type || 'CAR').toUpperCase();
        const policy = policyMap.get(vType);
        const warnKm = policy?.warning_threshold_km ?? (vType === 'MOTORCYCLE' ? 300 : 1000);

        // 1. Periodic Maintenance Odometer Alerts (Policy-Driven)
        if (v.next_service_odometer_km > 0) {
          const kmLeft = v.next_service_odometer_km - v.odometer_km;
          if (kmLeft <= warnKm) {
            const isCritical = kmLeft <= 0;
            alerts.push({
              alert_kind: 'PERIODIC_MAINTENANCE',
              vehicle_id: v.id,
              vehicle_type: vType,
              plate_number: v.plate_number,
              model: v.model,
              odometer_km: v.odometer_km,
              next_service_odometer_km: v.next_service_odometer_km,
              km_remaining: kmLeft,
              days_remaining: isCritical ? -1 : Math.max(1, Math.round(kmLeft / 80)),
              severity: isCritical ? 'CRITICAL' : 'WARNING',
              message: isCritical
                ? `تجاوزت ${vType === 'MOTORCYCLE' ? 'الدراجة النارية' : 'المركبة'} (${v.plate_number}) موعد الصيانة الدورية بـ ${Math.abs(kmLeft)} كم!`
                : `${vType === 'MOTORCYCLE' ? 'الدراجة النارية' : 'المركبة'} (${v.plate_number}) تقترب من موعد الصيانة الدورية (متبقي ${kmLeft} كم)`,
            });
          }
        }

        // 2. Document Expiry Alerts (Istimara / Insurance / Fahas)
        const checks: Array<{ key: string; label: string; dateStr?: string }> = [
          { key: 'registration_expiry', label: 'استمارة المركبة', dateStr: extra.registration_expiry || extra.istimara_expiry },
          { key: 'insurance_expiry', label: 'تأمين المركبة', dateStr: extra.insurance_expiry },
          { key: 'fahas_expiry', label: 'الفحص الدوري (فحص)', dateStr: extra.fahas_expiry || extra.inspection_expiry },
        ];

        for (const c of checks) {
          if (!c.dateStr) continue;
          const ts = new Date(c.dateStr).getTime();
          if (Number.isNaN(ts)) continue;
          const daysLeft = Math.round((ts - now) / 86400000);
          if (daysLeft <= 30) {
            alerts.push({
              alert_kind: 'DOCUMENT_EXPIRY',
              vehicle_id: v.id,
              vehicle_type: vType,
              plate_number: v.plate_number,
              model: v.model,
              document_type: c.key,
              document_label: c.label,
              expiry_date: c.dateStr,
              days_remaining: daysLeft,
              severity: daysLeft <= 7 ? 'CRITICAL' : 'WARNING',
              message:
                daysLeft < 0
                  ? `${c.label} منتهية منذ ${Math.abs(daysLeft)} يوم للمركبة ${v.plate_number}`
                  : `${c.label} تنتهي خلال ${daysLeft} يوم للمركبة ${v.plate_number}`,
            });
          }
        }
      }

      alerts.sort((a, b) => (a.days_remaining ?? 999) - (b.days_remaining ?? 999));
      const sevParam = String(query.severity || 'ALL').toUpperCase();
      const filtered = sevParam === 'ALL' ? alerts : alerts.filter((a) => a.severity === sevParam);
      const total = filtered.length;
      const paged = filtered.slice(pg.skip, pg.skip + pg.limit);
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        tenant_id: tenantId,
        count: total,
        critical_count: alerts.filter((a) => a.severity === 'CRITICAL').length,
        items: paged,
        alerts: paged,
        meta,
      };
    });
  }

  async findOne(tenantId: string, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const row = await tx.vehicle.findUnique({ where: { id: cleanId } });
      if (!row) throw new NotFoundException('المركبة غير موجودة');
      return { tenant_id: tenantId, vehicle: this.flatten(row) };
    });
  }

  async create(authUser: AuthenticatedUser, body: Record<string, any>) {
    const plate = String(body.plate_number || body.plate || '').trim();
    const model = String(body.model || body.model_name || body.make_model || '').trim();
    if (!plate || !model) {
      throw new BadRequestException('يرجى إدخال رقم اللوحة وطراز المركبة');
    }

    const vType = String(body.vehicle_type || 'CAR').trim().toUpperCase();
    const powerSource = String(body.power_source || 'PETROL').trim().toUpperCase();
    const policy = await this.policyService.getPolicyByType(authUser.tenantId, vType);
    const odo = Number(body.odometer_km ?? body.current_odometer ?? 0);
    const interval = Number(body.maintenance_interval_km || policy.maintenance_interval_km);
    const nextServiceOdo = Number(body.next_service_odometer_km || odo + interval);
    const prefix = vType === 'MOTORCYCLE' ? 'MOTO' : vType === 'VAN' ? 'VAN' : 'CAR';
    const id = `${prefix}-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

    const specs = {
      ...(body.specs && typeof body.specs === 'object' ? body.specs : {}),
      ...(body.engine_cc ? { engine_cc: Number(body.engine_cc) } : {}),
      ...(body.battery_capacity_kwh ? { battery_capacity_kwh: Number(body.battery_capacity_kwh) } : {}),
      ...(body.battery_health_pct ? { battery_health_pct: Number(body.battery_health_pct) } : {}),
      ...(body.swap_cycles !== undefined ? { swap_cycles: Number(body.swap_cycles) } : {}),
    };

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const created = await tx.vehicle.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          plate_number: plate,
          model,
          year: Number(body.year || new Date().getUTCFullYear()),
          vin: String(body.vin || body.chassis_number || ''),
          vehicle_type: vType,
          power_source: powerSource,
          specs: specs as any,
          maintenance_interval_km: interval,
          next_service_odometer_km: nextServiceOdo,
          status: String(body.status || 'AVAILABLE'),
          odometer_km: odo,
          extra_data: {
            ...body,
            vehicle_type: vType,
            power_source: powerSource,
            fuel_level_pct: Number(body.fuel_level_pct ?? 100),
          },
        },
      });
      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'VEHICLE_REGISTERED',
        accountDebit: 'إدارة الأسطول والأصول',
        accountCredit: `تسجيل ${vType === 'MOTORCYCLE' ? 'دراجة نارية' : 'مركبة'} جديدة: ${created.model} (${created.plate_number})`,
        amountSar: 0,
        entityRef: created.id,
        performer: authUser.fullName,
      });
      return { success: true, vehicle: this.flatten(created) };
    });
  }

  private normalizeVehicleType(raw?: string): 'CAR' | 'MOTORCYCLE' | 'VAN' {
    const s = String(raw || '').trim().toLowerCase();
    if (
      s === 'motorcycle' ||
      s === 'moto' ||
      s === 'bike' ||
      s.includes('دراج') ||
      s.includes('موتو') ||
      s.includes('دباب')
    ) {
      return 'MOTORCYCLE';
    }
    if (s === 'van' || s.includes('فان') || s.includes('شحن') || s.includes('حافل')) {
      return 'VAN';
    }
    return 'CAR';
  }

  private normalizePowerSource(raw?: string): 'PETROL' | 'ELECTRIC' | 'HYBRID' {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'electric' || s === 'ev' || s.includes('كهرب')) return 'ELECTRIC';
    if (s === 'hybrid' || s.includes('هجين') || s.includes('هايبرد')) return 'HYBRID';
    return 'PETROL';
  }

  async bulkCreate(authUser: AuthenticatedUser, rows: Array<Record<string, any>>) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('يرجى إرسال مركبة واحدة على الأقل للاستيراد الجماعي');
    }
    if (rows.length > 500) {
      throw new BadRequestException('الحد الأقصى للاستيراد الجماعي هو 500 مركبة/دراجة في الدفعة الواحدة');
    }

    const policies = await this.policyService.getPoliciesForTenant(authUser.tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existingRows = await tx.vehicle.findMany({ select: { plate_number: true } });
      const knownPlates = new Set(
        existingRows.map((e) => String(e.plate_number || '').trim().toLowerCase()),
      );

      const imported: any[] = [];
      const skipped: Array<{ row: number; plate_number: string; reason: string }> = [];
      const errors: Array<{ row: number; plate_number?: string; reason: string }> = [];

      let carsCount = 0;
      let motosCount = 0;
      let vansCount = 0;

      for (let idx = 0; idx < rows.length; idx++) {
        const body = rows[idx] || {};
        const plate = String(body.plate_number || body.plate || '').trim();
        const model = String(body.model || body.model_name || body.make_model || '').trim();

        if (!plate || !model) {
          errors.push({
            row: idx + 1,
            plate_number: plate || undefined,
            reason: 'رقم اللوحة أو الموديل مفقود',
          });
          continue;
        }

        const plateNorm = plate.toLowerCase();
        if (knownPlates.has(plateNorm)) {
          skipped.push({
            row: idx + 1,
            plate_number: plate,
            reason: 'رقم اللوحة مسجل مسبقاً في الأسطول (تم التجاوز)',
          });
          continue;
        }
        knownPlates.add(plateNorm);

        const vType = this.normalizeVehicleType(body.vehicle_type || body.type);
        const powerSource = this.normalizePowerSource(body.power_source || body.power);
        const policy = policyMap.get(vType);
        const odo = Math.max(0, Number(body.odometer_km ?? body.current_odometer ?? 0) || 0);
        const defaultInterval = vType === 'MOTORCYCLE' ? 2000 : vType === 'VAN' ? 8000 : 10000;
        const interval = Number(body.maintenance_interval_km || policy?.maintenance_interval_km || defaultInterval);
        const nextServiceOdo = Number(body.next_service_odometer_km || odo + interval);
        const prefix = vType === 'MOTORCYCLE' ? 'MOTO' : vType === 'VAN' ? 'VAN' : 'CAR';
        const id = `${prefix}-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

        const specs: Record<string, any> = {
          ...(body.specs && typeof body.specs === 'object' ? body.specs : {}),
        };
        if (powerSource === 'ELECTRIC') {
          specs.battery_capacity_kwh = Number(body.battery_capacity_kwh || 4.8);
          specs.battery_health_pct = Number(body.battery_health_pct ?? 100);
          specs.battery_soc_pct = Number(body.battery_soc_pct ?? 100);
          specs.swap_cycles = Number(body.swap_cycles ?? 0);
        } else if (body.engine_cc || vType === 'MOTORCYCLE') {
          specs.engine_cc = Number(body.engine_cc || (vType === 'MOTORCYCLE' ? 150 : 1500));
        }

        const created = await tx.vehicle.create({
          data: {
            id,
            tenant_id: authUser.tenantId,
            plate_number: plate,
            model,
            year: Number(body.year || new Date().getUTCFullYear()) || new Date().getUTCFullYear(),
            vin: String(body.vin || body.chassis_number || ''),
            vehicle_type: vType,
            power_source: powerSource,
            specs,
            maintenance_interval_km: interval,
            next_service_odometer_km: nextServiceOdo,
            status: 'AVAILABLE',
            odometer_km: odo,
            extra_data: {
              vehicle_type: vType,
              power_source: powerSource,
              fuel_level_pct: Number(body.fuel_level_pct ?? 100),
              ...(body.color ? { color: String(body.color) } : {}),
              ...(body.insurance_expiry ? { insurance_expiry: String(body.insurance_expiry) } : {}),
              ...(body.istimara_expiry ? { istimara_expiry: String(body.istimara_expiry) } : {}),
              ...(body.fahas_expiry ? { fahas_expiry: String(body.fahas_expiry) } : {}),
              bulk_imported: true,
            },
          },
        });

        if (vType === 'MOTORCYCLE') motosCount++;
        else if (vType === 'VAN') vansCount++;
        else carsCount++;

        imported.push(this.flatten(created));
      }

      let ledgerHash: string | null = null;
      if (imported.length > 0) {
        const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'FLEET_BULK_IMPORTED',
          accountDebit: 'إدارة الأسطول متعدد الأصول',
          accountCredit: `استيراد جماعي لـ ${imported.length} أصل (سيارات: ${carsCount}، دراجات: ${motosCount}، فانات: ${vansCount})`,
          amountSar: 0,
          entityRef: `BULK-VEH-${imported.length}`,
          performer: authUser.fullName,
        });
        ledgerHash = ledger.sha256_hash;
      }

      return {
        success: true,
        imported_count: imported.length,
        skipped_count: skipped.length,
        failed_count: errors.length,
        breakdown: { cars: carsCount, motorcycles: motosCount, vans: vansCount },
        imported,
        skipped,
        errors,
        ledger_hash: ledgerHash,
      };
    });
  }

  async completePeriodicService(
    authUser: AuthenticatedUser,
    id: string,
    body: Record<string, any>,
  ) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.vehicle.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المركبة غير موجودة');

      const odo = Number(body.odometer_km ?? existing.odometer_km);
      const interval = existing.maintenance_interval_km || (existing.vehicle_type === 'MOTORCYCLE' ? 2000 : 10000);
      const nextServiceOdo = odo + interval;
      const costSar = Number(body.cost_sar || 0);
      const notes = String(body.notes || 'صيانة دورية معتمدة (تغيير زيت / فحص فرامل وإطارات)');

      const updated = await tx.vehicle.update({
        where: { id: cleanId },
        data: {
          odometer_km: odo,
          next_service_odometer_km: nextServiceOdo,
          status: existing.status === 'MAINTENANCE' ? 'AVAILABLE' : existing.status,
          extra_data: {
            ...((existing.extra_data as any) || {}),
            last_service_at: new Date().toISOString(),
            last_service_odometer_km: odo,
            last_service_notes: notes,
          },
        },
      });

      const entry = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'VEHICLE_SERVICE_COMPLETED',
        accountDebit: 'الصيانة الدورية وسلامة الأسطول',
        accountCredit: `اعتماد صيانة ${updated.model} (${updated.plate_number}) عند ${odo.toLocaleString()} كم — القادمة عند ${nextServiceOdo.toLocaleString()} كم`,
        amountSar: costSar,
        entityRef: updated.id,
        performer: authUser.fullName,
      });

      return {
        success: true,
        vehicle: this.flatten(updated),
        ledger_hash: entry.sha256_hash,
      };
    });
  }

  async update(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.vehicle.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المركبة غير موجودة');
      const updated = await tx.vehicle.update({
        where: { id: cleanId },
        data: {
          ...(body.plate_number ? { plate_number: String(body.plate_number) } : {}),
          ...(body.model ? { model: String(body.model) } : {}),
          ...(body.vehicle_type ? { vehicle_type: String(body.vehicle_type).toUpperCase() } : {}),
          ...(body.power_source ? { power_source: String(body.power_source).toUpperCase() } : {}),
          ...(body.specs ? { specs: { ...((existing.specs as any) || {}), ...body.specs } } : {}),
          ...(body.status ? { status: String(body.status) } : {}),
          ...(body.odometer_km !== undefined ? { odometer_km: Number(body.odometer_km) } : {}),
          ...(body.next_service_odometer_km !== undefined
            ? { next_service_odometer_km: Number(body.next_service_odometer_km) }
            : {}),
          extra_data: { ...((existing.extra_data as any) || {}), ...body },
        },
      });
      return { success: true, vehicle: this.flatten(updated) };
    });
  }

  async remove(authUser: AuthenticatedUser, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.vehicle.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المركبة غير موجودة');
      await tx.vehicle.delete({ where: { id: cleanId } });
      return { success: true, removed: existing };
    });
  }

  async getCustodyLogs(
    tenantId: string,
    driverId?: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 50, 100);
    const { total, logs } = await this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (driverId) where.driver_id = driverId;
      else if (pg.driverId) where.driver_id = pg.driverId;
      if (pg.vehicleId) where.vehicle_id = pg.vehicleId;
      if (pg.status) where.status = pg.status;
      if (query.vehicle_type && query.vehicle_type !== 'ALL') {
        where.vehicle_type = String(query.vehicle_type).toUpperCase();
      }
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { driver_id: { contains: pg.search, mode: 'insensitive' } },
          { vehicle_id: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [cnt, rows] = await Promise.all([
        tx.vehicleCustodyLog.count({ where }),
        tx.vehicleCustodyLog.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      return { total: cnt, logs: rows };
    });

    const hydrated = await Promise.all(
      logs.map(async (l) => {
        const extra = (l.extra_data as Record<string, any>) || {};
        let signatureUrl: string | null = null;
        if (typeof extra.signature_image_key === 'string' && extra.signature_image_key.startsWith(`${tenantId}/`)) {
          signatureUrl = await this.storage.getTenantSignedUrl(tenantId, extra.signature_image_key).catch(() => null);
        }
        return {
          ...extra,
          ...l,
          ...(signatureUrl ? { signature_image_url: signatureUrl } : {}),
        };
      }),
    );

    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return {
      tenant_id: tenantId,
      count: total,
      items: hydrated,
      custody_logs: hydrated,
      meta,
    };
  }

  async getActiveCustody(tenantId: string, driverId: string) {
    const cleanDriverId = decodeURIComponent(driverId).replace(/^#/, '');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const active = await tx.vehicleCustodyLog.findFirst({
        where: { driver_id: cleanDriverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
        orderBy: { created_at: 'desc' },
      });
      if (!active) {
        return {
          success: true,
          has_active_custody: false,
          vehicle_id: null,
          vehicle_type: null,
          power_source: null,
          plate_number: null,
          vehicle_model: null,
          equipment_id: null,
          checkout_odometer: 0,
          checkout_fuel_pct: 0,
          custody: null,
        };
      }
      const extra = (active.extra_data as Record<string, any>) || {};
      const vehicle = active.vehicle_id
        ? await tx.vehicle.findUnique({ where: { id: active.vehicle_id } })
        : null;
      return {
        success: true,
        has_active_custody: true,
        custody_id: active.id,
        vehicle_id: active.vehicle_id,
        vehicle_type: vehicle?.vehicle_type || active.vehicle_type || 'CAR',
        power_source: vehicle?.power_source || extra.power_source || 'PETROL',
        specs: vehicle?.specs || extra.specs || {},
        plate_number: vehicle?.plate_number || extra.vehicle_plate || extra.plate_number || '',
        vehicle_model: vehicle?.model || extra.vehicle_model || '',
        equipment_id: active.equipment_id || extra.equipment_id || null,
        checkout_odometer: Number(extra.odometer_km ?? vehicle?.odometer_km ?? 0),
        checkout_fuel_pct: Number(extra.fuel_level_percent ?? 100),
        custody: { ...extra, ...active },
      };
    });
  }

  async uploadCustodyPhoto(authUser: AuthenticatedUser, body: Record<string, any>) {
    const rawImage = body.image_base64 || body.image || body.photo;
    if (!rawImage || typeof rawImage !== 'string') {
      throw new BadRequestException('يرجى إرسال صورة الفحص بصيغة Base64 صالحة');
    }
    const side = String(body.side || 'front');
    const entityId = String(body.vehicle_id || body.driver_id || authUser.sub);
    const key = await this.storage.uploadBase64Image({
      tenantId: authUser.tenantId,
      folder: 'custody-photos',
      entityId,
      kind: side,
      base64Input: rawImage,
    });
    const signedUrl = await this.storage.getTenantSignedUrl(authUser.tenantId, key);
    return { success: true, key, url: signedUrl, side };
  }

  async submitCustody(
    authUser: AuthenticatedUser,
    actionType: 'CHECKOUT' | 'CHECKIN',
    body: Record<string, any>,
  ) {
    const driverId =
      authUser.role === 'DRIVER'
        ? authUser.sub
        : String(body.driver_id || authUser.sub || '').trim();

    if (!driverId) {
      throw new BadRequestException('معرف السائق مطلوب لتوثيق العهدة');
    }

    const id = `CST-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    // Upload digital signature PNG to MinIO S3 if sent as base64
    let signatureImageKey: string | undefined =
      typeof body.signature_image_key === 'string' && body.signature_image_key.startsWith(`${authUser.tenantId}/`)
        ? body.signature_image_key
        : undefined;
    if (!signatureImageKey && typeof body.signature_base64 === 'string' && body.signature_base64.trim().length > 64) {
      signatureImageKey = await this.storage.uploadBase64Image({
        tenantId: authUser.tenantId,
        folder: 'custody-signatures',
        entityId: id,
        kind: actionType.toLowerCase(),
        base64Input: body.signature_base64,
      });
    }
    const cleanBody = { ...body };
    delete cleanBody.signature_base64;

    // Pre-fetch tenant policies for policy-driven validation (Redis cached)
    const tenantPolicies = await this.policyService.getPoliciesForTenant(authUser.tenantId);
    const policyMap = new Map(tenantPolicies.map((p) => [p.vehicle_type, p]));

    let redisSessionPayload: Record<string, any> | null = null;
    let discrepancyAlert: Record<string, any> | null = null;

    const result = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const driver = await tx.driver.findUnique({ where: { id: driverId } });
      if (!driver) {
        throw new NotFoundException('السائق غير مسجل في هذه الشركة');
      }

      const driverExtra = (driver.extra_data as Record<string, any>) || {};
      const reqOdo = Number(body.odometer_km ?? 0);
      const reqFuelPct = Math.max(0, Math.min(100, Number(body.fuel_level_percent ?? 100)));

      if (actionType === 'CHECKOUT') {
        const existingActive = await tx.vehicleCustodyLog.findFirst({
          where: { driver_id: driverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
        });
        if (existingActive) {
          throw new ConflictException(
            'لديك عهدة مركبة نشطة حالياً، يجب تسليمها أولاً قبل استلام مركبة جديدة.',
          );
        }

        const reqVehicleId = String(body.vehicle_id || '').trim();
        const reqPlate = String(body.vehicle_plate || body.plate_number || '').trim();
        if (!reqVehicleId && !reqPlate) {
          throw new BadRequestException('يرجى اختيار مركبة مسجلة من أسطول الشركة أولاً.');
        }

        const vehicle = await tx.vehicle.findFirst({
          where: {
            OR: [
              ...(reqVehicleId ? [{ id: reqVehicleId }] : []),
              ...(reqPlate ? [{ plate_number: reqPlate }] : []),
            ],
          },
        });

        if (!vehicle) {
          throw new BadRequestException(
            'المركبة غير مسجلة في أسطول شركتك! يُسمح فقط باستلام المركبات المضافة في لوحة التحكم.',
          );
        }

        if (!['AVAILABLE', 'READY'].includes(vehicle.status)) {
          throw new ConflictException(
            `المركبة (${vehicle.plate_number}) غير متاحة حالياً للاستلام (الحالة: ${vehicle.status}).`,
          );
        }

        const vType = String(vehicle.vehicle_type || 'CAR').toUpperCase();
        const policy = policyMap.get(vType);

        // 1. STRICT LICENSE CATEGORY & EXPIRY GATE (403 Forbidden)
        const eligibility = this.checkDriverLicenseEligibility(driver, vType);
        if (!eligibility.allowed) {
          throw new ForbiddenException({
            statusCode: 403,
            code: eligibility.code,
            message: eligibility.reason,
          });
        }

        // 1b. STRICT MAINTENANCE OVERDUE AUTO-BLOCK GATE (v2.5)
        const autoBlockKm = policy?.auto_block_overdue_km ?? 500;
        if (
          vehicle.next_service_odometer_km > 0 &&
          vehicle.odometer_km - vehicle.next_service_odometer_km >= autoBlockKm
        ) {
          const overdueBy = vehicle.odometer_km - vehicle.next_service_odometer_km;
          throw new BadRequestException({
            statusCode: 400,
            code: 'VEHICLE_MAINTENANCE_OVERDUE',
            message: `VEHICLE_MAINTENANCE_OVERDUE: يُمنع استلام المركبة (${vehicle.plate_number}) لأنها تجاوزت موعد الصيانة الدورية بـ ${overdueBy} كم (الحد المسموح ${autoBlockKm} كم). يرجى إدخالها الورشة أولاً.`,
          });
        }

        // 2. STRICT TGA SAFETY GATE (Policy-Driven)
        const requiredSafety = policy?.required_safety_items || [];
        const providedSafety: Record<string, boolean> =
          body.safety_checklist && typeof body.safety_checklist === 'object'
            ? body.safety_checklist
            : {};
        const shouldEnforceSafety =
          vType === 'MOTORCYCLE' ||
          body.enforce_safety_gate === true ||
          (body.safety_checklist && typeof body.safety_checklist === 'object');

        if (shouldEnforceSafety && requiredSafety.length > 0) {
          const missingItems = requiredSafety.filter((item) => providedSafety[item] !== true);
          if (missingItems.length > 0) {
            throw new BadRequestException({
              statusCode: 400,
              code: 'TGA_SAFETY_ITEMS_MISSING',
              message: `TGA_SAFETY_ITEMS_MISSING: يجب استكمال جميع بنود السلامة الإلزامية قبل الاستلام (${missingItems.join('، ')})`,
              missing_items: missingItems,
            });
          }
        }

        // 3. ODOMETER MONOTONICITY GUARD
        if (reqOdo > 0 && vehicle.odometer_km > 0 && reqOdo < vehicle.odometer_km) {
          throw new BadRequestException(
            `قراءة العداد المدخلة (${reqOdo} كم) أقل من آخر قراءة مسجلة للمركبة (${vehicle.odometer_km} كم)!`,
          );
        }

        // 4. ATOMIC FLEET EQUIPMENT (THERMAL BOX / POS) ASSIGNMENT & HYGIENE GATE
        const reqEquipmentId = String(body.equipment_id || '').trim();
        let assignedEquipment: any = null;
        if (reqEquipmentId) {
          const eq = await tx.fleetEquipment.findUnique({ where: { id: reqEquipmentId } });
          if (!eq) {
            throw new NotFoundException('الصندوق الحراري / المعدة المحددة غير مسجلة في الشركة');
          }
          if (eq.status !== 'AVAILABLE') {
            throw new ConflictException(`المعدة (${eq.serial_number}) غير متاحة حالياً (الحالة: ${eq.status})`);
          }
          if (!eq.hygiene_verified) {
            throw new BadRequestException(
              `EQUIPMENT_HYGIENE_UNVERIFIED: يُمنع تسليم الصندوق الحراري (${eq.serial_number}) قبل توثيق نظافته وتعقيمه!`,
            );
          }
          const updatedEq = await tx.fleetEquipment.updateMany({
            where: { id: eq.id, status: 'AVAILABLE', hygiene_verified: true },
            data: {
              status: 'ASSIGNED',
              assigned_driver_id: driver.id,
              assigned_custody_id: id,
            },
          });
          if (updatedEq.count === 0) {
            throw new ConflictException('تم تخصيص هذه المعدة لسائق آخر في نفس اللحظة');
          }
          assignedEquipment = eq;
        }

        const finalOdo = reqOdo > 0 ? reqOdo : vehicle.odometer_km;
        const vehicleExtra = (vehicle.extra_data as Record<string, any>) || {};

        const log = await tx.vehicleCustodyLog.create({
          data: {
            id,
            tenant_id: authUser.tenantId,
            driver_id: driver.id,
            vehicle_id: vehicle.id,
            vehicle_type: vType,
            equipment_id: assignedEquipment?.id || null,
            action_type: 'CHECKOUT',
            status: 'ACTIVE',
            extra_data: {
              ...cleanBody,
              driver_id: driver.id,
              driver_name: driver.full_name,
              vehicle_id: vehicle.id,
              vehicle_type: vType,
              power_source: vehicle.power_source,
              vehicle_plate: vehicle.plate_number,
              vehicle_model: vehicle.model,
              equipment_id: assignedEquipment?.id || null,
              equipment_serial: assignedEquipment?.serial_number || null,
              safety_checklist: providedSafety,
              odometer_km: finalOdo,
              fuel_level_percent: reqFuelPct,
              ...(signatureImageKey ? { signature_image_key: signatureImageKey } : {}),
              signed_timestamp: body.signed_timestamp || new Date().toISOString(),
            },
          },
        });

        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: {
            status: 'IN_USE',
            assigned_driver_id: driver.id,
            odometer_km: finalOdo,
            extra_data: {
              ...vehicleExtra,
              assigned_driver_id: driver.id,
              assigned_driver_name: driver.full_name,
              fuel_level_pct: reqFuelPct,
              last_custody_id: id,
            },
          },
        });

        await tx.driver.update({
          where: { id: driver.id },
          data: {
            assigned_vehicle_id: vehicle.id,
            assigned_vehicle_plate: vehicle.plate_number,
            extra_data: {
              ...driverExtra,
              active_custody: true,
              assigned_vehicle_type: vType,
              assigned_power_source: vehicle.power_source,
              assigned_vehicle_model: vehicle.model,
              assigned_equipment_id: assignedEquipment?.id || null,
              active_custody_id: id,
            },
          },
        });

        const ledgerEntry = await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'CUSTODY_CHECKOUT',
          accountDebit: `فحص العهدة الميداني (${vType})`,
          accountCredit: `استلام ${vType === 'MOTORCYCLE' ? 'دراجة نارية' : 'مركبة'}: ${vehicle.model} (${vehicle.plate_number})${assignedEquipment ? ` + صندوق ${assignedEquipment.serial_number}` : ''} بواسطة ${driver.full_name}`,
          amountSar: 0,
          entityRef: id,
          performer: authUser.fullName,
        });

        redisSessionPayload = {
          custodyId: id,
          tenantId: authUser.tenantId,
          driverId: driver.id,
          driverName: driver.full_name,
          vehicleId: vehicle.id,
          vehicleType: vType,
          powerSource: vehicle.power_source,
          plateNumber: vehicle.plate_number,
          overspeedLimitKmh: policy?.overspeed_limit_kmh ?? (vType === 'MOTORCYCLE' ? 80 : 120),
          equipmentId: assignedEquipment?.id || null,
          startedAt: new Date().toISOString(),
        };

        return {
          success: true,
          reference_no: id,
          ledger_hash: ledgerEntry.sha256_hash,
          message: `تم استلام ${vType === 'MOTORCYCLE' ? 'الدراجة النارية' : 'المركبة'} (${vehicle.plate_number}) وتوثيقها بعهدتك في قاعدة البيانات بنجاح!`,
          custody: { ...((log.extra_data as any) || {}), ...log },
        };
      }

      // ================= CHECKIN + ODOMETER ANTI-TAMPERING GUARD =================
      const activeCheckout = await tx.vehicleCustodyLog.findFirst({
        where: { driver_id: driverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
        orderBy: { created_at: 'desc' },
      });
      if (!activeCheckout) {
        throw new BadRequestException('لا توجد عهدة مركبة نشطة مسجلة عليك لتسليمها.');
      }

      const checkoutExtra = (activeCheckout.extra_data as Record<string, any>) || {};
      const checkoutOdo = Number(checkoutExtra.odometer_km ?? 0);
      const checkoutFuel = Number(checkoutExtra.fuel_level_percent ?? 100);
      const checkinOdo = reqOdo > 0 ? reqOdo : checkoutOdo;

      if (checkoutOdo > 0 && checkinOdo < checkoutOdo) {
        throw new BadRequestException(
          `قراءة عداد التسليم (${checkinOdo} كم) لا يمكن أن تكون أقل من قراءة عداد الاستلام (${checkoutOdo} كم).`,
        );
      }

      const distanceTraveledKm = Math.max(0, checkinOdo - checkoutOdo);
      const fuelConsumedPct = Math.max(0, checkoutFuel - reqFuelPct);
      const vehicle = activeCheckout.vehicle_id
        ? await tx.vehicle.findUnique({ where: { id: activeCheckout.vehicle_id } })
        : null;
      const vType = vehicle?.vehicle_type || activeCheckout.vehicle_type || 'CAR';

      // Compute Haversine GPS distance across breadcrumbs during this custody session
      const breadcrumbs = await tx.tripBreadcrumb.findMany({
        where: {
          driver_id: driverId,
          recorded_at: { gte: activeCheckout.created_at },
        },
        orderBy: { recorded_at: 'asc' },
      });

      let gpsCalculatedKm = 0;
      if (body.gps_calculated_km !== undefined && Number.isFinite(Number(body.gps_calculated_km))) {
        gpsCalculatedKm = Math.max(0, Number(body.gps_calculated_km));
      } else {
        for (let i = 1; i < breadcrumbs.length; i++) {
          const prev = breadcrumbs[i - 1];
          const curr = breadcrumbs[i];
          const dtSec = Math.max(1, (curr.recorded_at.getTime() - prev.recorded_at.getTime()) / 1000);
          const segKm = haversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
          // Reject impossible GPS teleportation spikes (> 2 km/s)
          if (segKm / dtSec <= 2.0) {
            gpsCalculatedKm += segKm;
          }
        }
      }
      gpsCalculatedKm = Number(gpsCalculatedKm.toFixed(2));

      // Odometer Anti-Tampering Guard: >30% relative difference AND >15 km absolute discrepancy
      const absDiffKm = Number(Math.abs(distanceTraveledKm - gpsCalculatedKm).toFixed(2));
      const relDiff = gpsCalculatedKm > 0 ? absDiffKm / gpsCalculatedKm : distanceTraveledKm > 15 ? 1 : 0;
      const isTamperSuspected = absDiffKm > 15 && relDiff > 0.30;
      const checkinStatus = isTamperSuspected ? 'ODOMETER_DISCREPANCY' : 'COMPLETED';

      await tx.vehicleCustodyLog.updateMany({
        where: { driver_id: driverId, status: 'ACTIVE' },
        data: { status: 'COMPLETED' },
      });

      // Release linked FleetEquipment if any
      const linkedEquipId = activeCheckout.equipment_id || checkoutExtra.equipment_id;
      if (linkedEquipId) {
        await tx.fleetEquipment.updateMany({
          where: { id: linkedEquipId },
          data: {
            status: 'AVAILABLE',
            assigned_driver_id: null,
            assigned_custody_id: null,
          },
        });
      }

      const summary = {
        checkout_odometer_km: checkoutOdo,
        checkin_odometer_km: checkinOdo,
        distance_traveled_km: distanceTraveledKm,
        gps_calculated_km: gpsCalculatedKm,
        odometer_discrepancy_km: absDiffKm,
        tamper_suspected: isTamperSuspected,
        checkout_fuel_pct: checkoutFuel,
        checkin_fuel_pct: reqFuelPct,
        fuel_consumed_pct: fuelConsumedPct,
        vehicle_type: vType,
        vehicle_plate: vehicle?.plate_number || checkoutExtra.vehicle_plate || '',
        vehicle_model: vehicle?.model || checkoutExtra.vehicle_model || '',
      };

      const log = await tx.vehicleCustodyLog.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          driver_id: driver.id,
          vehicle_id: activeCheckout.vehicle_id,
          vehicle_type: vType,
          equipment_id: linkedEquipId || null,
          odometer_discrepancy: absDiffKm,
          gps_calculated_km: gpsCalculatedKm,
          action_type: 'CHECKIN',
          status: checkinStatus,
          extra_data: {
            ...cleanBody,
            driver_id: driver.id,
            driver_name: driver.full_name,
            vehicle_id: activeCheckout.vehicle_id,
            vehicle_type: vType,
            vehicle_plate: summary.vehicle_plate,
            vehicle_model: summary.vehicle_model,
            equipment_id: linkedEquipId || null,
            odometer_km: checkinOdo,
            fuel_level_percent: reqFuelPct,
            tamper_suspected: isTamperSuspected,
            flag: isTamperSuspected ? 'ODOMETER_DISCREPANCY' : null,
            summary,
            ...(signatureImageKey ? { signature_image_key: signatureImageKey } : {}),
            signed_timestamp: body.signed_timestamp || new Date().toISOString(),
          },
        },
      });

      if (vehicle) {
        const vehicleExtra = (vehicle.extra_data as Record<string, any>) || {};
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: {
            status: 'AVAILABLE',
            assigned_driver_id: null,
            odometer_km: checkinOdo,
            extra_data: {
              ...vehicleExtra,
              assigned_driver_id: null,
              assigned_driver_name: null,
              fuel_level_pct: reqFuelPct,
              last_custody_id: id,
            },
          },
        });
      }

      await tx.driver.update({
        where: { id: driver.id },
        data: {
          assigned_vehicle_id: null,
          assigned_vehicle_plate: 'غير معينة',
          extra_data: {
            ...driverExtra,
            active_custody: false,
            assigned_vehicle_type: null,
            assigned_power_source: null,
            assigned_vehicle_model: null,
            assigned_equipment_id: null,
            active_custody_id: null,
          },
        },
      });

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: isTamperSuspected ? 'ODOMETER_DISCREPANCY' : 'CUSTODY_CHECKIN',
        accountDebit: 'فحص العهدة الميداني (Anti-Tampering)',
        accountCredit: isTamperSuspected
          ? `اشتباه تلاعب عداد لـ ${summary.vehicle_plate}: عداد ${distanceTraveledKm} كم مقابل GPS ${gpsCalculatedKm} كم (فارق ${absDiffKm} كم)`
          : `تسليم وإخلاء طرف ${vType}: ${summary.vehicle_model} (${summary.vehicle_plate}) — مسافة ${distanceTraveledKm} كم`,
        amountSar: 0,
        entityRef: id,
        performer: authUser.fullName,
      });

      if (isTamperSuspected) {
        discrepancyAlert = {
          alert_type: 'ODOMETER_DISCREPANCY',
          severity: 'CRITICAL',
          driver_id: driver.id,
          driver_name: driver.full_name,
          vehicle_plate: summary.vehicle_plate,
          odometer_delta_km: distanceTraveledKm,
          gps_calculated_km: gpsCalculatedKm,
          discrepancy_km: absDiffKm,
        };
      }

      return {
        success: true,
        reference_no: id,
        status: checkinStatus,
        flag: isTamperSuspected ? 'ODOMETER_DISCREPANCY' : null,
        message: isTamperSuspected
          ? `تم استلام المركبة (${summary.vehicle_plate}) مع تسجيل تنبيه اشتباه فارق عداد (${absDiffKm} كم عن مسافة GPS) للرقابة الميدانية.`
          : `تم تسليم المركبة (${summary.vehicle_plate}) وإخلاء طرفك وتحديث حالتها بالأسطول كمتاحة بنجاح!`,
        custody: { ...((log.extra_data as any) || {}), ...log },
        summary,
      };
    });

    // Update Redis real-time active session state
    if (actionType === 'CHECKOUT' && redisSessionPayload) {
      await this.redis.set(
        `session:active:${driverId}`,
        JSON.stringify(redisSessionPayload),
        86400, // 24h shift session TTL
      );
    } else if (actionType === 'CHECKIN') {
      await this.redis.del(`session:active:${driverId}`);
      await this.redis.del(`overspeed:streak:${driverId}`);
    }

    if (discrepancyAlert) {
      this.realtime.emit(authUser.tenantId, 'alert.created', discrepancyAlert);
    }

    this.realtime.emit(authUser.tenantId, 'custody.updated', {
      action_type: actionType,
      reference_no: id,
      driver_id: driverId,
    });
    return result;
  }
}
