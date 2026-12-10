import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { FleetPolicyService } from './fleet-policy.service';

function defaultMaintenanceChecklist(vehicleType: string, powerSource: string): string[] {
  const vt = vehicleType.toUpperCase();
  const ps = powerSource.toUpperCase();
  if (vt === 'MOTORCYCLE' && ps === 'ELECTRIC') {
    return [
      'فحص صحة البطارية (SOH %) وتوصيلات الشحن',
      'فحص تيل وفحمات الفرامل الأمامية والخلفية',
      'فحص ضغط وتآكل الإطارات',
      'فحص الإضاءة والإشارات والعداد الرقمي',
      'تأمين قواعد الصندوق الحراري',
    ];
  }
  if (vt === 'MOTORCYCLE') {
    return [
      'تغيير زيت المحرك (كل 2,000 كم)',
      'شدّ وتشحيم جنزير الحركة',
      'فحص تيل وفحمات الفرامل والإطارات',
      'تنظيف فلتر الهواء وفحص البوجي',
      'فحص الإضاءة وتثبيت الصندوق الحراري',
    ];
  }
  return [
    'تغيير زيت المحرك وفلتر الزيت (كل 10,000 كم)',
    'فحص فلاتر الهواء والمكيف',
    'فحص الفرامل والأقراص وتدوير الإطارات',
    'فحص سوائل التبريد والبطارية',
    'فحص كمبيوتر وأنظمة السلامة',
  ];
}

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly policyService: FleetPolicyService,
    private readonly realtime: RealtimeEventsService,
  ) {}

  async getOverview(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 20, 100);
    const policies = await this.policyService.getPoliciesForTenant(tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    return this.prisma.withTenant(tenantId, async (tx) => {
      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);

      const [vehicles, workOrders, incidents, activePlans] = await Promise.all([
        tx.vehicle.findMany(),
        tx.maintenanceWorkOrder.findMany({ orderBy: { created_at: 'desc' }, take: 200 }),
        tx.fleetIncident.findMany({ orderBy: { created_at: 'desc' }, take: 200 }),
        tx.driverDeductionPlan.findMany({ where: { status: 'ACTIVE' } }),
      ]);

      const serviceQueue: Array<Record<string, any>> = [];
      let dueSoonCount = 0;
      let overdueCount = 0;

      for (const v of vehicles) {
        const vt = String(v.vehicle_type || 'CAR').toUpperCase();
        const pol = policyMap.get(vt);
        const warnKm = pol?.warning_threshold_km ?? (vt === 'MOTORCYCLE' ? 300 : 1000);
        const blockKm = pol?.auto_block_overdue_km ?? 500;
        const kmLeft = v.next_service_odometer_km > 0 ? v.next_service_odometer_km - v.odometer_km : 9999;
        const isOverdue = kmLeft <= 0;
        const isAutoBlocked = v.next_service_odometer_km > 0 && -kmLeft >= blockKm;
        const isDueSoon = !isOverdue && kmLeft <= warnKm;

        if (isOverdue) overdueCount++;
        else if (isDueSoon) dueSoonCount++;

        serviceQueue.push({
          vehicle_id: v.id,
          plate_number: v.plate_number,
          model: v.model,
          vehicle_type: vt,
          power_source: v.power_source,
          status: v.status,
          odometer_km: v.odometer_km,
          next_service_odometer_km: v.next_service_odometer_km,
          maintenance_interval_km: v.maintenance_interval_km,
          km_remaining: kmLeft,
          urgency: isAutoBlocked
            ? 'AUTO_BLOCKED'
            : isOverdue
              ? 'OVERDUE'
              : isDueSoon
                ? 'DUE_SOON'
                : 'HEALTHY',
        });
      }

      serviceQueue.sort((a, b) => a.km_remaining - b.km_remaining);

      const inWorkshopCount = workOrders.filter((w) =>
        ['SCHEDULED', 'IN_WORKSHOP', 'QUALITY_CHECK'].includes(w.status),
      ).length;
      const monthlyMaintCostSar = workOrders
        .filter((w) => w.status === 'COMPLETED' && (w.completed_at || w.created_at) >= monthStart)
        .reduce((s, w) => s + Number(w.total_cost_sar || 0), 0);
      const openBreakdowns = incidents.filter(
        (i) => i.incident_type === 'EMERGENCY_BREAKDOWN' && i.status !== 'CLOSED',
      ).length;
      const openAccidents = incidents.filter(
        (i) => i.incident_type === 'ACCIDENT' && i.status !== 'CLOSED',
      ).length;
      const totalDriverLiabilityOutstandingSar = activePlans.reduce(
        (s, p) => s + Number(p.remaining_amount_sar || 0),
        0,
      );

      const filteredQueue = pg.search
        ? serviceQueue.filter((v) => {
            const q = pg.search!.toLowerCase();
            return (
              String(v.plate_number || '').toLowerCase().includes(q) ||
              String(v.model || '').toLowerCase().includes(q) ||
              String(v.vehicle_id || '').toLowerCase().includes(q)
            );
          })
        : serviceQueue;
      const totalQueue = filteredQueue.length;
      const pagedQueue = filteredQueue.slice(pg.skip, pg.skip + pg.limit);
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total: totalQueue });

      return {
        tenant_id: tenantId,
        kpis: {
          due_soon_count: dueSoonCount,
          overdue_count: overdueCount,
          in_workshop_count: inWorkshopCount,
          open_breakdowns: openBreakdowns,
          open_accidents: openAccidents,
          monthly_maintenance_cost_sar: Number(monthlyMaintCostSar.toFixed(2)),
          driver_liability_outstanding_sar: Number(totalDriverLiabilityOutstandingSar.toFixed(2)),
          active_deduction_plans: activePlans.length,
        },
        items: pagedQueue,
        service_queue: pagedQueue,
        meta,
      };
    });
  }

  async findWorkOrders(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 30, 100);
    const { total, rows } = await this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (query.category && query.category !== 'ALL') where.category = String(query.category).toUpperCase();
      if (query.vehicle_type && query.vehicle_type !== 'ALL') where.vehicle_type = String(query.vehicle_type).toUpperCase();
      if (pg.vehicleId) where.vehicle_id = pg.vehicleId;
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { vehicle_id: { contains: pg.search, mode: 'insensitive' } },
          { workshop_name: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [cnt, data] = await Promise.all([
        tx.maintenanceWorkOrder.count({ where }),
        tx.maintenanceWorkOrder.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      return { total: cnt, rows: data };
    });

    const hydrated = await Promise.all(
      rows.map(async (w) => {
        const invoiceUrl = w.invoice_image_key
          ? await this.storage.getTenantSignedUrl(tenantId, w.invoice_image_key).catch(() => null)
          : null;
        return {
          ...w,
          parts_cost_sar: Number(w.parts_cost_sar || 0),
          labor_cost_sar: Number(w.labor_cost_sar || 0),
          total_cost_sar: Number(w.total_cost_sar || 0),
          invoice_image_url: invoiceUrl,
          invoice_pdf_url: invoiceUrl,
        };
      }),
    );

    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return { tenant_id: tenantId, count: total, items: hydrated, work_orders: hydrated, meta };
  }

  async createWorkOrder(authUser: AuthenticatedUser, body: Record<string, any>) {
    const vehicleId = String(body.vehicle_id || '').trim();
    if (!vehicleId) throw new BadRequestException('معرف المركبة (vehicle_id) مطلوب');

    const category = String(body.category || 'PERIODIC_SERVICE').toUpperCase();
    const id = `WO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } });
      if (!vehicle) throw new NotFoundException('المركبة غير موجودة في أسطول الشركة');

      const checklist =
        Array.isArray(body.checklist_items) && body.checklist_items.length > 0
          ? body.checklist_items
          : defaultMaintenanceChecklist(vehicle.vehicle_type, vehicle.power_source).map((title) => ({
              title,
              done: false,
            }));

      const partsCost = Number(body.parts_cost_sar || 0);
      const laborCost = Number(body.labor_cost_sar || 0);
      const totalCost = Number((partsCost + laborCost).toFixed(2));

      const wo = await tx.maintenanceWorkOrder.create({
        data: {
          id,
          tenant_id: authUser.tenantId,
          vehicle_id: vehicle.id,
          vehicle_type: vehicle.vehicle_type,
          category,
          status: String(body.status || 'IN_WORKSHOP').toUpperCase(),
          reported_by_driver_id: body.reported_by_driver_id || null,
          incident_id: body.incident_id || null,
          workshop_name: String(body.workshop_name || 'ورشة أساطيل المعتمدة'),
          odometer_at_service: Number(body.odometer_at_service ?? vehicle.odometer_km),
          checklist_items: checklist as any,
          parts_cost_sar: partsCost,
          labor_cost_sar: laborCost,
          total_cost_sar: totalCost,
          cost_bearer: String(body.cost_bearer || 'COMPANY').toUpperCase(),
          notes: body.notes ? String(body.notes) : null,
          started_at: new Date(),
        },
      });

      const nextVehicleStatus = category === 'ACCIDENT_REPAIR' ? 'ACCIDENT_HOLD' : 'MAINTENANCE';
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { status: nextVehicleStatus },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'MAINTENANCE_OPENED',
        accountDebit: 'إدارة الصيانة والورش',
        accountCredit: `فتح أمر صيانة #${wo.id} (${category}) لـ ${vehicle.model} (${vehicle.plate_number}) في ${wo.workshop_name}`,
        amountSar: totalCost,
        entityRef: wo.id,
        performer: authUser.fullName,
      });

      return {
        success: true,
        work_order: {
          ...wo,
          parts_cost_sar: Number(wo.parts_cost_sar),
          labor_cost_sar: Number(wo.labor_cost_sar),
          total_cost_sar: Number(wo.total_cost_sar),
        },
        ledger_hash: ledger.sha256_hash,
      };
    });

    this.realtime.emit(authUser.tenantId, 'custody.updated', {
      event_kind: 'MAINTENANCE_OPENED',
      work_order_id: id,
      vehicle_id: vehicleId,
    });
    return res;
  }

  /**
   * Completes a maintenance work order atomically with:
   * - Odometer Anti-Tampering Guard (odometer_at_service >= vehicle.odometer_km)
   * - Optional MinIO S3 Workshop Invoice upload
   * - Atomic update of vehicle.odometer_km + next_service_odometer_km + status = AVAILABLE
   * - Cryptographic SHA-256 Ledger seal
   */
  async completeWorkOrder(
    authUser: AuthenticatedUser,
    id: string,
    body: Record<string, any>,
  ) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');

    let invoiceKey: string | undefined;
    if (typeof body.invoice_pdf_base64 === 'string' && body.invoice_pdf_base64.trim().length > 64) {
      const up = await this.storage.uploadBase64Pdf({
        tenantId: authUser.tenantId,
        folder: 'maintenance-invoices',
        entityId: cleanId,
        filename: body.invoice_pdf_filename || `${cleanId}_maintenance.pdf`,
        base64Input: body.invoice_pdf_base64,
      });
      invoiceKey = up.key;
    } else if (typeof body.invoice_base64 === 'string' && body.invoice_base64.trim().length > 64) {
      invoiceKey = await this.storage.uploadBase64Image({
        tenantId: authUser.tenantId,
        folder: 'maintenance-invoices',
        entityId: cleanId,
        kind: 'invoice',
        base64Input: body.invoice_base64,
      });
    }

    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.maintenanceWorkOrder.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('أمر العمل غير موجود');
      if (existing.status === 'COMPLETED') {
        throw new BadRequestException('أمر الصيانة مغلق ومكتمل مسبقاً');
      }

      const vehicle = await tx.vehicle.findUnique({ where: { id: existing.vehicle_id } });
      if (!vehicle) throw new NotFoundException('المركبة المرتبطة بأمر الصيانة غير موجودة');

      const serviceOdo = Number(
        body.odometer_at_service !== undefined ? body.odometer_at_service : vehicle.odometer_km,
      );

      // Refinement #1: Strict Odometer Monotonicity Guard on Workshop Completion
      if (serviceOdo < vehicle.odometer_km) {
        throw new BadRequestException({
          statusCode: 400,
          code: 'MAINTENANCE_ODOMETER_ROLLBACK',
          message: `MAINTENANCE_ODOMETER_ROLLBACK: قراءة العداد عند إغلاق الصيانة (${serviceOdo} كم) لا يمكن أن تكون أقل من آخر قراءة مسجلة للمركبة (${vehicle.odometer_km} كم)!`,
        });
      }

      const partsCost = Number(body.parts_cost_sar ?? existing.parts_cost_sar ?? 0);
      const laborCost = Number(body.labor_cost_sar ?? existing.labor_cost_sar ?? 0);
      const totalCost = Number((partsCost + laborCost).toFixed(2));
      const interval =
        vehicle.maintenance_interval_km || (vehicle.vehicle_type === 'MOTORCYCLE' ? 2000 : 10000);
      const nextServiceOdo =
        existing.category === 'PERIODIC_SERVICE' || body.reset_service_interval !== false
          ? serviceOdo + interval
          : Math.max(vehicle.next_service_odometer_km, serviceOdo + 500);

      const completedWo = await tx.maintenanceWorkOrder.update({
        where: { id: cleanId },
        data: {
          status: 'COMPLETED',
          odometer_at_service: serviceOdo,
          parts_cost_sar: partsCost,
          labor_cost_sar: laborCost,
          total_cost_sar: totalCost,
          cost_bearer: body.cost_bearer ? String(body.cost_bearer).toUpperCase() : existing.cost_bearer,
          workshop_name: body.workshop_name ? String(body.workshop_name) : existing.workshop_name,
          ...(invoiceKey ? { invoice_image_key: invoiceKey } : {}),
          ...(body.warranty_until_km ? { warranty_until_km: Number(body.warranty_until_km) } : {}),
          ...(body.warranty_until_date ? { warranty_until_date: String(body.warranty_until_date) } : {}),
          ...(body.notes ? { notes: String(body.notes) } : {}),
          completed_at: new Date(),
        },
      });

      const updatedVehicle = await tx.vehicle.update({
        where: { id: vehicle.id },
        data: {
          odometer_km: serviceOdo,
          next_service_odometer_km: nextServiceOdo,
          status: vehicle.assigned_driver_id ? 'IN_USE' : 'AVAILABLE',
          extra_data: {
            ...((vehicle.extra_data as any) || {}),
            last_service_at: new Date().toISOString(),
            last_service_odometer_km: serviceOdo,
            last_work_order_id: completedWo.id,
          },
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'MAINTENANCE_COMPLETED',
        accountDebit: 'مصروفات الصيانة والورش',
        accountCredit: `إغلاق صيانة #${completedWo.id} للمركبة ${vehicle.plate_number} عند ${serviceOdo.toLocaleString()} كم (القادمة ${nextServiceOdo.toLocaleString()} كم)`,
        amountSar: totalCost,
        entityRef: completedWo.id,
        performer: authUser.fullName,
      });

      return {
        success: true,
        work_order: {
          ...completedWo,
          parts_cost_sar: Number(completedWo.parts_cost_sar),
          labor_cost_sar: Number(completedWo.labor_cost_sar),
          total_cost_sar: Number(completedWo.total_cost_sar),
        },
        vehicle: updatedVehicle,
        ledger_hash: ledger.sha256_hash,
      };
    });

    this.realtime.emit(authUser.tenantId, 'custody.updated', {
      event_kind: 'MAINTENANCE_COMPLETED',
      work_order_id: cleanId,
    });
    return res;
  }

  /**
   * Full Vehicle Details & Maintenance Dossier:
   * - Vehicle specs (engine CC / electric battery kWh, health, SOC, swap cycles)
   * - Past maintenance history with signed MinIO S3 PDF URLs & dates
   * - Upcoming / next scheduled maintenance (km remaining + estimated/scheduled date)
   * - Recent custody checkouts/checkins
   */
  async getVehicleMaintenanceDossier(tenantId: string, vehicleId: string) {
    const cleanId = decodeURIComponent(vehicleId).replace(/^#/, '');
    const policies = await this.policyService.getPoliciesForTenant(tenantId);
    const policyMap = new Map(policies.map((p) => [p.vehicle_type, p]));

    const data = await this.prisma.withTenant(tenantId, async (tx) => {
      const vehicle = await tx.vehicle.findUnique({ where: { id: cleanId } });
      if (!vehicle) throw new NotFoundException('المركبة غير موجودة في أسطول الشركة');

      const [workOrders, assignedDriver, recentCustody] = await Promise.all([
        tx.maintenanceWorkOrder.findMany({
          where: { vehicle_id: vehicle.id },
          orderBy: [{ completed_at: 'desc' }, { created_at: 'desc' }],
          take: 100,
        }),
        vehicle.assigned_driver_id
          ? tx.driver.findUnique({
              where: { id: vehicle.assigned_driver_id },
              select: { id: true, full_name: true, phone: true },
            })
          : Promise.resolve(null),
        tx.vehicleCustodyLog.findMany({
          where: { vehicle_id: vehicle.id },
          orderBy: { created_at: 'desc' },
          take: 5,
        }),
      ]);

      return { vehicle, workOrders, assignedDriver, recentCustody };
    });

    const v = data.vehicle;
    const extra = (v.extra_data as Record<string, any>) || {};
    const vt = String(v.vehicle_type || 'CAR').toUpperCase();
    const pol = policyMap.get(vt);
    const warnKm = pol?.warning_threshold_km ?? (vt === 'MOTORCYCLE' ? 300 : 1000);
    const blockKm = pol?.auto_block_overdue_km ?? 500;
    const intervalKm =
      v.maintenance_interval_km || pol?.maintenance_interval_km || (vt === 'MOTORCYCLE' ? 2000 : 10000);
    const nextServiceOdo = v.next_service_odometer_km || v.odometer_km + intervalKm;
    const kmRemaining = nextServiceOdo - v.odometer_km;
    const isOverdue = kmRemaining <= 0;
    const isAutoBlocked = v.next_service_odometer_km > 0 && -kmRemaining >= blockKm;
    const isDueSoon = !isOverdue && kmRemaining <= warnKm;

    const avgDailyKm = vt === 'MOTORCYCLE' ? 85 : 110;
    const estDaysUntilNext = Math.round(kmRemaining / avgDailyKm);
    const estDateObj = new Date(Date.now() + Math.max(0, estDaysUntilNext) * 86400000);
    const estimatedNextDate = extra.next_service_date || estDateObj.toISOString().slice(0, 10);

    const hydratedHistory = await Promise.all(
      data.workOrders.map(async (w) => {
        const pdfUrl = w.invoice_image_key
          ? await this.storage.getTenantSignedUrl(tenantId, w.invoice_image_key).catch(() => null)
          : null;
        const serviceDate = (w.completed_at || w.started_at || w.created_at).toISOString().slice(0, 10);
        return {
          ...w,
          parts_cost_sar: Number(w.parts_cost_sar || 0),
          labor_cost_sar: Number(w.labor_cost_sar || 0),
          total_cost_sar: Number(w.total_cost_sar || 0),
          service_date: serviceDate,
          invoice_pdf_url: pdfUrl,
          invoice_image_url: pdfUrl,
          is_pdf: Boolean(w.invoice_image_key?.toLowerCase().endsWith('.pdf')),
        };
      }),
    );

    const completedRecords = hydratedHistory.filter((w) => w.status === 'COMPLETED');
    const openOrScheduled = hydratedHistory.filter((w) => w.status !== 'COMPLETED');
    const lastServiceDate =
      extra.last_service_date || (completedRecords.length > 0 ? completedRecords[0].service_date : null);
    const totalMaintenanceSpendSar = Number(
      completedRecords.reduce((s, w) => s + Number(w.total_cost_sar || 0), 0).toFixed(2),
    );

    return {
      tenant_id: tenantId,
      vehicle: {
        ...extra,
        ...v,
        assigned_driver: data.assignedDriver,
        specs: (v.specs as Record<string, any>) || {},
      },
      upcoming_maintenance: {
        next_service_odometer_km: nextServiceOdo,
        current_odometer_km: v.odometer_km,
        maintenance_interval_km: intervalKm,
        km_remaining: kmRemaining,
        warning_threshold_km: warnKm,
        auto_block_overdue_km: blockKm,
        last_service_date: lastServiceDate,
        next_service_date: estimatedNextDate,
        estimated_days_remaining: estDaysUntilNext,
        urgency: isAutoBlocked
          ? 'AUTO_BLOCKED'
          : isOverdue
            ? 'OVERDUE'
            : isDueSoon
              ? 'DUE_SOON'
              : 'HEALTHY',
        open_work_orders: openOrScheduled,
      },
      summary: {
        total_records: hydratedHistory.length,
        completed_count: completedRecords.length,
        open_count: openOrScheduled.length,
        total_spend_sar: totalMaintenanceSpendSar,
        pdf_attached_count: hydratedHistory.filter((w) => Boolean(w.invoice_pdf_url)).length,
      },
      maintenance_history: hydratedHistory,
      recent_custody: data.recentCustody,
    };
  }

  /**
   * Records a maintenance service (COMPLETED or SCHEDULED) directly on a vehicle
   * with service_date, optional next_service_date, odometer anti-rollback guard,
   * and optional Maintenance PDF report/invoice upload to Private MinIO S3.
   */
  async recordVehicleMaintenance(
    authUser: AuthenticatedUser,
    vehicleId: string,
    body: Record<string, any>,
  ) {
    const cleanVehicleId = decodeURIComponent(vehicleId).replace(/^#/, '');
    const woId = `WO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    let pdfKey: string | null = null;
    if (typeof body.invoice_pdf_base64 === 'string' && body.invoice_pdf_base64.trim().length > 64) {
      const uploaded = await this.storage.uploadBase64Pdf({
        tenantId: authUser.tenantId,
        folder: 'maintenance-invoices',
        entityId: woId,
        filename: body.invoice_pdf_filename || `${cleanVehicleId}_${woId}.pdf`,
        base64Input: body.invoice_pdf_base64,
      });
      pdfKey = uploaded.key;
    }

    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const vehicle = await tx.vehicle.findUnique({ where: { id: cleanVehicleId } });
      if (!vehicle) throw new NotFoundException('المركبة غير موجودة في أسطول الشركة');

      const status =
        String(body.status || 'COMPLETED').toUpperCase() === 'SCHEDULED' ? 'SCHEDULED' : 'COMPLETED';
      const serviceOdo = Number(
        body.odometer_at_service !== undefined && body.odometer_at_service !== ''
          ? body.odometer_at_service
          : vehicle.odometer_km,
      );

      if (status === 'COMPLETED' && serviceOdo < vehicle.odometer_km) {
        throw new BadRequestException(
          `MAINTENANCE_ODOMETER_ROLLBACK: قراءة العداد (${serviceOdo} كم) أقل من آخر قراءة مسجلة للمركبة (${vehicle.odometer_km} كم).`,
        );
      }

      const partsCost = Number(body.parts_cost_sar || 0);
      const laborCost = Number(body.labor_cost_sar || 0);
      const totalCost = Number((partsCost + laborCost).toFixed(2));
      const serviceDate = body.service_date
        ? new Date(`${String(body.service_date).slice(0, 10)}T10:00:00Z`)
        : new Date();
      const category = String(body.category || 'PERIODIC_SERVICE').toUpperCase();
      const checklist = defaultMaintenanceChecklist(vehicle.vehicle_type, vehicle.power_source).map(
        (title) => ({ title, done: status === 'COMPLETED' }),
      );

      const wo = await tx.maintenanceWorkOrder.create({
        data: {
          id: woId,
          tenant_id: authUser.tenantId,
          vehicle_id: vehicle.id,
          vehicle_type: vehicle.vehicle_type,
          category,
          status,
          workshop_name: String(body.workshop_name || 'ورشة أساطيل المعتمدة'),
          odometer_at_service: serviceOdo,
          checklist_items: checklist as any,
          parts_cost_sar: partsCost,
          labor_cost_sar: laborCost,
          total_cost_sar: totalCost,
          cost_bearer: String(body.cost_bearer || 'COMPANY').toUpperCase(),
          invoice_image_key: pdfKey,
          notes: body.notes ? String(body.notes) : null,
          started_at: serviceDate,
          completed_at: status === 'COMPLETED' ? serviceDate : null,
        },
      });

      const prevExtra = (vehicle.extra_data as Record<string, any>) || {};
      const interval =
        vehicle.maintenance_interval_km || (vehicle.vehicle_type === 'MOTORCYCLE' ? 2000 : 10000);
      const nextServiceOdo =
        status === 'COMPLETED'
          ? serviceOdo + interval
          : vehicle.next_service_odometer_km || vehicle.odometer_km + interval;

      const updatedVehicle = await tx.vehicle.update({
        where: { id: vehicle.id },
        data: {
          ...(status === 'COMPLETED'
            ? {
                odometer_km: serviceOdo,
                next_service_odometer_km: nextServiceOdo,
                ...(vehicle.status === 'MAINTENANCE' ? { status: 'AVAILABLE' } : {}),
              }
            : {}),
          extra_data: {
            ...prevExtra,
            ...(status === 'COMPLETED'
              ? { last_service_date: serviceDate.toISOString().slice(0, 10) }
              : {}),
            ...(body.next_service_date
              ? { next_service_date: String(body.next_service_date).slice(0, 10) }
              : {}),
          },
        },
      });

      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: status === 'COMPLETED' ? 'MAINTENANCE_RECORDED' : 'MAINTENANCE_SCHEDULED',
        accountDebit: 'سجل صيانة المركبات (PDF)',
        accountCredit: `${status === 'COMPLETED' ? 'تسجيل صيانة مكتملة' : 'جدولة صيانة قادمة'} لـ ${vehicle.plate_number} عند ${serviceOdo} كم${pdfKey ? ' + مرفق PDF' : ''}`,
        amountSar: totalCost,
        entityRef: wo.id,
        performer: authUser.fullName,
      });

      return { workOrder: wo, vehicle: updatedVehicle, ledgerHash: ledger.sha256_hash };
    });

    const signedUrl = pdfKey
      ? await this.storage.getTenantSignedUrl(authUser.tenantId, pdfKey).catch(() => null)
      : null;

    return {
      success: true,
      work_order: {
        ...res.workOrder,
        parts_cost_sar: Number(res.workOrder.parts_cost_sar),
        labor_cost_sar: Number(res.workOrder.labor_cost_sar),
        total_cost_sar: Number(res.workOrder.total_cost_sar),
        invoice_pdf_url: signedUrl,
      },
      vehicle: res.vehicle,
      ledger_hash: res.ledgerHash,
    };
  }

  /**
   * Uploads or replaces the Maintenance PDF report/invoice on any existing Work Order.
   */
  async uploadWorkOrderPdf(
    authUser: AuthenticatedUser,
    workOrderId: string,
    body: { invoice_pdf_base64: string; invoice_pdf_filename?: string },
  ) {
    const cleanId = decodeURIComponent(workOrderId).replace(/^#/, '');
    const existing = await this.prisma.withTenant(authUser.tenantId, (tx) =>
      tx.maintenanceWorkOrder.findUnique({ where: { id: cleanId } }),
    );
    if (!existing) throw new NotFoundException('سجل الصيانة غير موجود');

    const uploaded = await this.storage.uploadBase64Pdf({
      tenantId: authUser.tenantId,
      folder: 'maintenance-invoices',
      entityId: cleanId,
      filename: body.invoice_pdf_filename || `${cleanId}_maintenance.pdf`,
      base64Input: String(body.invoice_pdf_base64 || ''),
    });

    const { updated, ledgerHash } = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const wo = await tx.maintenanceWorkOrder.update({
        where: { id: cleanId },
        data: { invoice_image_key: uploaded.key },
      });
      const ledger = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'MAINTENANCE_PDF_UPLOADED',
        accountDebit: 'أرشيف فواتير وتقارير الصيانة (MinIO S3)',
        accountCredit: `رفع PDF صيانة للأمر #${wo.id} (${uploaded.filename})`,
        amountSar: 0,
        entityRef: wo.id,
        performer: authUser.fullName,
      });
      return { updated: wo, ledgerHash: ledger.sha256_hash };
    });

    const signedUrl = await this.storage.getTenantSignedUrl(authUser.tenantId, uploaded.key).catch(() => null);
    return {
      success: true,
      work_order: { ...updated, invoice_pdf_url: signedUrl },
      invoice_pdf_url: signedUrl,
      ledger_hash: ledgerHash,
    };
  }
}
