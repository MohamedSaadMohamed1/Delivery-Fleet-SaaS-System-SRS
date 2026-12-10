import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { NotificationsService } from '../common/services/notifications.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { FleetPolicyService } from '../vehicles/fleet-policy.service';

@Injectable()
export class ComplianceCronService {
  private readonly logger = new Logger(ComplianceCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeEventsService,
    private readonly policyService: FleetPolicyService,
  ) {}

  /**
   * Daily automated FR-2.3 compliance check at 08:00 AM Asia/Riyadh (05:00 UTC).
   * Scans all active tenants for expiring/expired Iqama & Driving License documents
   * and triggers FCM Push Notifications to affected drivers.
   */
  @Cron('0 5 * * *')
  async runDailyDocumentExpiryAudit() {
    try {
      const tenants = await this.prisma.withAuthBypass((tx) =>
        tx.tenant.findMany({ where: { is_active: true }, select: { id: true, company_name: true } }),
      );

      for (const tenant of tenants) {
        const expiringDrivers = await this.prisma.withTenant(tenant.id, async (tx) => {
          const drivers = await tx.driver.findMany({
            select: {
              id: true,
              full_name: true,
              fcm_token: true,
              iqama_expiry_date: true,
              license_expiry_date: true,
            },
          });
          const now = Date.now();
          const alerts: Array<{
            driverId: string;
            fullName: string;
            fcmToken: string | null;
            docType: string;
            daysLeft: number;
          }> = [];
          for (const d of drivers) {
            const checks: Array<[string, string | null]> = [
              ['الإقامة', d.iqama_expiry_date],
              ['رخصة القيادة', d.license_expiry_date],
            ];
            for (const [docType, dt] of checks) {
              if (!dt) continue;
              const diffDays = Math.round((new Date(dt).getTime() - now) / 86400000);
              if (!Number.isNaN(diffDays) && diffDays <= 30) {
                alerts.push({
                  driverId: d.id,
                  fullName: d.full_name,
                  fcmToken: d.fcm_token,
                  docType,
                  daysLeft: diffDays,
                });
              }
            }
          }
          return alerts;
        });

        if (expiringDrivers.length > 0) {
          this.logger.warn(
            `[FR-2.3 Daily Cron] Tenant ${tenant.id} (${tenant.company_name}): ${expiringDrivers.length} expiring/expired document(s)`,
          );
          for (const item of expiringDrivers) {
            if (item.daysLeft <= 15 && item.fcmToken) {
              await this.notifications.sendToDriver({
                token: item.fcmToken,
                driverId: item.driverId,
                tenantId: tenant.id,
                title: `تنبيه صلاحية ${item.docType}`,
                body:
                  item.daysLeft < 0
                    ? `انتهت صلاحية ${item.docType} — يرجى مراجعة إدارة التشغيل فوراً.`
                    : `متبقي ${item.daysLeft} يوم على انتهاء ${item.docType} — يرجى التجديد.`,
                data: { type: 'DOCUMENT_EXPIRY', days_left: String(item.daysLeft) },
              });
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.error(`Daily FR-2.3 compliance audit failed: ${err?.message || err}`);
    }
  }

  /**
   * Nightly retention cleanup (03:00 UTC):
   * - Prunes trip_breadcrumbs older than 90 days per tenant
   * - Purges expired idempotency_records and expired driver_refresh_tokens
   */
  @Cron('0 3 * * *')
  async runNightlyRetentionCleanup() {
    const cutoff90d = new Date(Date.now() - 90 * 86400000);
    const now = new Date();
    try {
      const tenants = await this.prisma.withAuthBypass((tx) =>
        tx.tenant.findMany({ where: { is_active: true }, select: { id: true } }),
      );
      let prunedBreadcrumbs = 0;
      let prunedIdempotency = 0;

      for (const tenant of tenants) {
        await this.prisma.withTenant(tenant.id, async (tx) => {
          const bc = await tx.tripBreadcrumb.deleteMany({
            where: { recorded_at: { lt: cutoff90d } },
          });
          const idem = await tx.idempotencyRecord.deleteMany({
            where: { expires_at: { lt: now } },
          });
          prunedBreadcrumbs += bc.count;
          prunedIdempotency += idem.count;
        });
      }

      const prunedTokens = await this.prisma.withAuthBypass((tx) =>
        tx.driverRefreshToken.deleteMany({ where: { expires_at: { lt: now } } }),
      );

      this.logger.log(
        `[Retention Cron] Pruned breadcrumbs=${prunedBreadcrumbs}, idempotency=${prunedIdempotency}, expiredDriverTokens=${prunedTokens.count}`,
      );
    } catch (err: any) {
      this.logger.error(`Nightly retention cleanup failed: ${err?.message || err}`);
    }
  }

  /**
   * Daily proactive Fleet Maintenance Alert scan (05:15 UTC / 08:15 AM Riyadh).
   * Notifies assigned drivers via FCM Push and Operations via SSE when any car or motorcycle
   * approaches or exceeds its periodic maintenance odometer threshold.
   */
  @Cron('15 5 * * *')
  async runDailyMaintenanceAlertsAudit() {
    try {
      const tenants = await this.prisma.withAuthBypass((tx) =>
        tx.tenant.findMany({ where: { is_active: true }, select: { id: true, company_name: true } }),
      );
      for (const tenant of tenants) {
        const policies = await this.policyService.getPoliciesForTenant(tenant.id);
        const polMap = new Map(policies.map((p) => [p.vehicle_type, p]));
        const dueItems = await this.prisma.withTenant(tenant.id, async (tx) => {
          const [vehicles, drivers] = await Promise.all([
            tx.vehicle.findMany(),
            tx.driver.findMany({ select: { id: true, fcm_token: true } }),
          ]);
          const drvFcm = new Map(drivers.map((d) => [d.id, d.fcm_token]));
          const list: Array<{
            vehicleId: string;
            plate: string;
            vehicleType: string;
            kmLeft: number;
            driverId: string | null;
            fcmToken: string | null;
          }> = [];
          for (const v of vehicles) {
            if (v.next_service_odometer_km <= 0) continue;
            const warnKm = polMap.get(v.vehicle_type)?.warning_threshold_km ?? 300;
            const kmLeft = v.next_service_odometer_km - v.odometer_km;
            if (kmLeft <= warnKm) {
              list.push({
                vehicleId: v.id,
                plate: v.plate_number,
                vehicleType: v.vehicle_type,
                kmLeft,
                driverId: v.assigned_driver_id,
                fcmToken: v.assigned_driver_id ? drvFcm.get(v.assigned_driver_id) || null : null,
              });
            }
          }
          return list;
        });

        for (const item of dueItems) {
          const msg =
            item.kmLeft <= 0
              ? `تجاوزت ${item.vehicleType === 'MOTORCYCLE' ? 'الدراجة النارية' : 'المركبة'} (${item.plate}) موعد الصيانة الدورية بـ ${Math.abs(item.kmLeft)} كم!`
              : `اقترب موعد الصيانة الدورية لـ ${item.plate} (متبقي ${item.kmLeft} كم).`;
          this.realtime.emit(tenant.id, 'alert.created', {
            alert_type: 'PERIODIC_MAINTENANCE_DUE',
            severity: item.kmLeft <= 0 ? 'CRITICAL' : 'WARNING',
            vehicle_id: item.vehicleId,
            plate_number: item.plate,
            km_remaining: item.kmLeft,
            message: msg,
          });
          if (item.driverId && item.fcmToken) {
            await this.notifications.sendToDriver({
              token: item.fcmToken,
              driverId: item.driverId,
              tenantId: tenant.id,
              title: 'تنبيه موعد الصيانة الدورية',
              body: msg,
              data: { type: 'MAINTENANCE_DUE', vehicle_id: item.vehicleId },
            });
          }
        }
      }
    } catch (err: any) {
      this.logger.error(`Daily maintenance alerts audit failed: ${err?.message || err}`);
    }
  }

  /**
   * Daily proactive Contract Expiry Audit (05:30 UTC / 08:30 AM Riyadh).
   * Scans BOTH Driver Employment Contracts AND Active Platform/Sector Contracts
   * approaching or past their end_date (<= 30 days) and broadcasts SSE + FCM Push alerts.
   */
  @Cron('30 5 * * *')
  async runDailyContractExpiryAudit() {
    try {
      const tenants = await this.prisma.withAuthBypass((tx) =>
        tx.tenant.findMany({ where: { is_active: true }, select: { id: true, company_name: true } }),
      );
      const now = Date.now();
      for (const tenant of tenants) {
        const { driverAlerts, contractAlerts } = await this.prisma.withTenant(tenant.id, async (tx) => {
          const [drivers, contracts] = await Promise.all([
            tx.driver.findMany({ select: { id: true, full_name: true, fcm_token: true, extra_data: true } }),
            tx.partnerContract.findMany({ where: { status: 'ACTIVE' } }),
          ]);

          const dAlerts: Array<{
            driverId: string;
            fullName: string;
            fcmToken: string | null;
            endDate: string;
            daysLeft: number;
          }> = [];
          for (const d of drivers) {
            const extra = (d.extra_data as Record<string, any>) || {};
            if (!extra.contract_end_date) continue;
            const daysLeft = Math.ceil(
              (new Date(`${extra.contract_end_date}T23:59:59Z`).getTime() - now) / 86400000,
            );
            if (!Number.isNaN(daysLeft) && daysLeft <= 30) {
              dAlerts.push({
                driverId: d.id,
                fullName: d.full_name,
                fcmToken: d.fcm_token,
                endDate: String(extra.contract_end_date),
                daysLeft,
              });
            }
          }

          const cAlerts: Array<{ contractId: string; title: string; endDate: string; daysLeft: number }> = [];
          for (const c of contracts) {
            const extra = (c.extra_data as Record<string, any>) || {};
            if (!extra.end_date) continue;
            const daysLeft = Math.ceil(
              (new Date(`${extra.end_date}T23:59:59Z`).getTime() - now) / 86400000,
            );
            if (!Number.isNaN(daysLeft) && daysLeft <= 30) {
              cAlerts.push({
                contractId: c.id,
                title: c.title || c.id,
                endDate: String(extra.end_date),
                daysLeft,
              });
            }
          }

          return { driverAlerts: dAlerts, contractAlerts: cAlerts };
        });

        for (const item of driverAlerts) {
          const msg =
            item.daysLeft < 0
              ? `انتهى عقد عمل السائق ${item.fullName} بتاريخ ${item.endDate} — يرجى التجديد فوراً.`
              : `اقترب انتهاء عقد عمل السائق ${item.fullName} خلال ${item.daysLeft} يوم (${item.endDate}).`;
          this.realtime.emit(tenant.id, 'alert.created', {
            alert_type: 'DRIVER_CONTRACT_EXPIRY',
            severity: item.daysLeft <= 15 ? 'CRITICAL' : 'WARNING',
            driver_id: item.driverId,
            days_left: item.daysLeft,
            message: msg,
          });
          if (item.fcmToken && item.daysLeft <= 15) {
            await this.notifications.sendToDriver({
              token: item.fcmToken,
              driverId: item.driverId,
              tenantId: tenant.id,
              title: 'تنبيه موعد تجديد عقد العمل',
              body: msg,
              data: { type: 'DRIVER_CONTRACT_EXPIRY', days_left: String(item.daysLeft) },
            });
          }
        }

        for (const item of contractAlerts) {
          const msg =
            item.daysLeft < 0
              ? `انتهى سريان عقد القطاع/المنصة (${item.title}) بتاريخ ${item.endDate}!`
              : `اقترب انتهاء عقد القطاع/المنصة (${item.title}) خلال ${item.daysLeft} يوم (${item.endDate}).`;
          this.realtime.emit(tenant.id, 'alert.created', {
            alert_type: 'PLATFORM_CONTRACT_EXPIRY',
            severity: item.daysLeft <= 15 ? 'CRITICAL' : 'WARNING',
            contract_id: item.contractId,
            days_left: item.daysLeft,
            message: msg,
          });
        }
      }
    } catch (err: any) {
      this.logger.error(`Daily contract expiry audit failed: ${err?.message || err}`);
    }
  }
}
