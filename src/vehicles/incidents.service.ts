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
import { RedisService } from '../common/services/redis.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { NotificationsService } from '../common/services/notifications.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { FleetPolicyService } from './fleet-policy.service';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly realtime: RealtimeEventsService,
    private readonly notifications: NotificationsService,
    private readonly policyService: FleetPolicyService,
  ) {}

  async findAll(
    tenantId: string,
    driverId?: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 30, 100);
    const { total, rows, plansByIncident } = await this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (driverId) where.driver_id = driverId;
      else if (pg.driverId) where.driver_id = pg.driverId;
      if (pg.status) where.status = pg.status;
      if (query.incident_type && query.incident_type !== 'ALL') {
        where.incident_type = String(query.incident_type).toUpperCase();
      }
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { driver_id: { contains: pg.search, mode: 'insensitive' } },
          { vehicle_id: { contains: pg.search, mode: 'insensitive' } },
          { najm_report_number: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [cnt, data, plans] = await Promise.all([
        tx.fleetIncident.count({ where }),
        tx.fleetIncident.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
        tx.driverDeductionPlan.findMany({
          where: driverId ? { driver_id: driverId } : undefined,
        }),
      ]);
      const pMap = new Map(plans.map((p) => [p.incident_id, p]));
      return { total: cnt, rows: data, plansByIncident: pMap };
    });

    const hydrated = await Promise.all(
      rows.map(async (inc) => {
        const photoUrls = await Promise.all(
          (inc.photo_keys || []).map((k) =>
            this.storage.getTenantSignedUrl(tenantId, k).catch(() => null),
          ),
        );
        const plan = plansByIncident.get(inc.id);
        return {
          ...inc,
          estimated_cost_sar: Number(inc.estimated_cost_sar || 0),
          final_repair_cost_sar: Number(inc.final_repair_cost_sar || 0),
          insurance_covered_sar: Number(inc.insurance_covered_sar || 0),
          insurance_deductible: inc.insurance_deductible !== null ? Number(inc.insurance_deductible) : null,
          driver_liability_sar: Number(inc.driver_liability_sar || 0),
          company_liability_sar: Number(inc.company_liability_sar || 0),
          photo_urls: photoUrls.filter(Boolean),
          deduction_plan: plan
            ? {
                ...plan,
                total_amount_sar: Number(plan.total_amount_sar),
                remaining_amount_sar: Number(plan.remaining_amount_sar),
                monthly_installment_sar: Number(plan.monthly_installment_sar),
              }
            : null,
        };
      }),
    );

    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return { tenant_id: tenantId, count: total, items: hydrated, incidents: hydrated, meta };
  }

  async getDriverDeductionPlans(
    tenantId: string,
    driverId: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 20, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const [plans, incidents] = await Promise.all([
        tx.driverDeductionPlan.findMany({
          where: { driver_id: driverId },
          orderBy: { created_at: 'desc' },
        }),
        tx.fleetIncident.findMany({
          where: { driver_id: driverId },
          orderBy: { created_at: 'desc' },
        }),
      ]);
      const incMap = new Map(incidents.map((i) => [i.id, i]));
      const items = plans.map((p) => {
        const inc = incMap.get(p.incident_id);
        return {
          ...p,
          total_amount_sar: Number(p.total_amount_sar),
          remaining_amount_sar: Number(p.remaining_amount_sar),
          monthly_installment_sar: Number(p.monthly_installment_sar),
          incident: inc
            ? {
                id: inc.id,
                incident_type: inc.incident_type,
                vehicle_id: inc.vehicle_id,
                najm_report_number: inc.najm_report_number,
                description: inc.description,
                driver_fault_pct: inc.driver_fault_pct,
                final_repair_cost_sar: Number(inc.final_repair_cost_sar),
                status: inc.status,
                dispute_reason: inc.dispute_reason,
              }
            : null,
        };
      });
      const total = items.length;
      const paged = items.slice(pg.skip, pg.skip + pg.limit);
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        tenant_id: tenantId,
        driver_id: driverId,
        count: total,
        total_remaining_sar: Number(
          items
            .filter((x) => x.status === 'ACTIVE')
            .reduce((s, x) => s + x.remaining_amount_sar, 0)
            .toFixed(2),
        ),
        items: paged,
        deduction_plans: paged,
        meta,
      };
    });
  }

  async reportIncident(authUser: AuthenticatedUser, body: Record<string, any>) {
    const driverId =
      authUser.role === 'DRIVER'
        ? authUser.sub
        : String(body.driver_id || '').trim();
    const incidentType = String(body.incident_type || 'EMERGENCY_BREAKDOWN').toUpperCase();
    const description = String(body.description || '').trim();
    if (!driverId || !description) {
      throw new BadRequestException('معرف السائق ووصف البلاغ مطلوبان');
    }

    const id = `INC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    // Upload up to 4 base64 evidence photos to private MinIO S3
    const rawPhotos: string[] = Array.isArray(body.photos_base64)
      ? body.photos_base64.slice(0, 4)
      : [];
    const uploadedKeys: string[] = [];
    for (let i = 0; i < rawPhotos.length; i++) {
      const p = rawPhotos[i];
      if (typeof p === 'string' && p.trim().length > 64) {
        const key = await this.storage.uploadBase64Image({
          tenantId: authUser.tenantId,
          folder: 'incident-photos',
          entityId: id,
          kind: `photo_${i + 1}`,
          base64Input: p,
        });
        uploadedKeys.push(key);
      }
    }

    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const driver = await tx.driver.findUnique({ where: { id: driverId } });
      if (!driver) throw new NotFoundException('السائق غير مسجل في الشركة');

      const activeCustody = await tx.vehicleCustodyLog.findFirst({
        where: { driver_id: driverId, status: 'ACTIVE', action_type: 'CHECKOUT' },
        orderBy: { created_at: 'desc' },
      });

      const resolvedVehicleId = String(
        body.vehicle_id || activeCustody?.vehicle_id || driver.assigned_vehicle_id || '',
      ).trim();
      if (!resolvedVehicleId) {
        throw new BadRequestException('لا توجد مركبة محددة أو في عهدة السائق للإبلاغ عنها');
      }

      const vehicle = await tx.vehicle.findUnique({ where: { id: resolvedVehicleId } });
      if (!vehicle) throw new NotFoundException('المركبة غير مسجلة في أسطول الشركة');

      const severity = String(
        body.severity || (incidentType === 'ACCIDENT' ? 'HIGH' : 'CRITICAL'),
      ).toUpperCase();

      const incident = await tx.fleetIncident.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          vehicle_id: vehicle.id,
          vehicle_type: vehicle.vehicle_type,
          driver_id: driver.id,
          custody_id: activeCustody?.id || null,
          incident_type: incidentType,
          severity,
          status: 'REPORTED',
          location_lat: body.latitude !== undefined ? Number(body.latitude) : null,
          location_lng: body.longitude !== undefined ? Number(body.longitude) : null,
          location_address: body.location_address ? String(body.location_address) : null,
          najm_report_number: body.najm_report_number ? String(body.najm_report_number).trim() : null,
          description,
          photo_keys: uploadedKeys,
          estimated_cost_sar: Number(body.estimated_cost_sar || 0),
          driver_fault_pct: incidentType === 'ACCIDENT' ? Number(body.driver_fault_pct ?? 100) : 0,
          extra_data: {
            driver_name: driver.full_name,
            plate_number: vehicle.plate_number,
            vehicle_model: vehicle.model,
            breakdown_type: body.breakdown_type || null,
          },
        },
      });

      // Immediately ground vehicle so no other driver can check it out
      const groundedStatus = incidentType === 'ACCIDENT' ? 'ACCIDENT_HOLD' : 'BREAKDOWN';
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { status: groundedStatus },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: incidentType === 'ACCIDENT' ? 'ACCIDENT_REPORTED' : 'BREAKDOWN_SOS_REPORTED',
        accountDebit: 'الطوارئ والحوادث الميدانية',
        accountCredit:
          incidentType === 'ACCIDENT'
            ? `بلاغ حادث مروري #${id} للمركبة ${vehicle.plate_number} (${driver.full_name})${incident.najm_report_number ? ` — نجم #${incident.najm_report_number}` : ''}`
            : `بلاغ عطل طارئ SOS #${id} للمركبة ${vehicle.plate_number} (${driver.full_name}): ${description}`,
        amountSar: Number(incident.estimated_cost_sar || 0),
        entityRef: id,
        performer: authUser.fullName,
      });

      return {
        success: true,
        incident,
        plate_number: vehicle.plate_number,
        driver_name: driver.full_name,
        ledger_hash: ledger.sha256_hash,
      };
    });

    // Real-time CRITICAL SSE alert to Operations Control Room
    this.realtime.emit(authUser.tenantId, 'alert.created', {
      alert_type: incidentType === 'ACCIDENT' ? 'ACCIDENT_REPORTED' : 'BREAKDOWN_SOS',
      severity: 'CRITICAL',
      incident_id: id,
      driver_id: driverId,
      driver_name: res.driver_name,
      plate_number: res.plate_number,
      lat: res.incident.location_lat,
      lng: res.incident.location_lng,
      message:
        incidentType === 'ACCIDENT'
          ? `بلاغ حادث مروري عاجل: ${res.plate_number} — ${res.driver_name}`
          : `بلاغ عطل طارئ SOS على الطريق: ${res.plate_number} — ${res.driver_name}`,
    });

    return {
      success: true,
      incident: {
        ...res.incident,
        estimated_cost_sar: Number(res.incident.estimated_cost_sar),
        final_repair_cost_sar: Number(res.incident.final_repair_cost_sar),
        driver_liability_sar: Number(res.incident.driver_liability_sar),
      },
      ledger_hash: res.ledger_hash,
    };
  }

  /**
   * Refinement #3: Quick Field Vehicle Swap with FULL License Eligibility + Overdue Maintenance Guard
   * + Atomic Custody Checkin/Checkout + Automatic Maintenance WorkOrder + Redis Session Update + SHA-256
   */
  async quickSwapVehicle(
    authUser: AuthenticatedUser,
    incidentId: string,
    body: Record<string, any>,
  ) {
    const cleanIncId = decodeURIComponent(incidentId).replace(/^#/, '');
    const replacementVehicleId = String(body.replacement_vehicle_id || '').trim();
    if (!replacementVehicleId) {
      throw new BadRequestException('يرجى تحديد المركبة البديلة (replacement_vehicle_id)');
    }

    const policies = await this.policyService.getPoliciesForTenant(authUser.tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    let newRedisSession: Record<string, any> | null = null;

    const result = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const incident = await tx.fleetIncident.findUnique({ where: { id: cleanIncId } });
      if (!incident) throw new NotFoundException('ملف العطل أو الحادث غير موجود');

      const [driver, brokenVehicle, replacement] = await Promise.all([
        tx.driver.findUnique({ where: { id: incident.driver_id } }),
        tx.vehicle.findUnique({ where: { id: incident.vehicle_id } }),
        tx.vehicle.findUnique({ where: { id: replacementVehicleId } }),
      ]);

      if (!driver) throw new NotFoundException('السائق غير موجود');
      if (!brokenVehicle) throw new NotFoundException('المركبة المعطلة غير موجودة');
      if (!replacement) throw new NotFoundException('المركبة البديلة غير موجودة');

      if (!['AVAILABLE', 'READY'].includes(replacement.status)) {
        throw new ConflictException(`المركبة البديلة (${replacement.plate_number}) غير متاحة حالياً`);
      }

      const repType = String(replacement.vehicle_type || 'CAR').toUpperCase();
      const repPolicy = policyMap.get(repType);

      // 1. License Category & Expiry Check for Replacement Vehicle
      const allowedTypes =
        Array.isArray(driver.allowed_vehicle_types) && driver.allowed_vehicle_types.length > 0
          ? driver.allowed_vehicle_types.map((t) => t.toUpperCase())
          : ['CAR'];
      if (!allowedTypes.includes(repType)) {
        throw new ForbiddenException(
          `رخصة السائق (${driver.full_name}) لا تخوّله قيادة المركبة البديلة من فئة ${repType}`,
        );
      }
      const expiries = (driver.license_expiries as Record<string, any>) || {};
      const expStr = expiries[repType] || (repType === 'CAR' ? driver.license_expiry_date : undefined);
      if (expStr && !Number.isNaN(new Date(expStr).getTime()) && new Date(expStr).getTime() < Date.now()) {
        throw new ForbiddenException(`رخصة قيادة فئة ${repType} منتهية الصلاحية للسائق`);
      }

      // 2. Overdue Maintenance Auto-Block Check on Replacement Vehicle
      const autoBlockKm = repPolicy?.auto_block_overdue_km ?? 500;
      if (
        replacement.next_service_odometer_km > 0 &&
        replacement.odometer_km - replacement.next_service_odometer_km >= autoBlockKm
      ) {
        throw new BadRequestException({
          statusCode: 400,
          code: 'VEHICLE_MAINTENANCE_OVERDUE',
          message: `المركبة البديلة (${replacement.plate_number}) متجاوزة لموعد الصيانة الدورية ويُمنع تخصيصها`,
        });
      }

      // 3. Atomic Checkin of Broken Vehicle + Checkout of Replacement Vehicle
      await tx.vehicleCustodyLog.updateMany({
        where: { driver_id: driver.id, status: 'ACTIVE' },
        data: { status: 'COMPLETED' },
      });

      const checkinId = `CST-SWPIN-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const checkoutId = `CST-SWPOUT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const workOrderId = `WO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

      await tx.vehicleCustodyLog.create({
        data: {
          id: checkinId,
          tenant_id: authUser.tenantId,
          driver_id: driver.id,
          vehicle_id: brokenVehicle.id,
          vehicle_type: brokenVehicle.vehicle_type,
          action_type: 'CHECKIN',
          status: 'COMPLETED',
          extra_data: {
            driver_name: driver.full_name,
            vehicle_plate: brokenVehicle.plate_number,
            vehicle_model: brokenVehicle.model,
            odometer_km: brokenVehicle.odometer_km,
            reason: `إخلاء طارئ بسبب ${incident.incident_type} #${incident.id}`,
          },
        },
      });

      await tx.vehicleCustodyLog.create({
        data: {
          id: checkoutId,
          tenant_id: authUser.tenantId,
          driver_id: driver.id,
          vehicle_id: replacement.id,
          vehicle_type: repType,
          action_type: 'CHECKOUT',
          status: 'ACTIVE',
          extra_data: {
            driver_name: driver.full_name,
            vehicle_plate: replacement.plate_number,
            vehicle_model: replacement.model,
            vehicle_type: repType,
            power_source: replacement.power_source,
            odometer_km: replacement.odometer_km,
            fuel_level_percent: 100,
            swap_from_incident: incident.id,
          },
        },
      });

      // Open automatic Workshop Work Order for broken vehicle
      const woCategory = incident.incident_type === 'ACCIDENT' ? 'ACCIDENT_REPAIR' : 'EMERGENCY_BREAKDOWN';
      await tx.maintenanceWorkOrder.create({
        data: {
          id: workOrderId,
          tenant_id: authUser.tenantId,
          vehicle_id: brokenVehicle.id,
          vehicle_type: brokenVehicle.vehicle_type,
          category: woCategory,
          status: 'IN_WORKSHOP',
          reported_by_driver_id: driver.id,
          incident_id: incident.id,
          workshop_name: String(body.workshop_name || 'ورشة الطوارئ المعتمدة'),
          odometer_at_service: brokenVehicle.odometer_km,
          cost_bearer: incident.incident_type === 'ACCIDENT' ? 'DRIVER' : 'COMPANY',
          notes: `أمر عمل تلقائي ناتج عن بلاغ #${incident.id}: ${incident.description}`,
          started_at: new Date(),
        },
      });

      await tx.vehicle.update({
        where: { id: brokenVehicle.id },
        data: {
          status: incident.incident_type === 'ACCIDENT' ? 'ACCIDENT_HOLD' : 'MAINTENANCE',
          assigned_driver_id: null,
        },
      });

      await tx.vehicle.update({
        where: { id: replacement.id },
        data: {
          status: 'IN_USE',
          assigned_driver_id: driver.id,
        },
      });

      const driverExtra = (driver.extra_data as Record<string, any>) || {};
      await tx.driver.update({
        where: { id: driver.id },
        data: {
          assigned_vehicle_id: replacement.id,
          assigned_vehicle_plate: replacement.plate_number,
          extra_data: {
            ...driverExtra,
            active_custody: true,
            assigned_vehicle_type: repType,
            assigned_power_source: replacement.power_source,
            assigned_vehicle_model: replacement.model,
            active_custody_id: checkoutId,
          },
        },
      });

      const updatedIncident = await tx.fleetIncident.update({
        where: { id: incident.id },
        data: {
          status: 'REPAIR_IN_PROGRESS',
          replacement_vehicle_id: replacement.id,
          work_order_id: workOrderId,
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'INCIDENT_QUICK_SWAP',
        accountDebit: 'الاستبدال الميداني السريع',
        accountCredit: `تبديل فوري للسائق ${driver.full_name}: من ${brokenVehicle.plate_number} (ورشة #${workOrderId}) إلى البديلة ${replacement.plate_number} (عهدة #${checkoutId})`,
        amountSar: 0,
        entityRef: incident.id,
        performer: authUser.fullName,
      });

      newRedisSession = {
        custodyId: checkoutId,
        tenantId: authUser.tenantId,
        driverId: driver.id,
        driverName: driver.full_name,
        vehicleId: replacement.id,
        vehicleType: repType,
        powerSource: replacement.power_source,
        plateNumber: replacement.plate_number,
        overspeedLimitKmh: repPolicy?.overspeed_limit_kmh ?? (repType === 'MOTORCYCLE' ? 80 : 120),
        startedAt: new Date().toISOString(),
      };

      return {
        success: true,
        incident: updatedIncident,
        work_order_id: workOrderId,
        new_custody_id: checkoutId,
        replacement_plate: replacement.plate_number,
        ledger_hash: ledger.sha256_hash,
      };
    });

    if (newRedisSession) {
      await this.redis.set(
        `session:active:${result.incident.driver_id}`,
        JSON.stringify(newRedisSession),
        86400,
      );
    }

    this.realtime.emit(authUser.tenantId, 'custody.updated', {
      event_kind: 'INCIDENT_QUICK_SWAP',
      incident_id: cleanIncId,
      driver_id: result.incident.driver_id,
    });

    return result;
  }

  /**
   * Accident Liability Assessment + Automatic Saudi Labor Law (25% Cap) WPS Deduction Plan!
   * Supports both:
   *  - (final_repair_cost - insurance_covered) * (driver_fault_pct / 100)
   *  - Insurance Deductible mode (use_insurance_deductible = true)
   */
  async assessLiability(
    authUser: AuthenticatedUser,
    incidentId: string,
    body: Record<string, any>,
  ) {
    const cleanIncId = decodeURIComponent(incidentId).replace(/^#/, '');
    const finalRepairCost = Math.max(0, Number(body.final_repair_cost_sar ?? 0));
    const insuranceCovered = Math.max(0, Number(body.insurance_covered_sar ?? 0));
    const driverFaultPct = Math.max(0, Math.min(100, Number(body.driver_fault_pct ?? 100)));
    const useDeductible = body.use_insurance_deductible === true && Number(body.insurance_deductible || 0) > 0;
    const deductibleSar = useDeductible ? Number(body.insurance_deductible) : null;

    if (finalRepairCost <= 0 && !deductibleSar) {
      throw new BadRequestException('يرجى إدخال تكلفة الإصلاح النهائية أو مبلغ التحمّل التأميني');
    }

    const policies = await this.policyService.getPoliciesForTenant(authUser.tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const incident = await tx.fleetIncident.findUnique({ where: { id: cleanIncId } });
      if (!incident) throw new NotFoundException('ملف الحادث غير موجود');

      const driver = await tx.driver.findUnique({ where: { id: incident.driver_id } });
      if (!driver) throw new NotFoundException('السائق المرتبط بالحادث غير موجود');

      const pol = policyMap.get(incident.vehicle_type);
      const maxPct = pol?.max_accident_deduction_pct ?? 25;

      const netRepair = Math.max(0, finalRepairCost - insuranceCovered);
      let driverLiabilitySar: number;
      if (useDeductible && deductibleSar !== null) {
        driverLiabilitySar = Number(
          Math.min(finalRepairCost || deductibleSar, deductibleSar * (driverFaultPct / 100)).toFixed(2),
        );
      } else {
        driverLiabilitySar = Number((netRepair * (driverFaultPct / 100)).toFixed(2));
      }
      const companyLiabilitySar = Number(Math.max(0, netRepair - driverLiabilitySar).toFixed(2));

      let deductionPlan: any = null;
      if (driverLiabilitySar > 0) {
        const baseSalary = Number(driver.base_salary || 3000);
        const legalMonthlyCap = Number(Math.max(300, baseSalary * (maxPct / 100)).toFixed(2));

        let monthlyInstallment: number;
        let installmentsTotal: number;

        if (driverLiabilitySar <= 300 && !body.installments_count) {
          // Immediate full deduction for small amounts (<= 300 SAR)
          monthlyInstallment = driverLiabilitySar;
          installmentsTotal = 1;
        } else if (body.installments_count && Number(body.installments_count) >= 1) {
          installmentsTotal = Math.floor(Number(body.installments_count));
          monthlyInstallment = Number((driverLiabilitySar / installmentsTotal).toFixed(2));
        } else if (body.monthly_installment_sar && Number(body.monthly_installment_sar) > 0) {
          monthlyInstallment = Number(body.monthly_installment_sar);
          installmentsTotal = Math.max(1, Math.ceil(driverLiabilitySar / monthlyInstallment));
        } else {
          // Automatic legal 25% cap installment plan
          monthlyInstallment = Math.min(driverLiabilitySar, legalMonthlyCap);
          installmentsTotal = Math.max(1, Math.ceil(driverLiabilitySar / monthlyInstallment));
        }

        const existingPlan = await tx.driverDeductionPlan.findFirst({
          where: { incident_id: incident.id },
        });
        const planId = existingPlan?.id || `DED-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

        deductionPlan = await tx.driverDeductionPlan.upsert({
          where: { id: planId },
          update: {
            total_amount_sar: driverLiabilitySar,
            remaining_amount_sar: driverLiabilitySar,
            monthly_installment_sar: monthlyInstallment,
            installments_total: installmentsTotal,
            status: 'ACTIVE',
          },
          create: {
            id: planId,
            tenant_id: authUser.tenantId,
            driver_id: driver.id,
            incident_id: incident.id,
            total_amount_sar: driverLiabilitySar,
            remaining_amount_sar: driverLiabilitySar,
            monthly_installment_sar: monthlyInstallment,
            installments_total: installmentsTotal,
            installments_paid: 0,
            status: 'ACTIVE',
            deduction_history: [],
          },
        });
      }

      const updatedIncident = await tx.fleetIncident.update({
        where: { id: incident.id },
        data: {
          status: 'LIABILITY_ASSIGNED',
          final_repair_cost_sar: finalRepairCost,
          insurance_covered_sar: insuranceCovered,
          insurance_deductible: deductibleSar,
          driver_fault_pct: driverFaultPct,
          driver_liability_sar: driverLiabilitySar,
          company_liability_sar: companyLiabilitySar,
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'ACCIDENT_LIABILITY_ASSIGNED',
        accountDebit: 'ذمم إصلاح الحوادث (WPS)',
        accountCredit: `اعتماد إصلاح حادث #${incident.id} (${finalRepairCost} ر.س • نسبة خطأ ${driverFaultPct}%): نصيب السائق ${driverLiabilitySar} ر.س (${deductionPlan ? `${deductionPlan.installments_total} أقساط × ${Number(deductionPlan.monthly_installment_sar)} ر.س` : 'معفى'})`,
        amountSar: driverLiabilitySar,
        entityRef: incident.id,
        performer: authUser.fullName,
      });

      return {
        success: true,
        driverFcm: driver.fcm_token,
        driverId: driver.id,
        incident: {
          ...updatedIncident,
          final_repair_cost_sar: Number(updatedIncident.final_repair_cost_sar),
          insurance_covered_sar: Number(updatedIncident.insurance_covered_sar),
          driver_liability_sar: Number(updatedIncident.driver_liability_sar),
          company_liability_sar: Number(updatedIncident.company_liability_sar),
        },
        deduction_plan: deductionPlan
          ? {
              ...deductionPlan,
              total_amount_sar: Number(deductionPlan.total_amount_sar),
              remaining_amount_sar: Number(deductionPlan.remaining_amount_sar),
              monthly_installment_sar: Number(deductionPlan.monthly_installment_sar),
            }
          : null,
        ledger_hash: ledger.sha256_hash,
      };
    });

    if (res.driverFcm && res.incident.driver_liability_sar > 0) {
      await this.notifications.sendToDriver({
        token: res.driverFcm,
        driverId: res.driverId,
        tenantId: authUser.tenantId,
        title: 'تحديث تسوية إصلاح حادث مروري',
        body: `تم اعتماد تكلفة إصلاح الحادث #${cleanIncId} بمبلغ ${res.incident.driver_liability_sar} ر.س (قسط شهري ${res.deduction_plan?.monthly_installment_sar} ر.س عبر WPS).`,
        data: { type: 'ACCIDENT_LIABILITY', incident_id: cleanIncId },
      });
    }

    this.realtime.emit(authUser.tenantId, 'violation.updated', {
      event_kind: 'ACCIDENT_LIABILITY_ASSIGNED',
      incident_id: cleanIncId,
      driver_id: res.driverId,
    });

    const { driverFcm, ...clean } = res;
    return clean;
  }

  async disputeIncident(authUser: AuthenticatedUser, incidentId: string, body: Record<string, any>) {
    const cleanIncId = decodeURIComponent(incidentId).replace(/^#/, '');
    const reason = String(body.dispute_reason || body.reason || '').trim();
    if (!reason) throw new BadRequestException('يرجى كتابة سبب الاعتراض / الالتماس');

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const incident = await tx.fleetIncident.findUnique({ where: { id: cleanIncId } });
      if (!incident) throw new NotFoundException('ملف الحادث غير موجود');
      if (authUser.role === 'DRIVER' && incident.driver_id !== authUser.sub) {
        throw new ForbiddenException('غير مصرح لك بالاعتراض على حادث لا يخصك');
      }

      const updated = await tx.fleetIncident.update({
        where: { id: cleanIncId },
        data: {
          status: 'DISPUTED',
          dispute_reason: reason,
        },
      });

      // Freeze linked WPS Deduction Plan while committee reviews dispute!
      await tx.driverDeductionPlan.updateMany({
        where: { incident_id: cleanIncId, status: 'ACTIVE' },
        data: { status: 'PAUSED_DISPUTE' },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'INCIDENT_DISPUTED',
        accountDebit: 'اعتراضات الحوادث (تجميد قسط WPS)',
        accountCredit: `اعتراض السائق على تحميل إصلاح الحادث #${cleanIncId}: ${reason}`,
        amountSar: Number(incident.driver_liability_sar || 0),
        entityRef: cleanIncId,
        performer: authUser.fullName,
      });

      return {
        success: true,
        incident: {
          ...updated,
          driver_liability_sar: Number(updated.driver_liability_sar),
        },
        deduction_frozen: true,
        ledger_hash: ledger.sha256_hash,
      };
    });
  }

  async resolveDispute(authUser: AuthenticatedUser, incidentId: string, body: Record<string, any>) {
    const cleanIncId = decodeURIComponent(incidentId).replace(/^#/, '');
    const decision = String(body.decision || 'RESUME').toUpperCase(); // RESUME | WAIVE | REDUCE

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const incident = await tx.fleetIncident.findUnique({ where: { id: cleanIncId } });
      if (!incident) throw new NotFoundException('ملف الحادث غير موجود');

      const newPlanStatus = decision === 'WAIVE' ? 'WAIVED' : 'ACTIVE';
      const reducedAmount =
        decision === 'REDUCE' && body.new_liability_sar !== undefined
          ? Math.max(0, Number(body.new_liability_sar))
          : null;

      await tx.driverDeductionPlan.updateMany({
        where: { incident_id: cleanIncId },
        data: {
          status: newPlanStatus,
          ...(decision === 'WAIVE' ? { remaining_amount_sar: 0 } : {}),
          ...(reducedAmount !== null
            ? { total_amount_sar: reducedAmount, remaining_amount_sar: reducedAmount }
            : {}),
        },
      });

      const updated = await tx.fleetIncident.update({
        where: { id: cleanIncId },
        data: {
          status: decision === 'WAIVE' ? 'CLOSED' : 'LIABILITY_ASSIGNED',
          ...(decision === 'WAIVE' ? { driver_liability_sar: 0 } : {}),
          ...(reducedAmount !== null ? { driver_liability_sar: reducedAmount } : {}),
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'INCIDENT_DISPUTE_RESOLVED',
        accountDebit: 'لجنة تسوية الحوادث',
        accountCredit: `قرار اللجنة للحادث #${cleanIncId}: ${decision}`,
        amountSar: Number(updated.driver_liability_sar || 0),
        entityRef: cleanIncId,
        performer: authUser.fullName,
      });

      return { success: true, incident: updated, decision, ledger_hash: ledger.sha256_hash };
    });
  }
}
