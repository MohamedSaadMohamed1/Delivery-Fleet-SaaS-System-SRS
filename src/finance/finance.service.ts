import { Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';
import { NotificationsService } from '../common/services/notifications.service';
import { RealtimeEventsService } from '../common/services/realtime-events.service';
import { FleetPolicyService } from '../vehicles/fleet-policy.service';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeEventsService,
    private readonly policyService: FleetPolicyService,
  ) {}

  private flatten(item: any) {
    return { ...((item.extra_data as Record<string, any>) || {}), ...item };
  }

  async getViolations(
    tenantId: string,
    driverId?: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (driverId) where.driver_id = driverId;
      else if (pg.driverId) where.driver_id = pg.driverId;
      if (pg.status) where.status = pg.status;
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { plate_number: { contains: pg.search, mode: 'insensitive' } },
          { driver_id: { contains: pg.search, mode: 'insensitive' } },
        ];
      }

      const [total, rows] = await Promise.all([
        tx.trafficViolation.count({ where }),
        tx.trafficViolation.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);

      const violations = rows.map((r) => ({
        ...this.flatten(r),
        matched_driver_id: r.driver_id,
      }));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });

      return {
        tenant_id: tenantId,
        count: total,
        items: violations,
        violations,
        meta,
      };
    });
  }

  async disputeViolation(authUser: AuthenticatedUser, body: Record<string, any>) {
    const id = String(body.violation_id || body.id || '').trim();
    const reason = String(body.dispute_reason || body.reason || '').trim();
    const result = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const v = await tx.trafficViolation.findUnique({ where: { id } });
      if (!v) throw new NotFoundException('المخالفة غير موجودة');
      const updated = await tx.trafficViolation.update({
        where: { id },
        data: {
          status: 'DISPUTED',
          extra_data: {
            ...((v.extra_data as any) || {}),
            dispute_reason: reason,
            reconciliation_status: 'DISPUTED_BY_DRIVER',
            status_label: 'مُعترَض عليها من السائق',
            disputed_at: new Date().toISOString(),
            disputed_by: authUser.sub,
          },
        },
      });
      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'VIOLATION_DISPUTED',
        accountDebit: 'المخالفات المرورية',
        accountCredit: `اعتراض سائق على مخالفة (#${id}): ${reason || 'بدون سبب'}`,
        amountSar: v.amount_sar,
        entityRef: id,
        performer: authUser.fullName,
      });
      return { success: true, violation: this.flatten(updated) };
    });

    this.realtime.emit(authUser.tenantId, 'violation.updated', {
      violation_id: id,
      status: 'DISPUTED',
      driver_id: authUser.sub,
    });
    return result;
  }

  async resolveViolation(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    const result = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const v = await tx.trafficViolation.findUnique({ where: { id } });
      if (!v) throw new NotFoundException('المخالفة غير موجودة');
      const updated = await tx.trafficViolation.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          extra_data: {
            ...((v.extra_data as any) || {}),
            resolution: body,
            status_label: body.status_label || 'تمت التسوية',
          },
        },
      });
      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'VIOLATION_RESOLVED',
        accountDebit: 'المخالفات المرورية',
        accountCredit: `تسوية المخالفة (#${id})`,
        amountSar: v.amount_sar,
        entityRef: id,
        performer: authUser.fullName,
      });

      const drv = v.driver_id
        ? await tx.driver.findUnique({ where: { id: v.driver_id }, select: { id: true, fcm_token: true } })
        : null;
      return { success: true, violation: this.flatten(updated), driverFcm: drv };
    });

    if (result.driverFcm?.fcm_token) {
      await this.notifications.sendToDriver({
        token: result.driverFcm.fcm_token,
        driverId: result.driverFcm.id,
        tenantId: authUser.tenantId,
        title: 'تحديث حالة المخالفة المرورية',
        body: `تم البت في المخالفة #${id}: ${body.status_label || 'تمت التسوية'}`,
        data: { type: 'VIOLATION_RESOLVED', violation_id: id },
      });
    }
    this.realtime.emit(authUser.tenantId, 'violation.updated', {
      violation_id: id,
      status: 'RESOLVED',
    });

    const { driverFcm, ...clean } = result;
    return clean;
  }

  async getPayroll(
    tenantId: string,
    driverId?: string,
    query: Record<string, any> = {},
  ) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (driverId) where.driver_id = driverId;
      else if (pg.driverId) where.driver_id = pg.driverId;
      if (pg.period) where.period = pg.period;
      if (pg.status) where.status = pg.status;
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { driver_id: { contains: pg.search, mode: 'insensitive' } },
          { period: { contains: pg.search, mode: 'insensitive' } },
        ];
      }

      const [total, rows] = await Promise.all([
        tx.driverPaystub.count({ where }),
        tx.driverPaystub.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);

      const paystubs = rows.map((r) => {
        const f: Record<string, any> = this.flatten(r);
        const net = Number(f.net_payout_sar ?? f.net_payout ?? 0);
        const vioDed = Number(f.violations_deductions ?? f.traffic_violations_deduction ?? 0);
        const advDed = Number(f.housing_advances ?? f.advances_deduction ?? 0);
        return {
          ...f,
          net_payout: net,
          net_payout_sar: net,
          violations_deductions: vioDed,
          traffic_violations_deduction: vioDed,
          housing_advances: advDed,
          advances_deduction: advDed,
        };
      });
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });

      return {
        tenant_id: tenantId,
        count: total,
        items: paystubs,
        paystubs,
        meta,
      };
    });
  }

  async recalculatePayroll(
    authUser: AuthenticatedUser,
    targetPeriod?: string,
    onProgress?: (processed: number, total: number) => Promise<void> | void,
  ) {
    const period =
      targetPeriod && /^\d{4}-\d{2}$/.test(targetPeriod.trim())
        ? targetPeriod.trim()
        : new Date().toISOString().slice(0, 7);
    const periodStart = new Date(`${period}-01T00:00:00.000Z`);
    const nextMonth = new Date(periodStart);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const periodEndIso = new Date(nextMonth.getTime() - 1000).toISOString().slice(0, 10);
    const periodStartIso = `${period}-01`;

    const policies = await this.policyService.getPoliciesForTenant(authUser.tenantId);
    const allowanceRateMap = new Map(
      policies.map((p) => [p.vehicle_type, Number(p.daily_allowance_sar || 0)]),
    );
    const maxDedPct =
      policies.length > 0
        ? Math.min(...policies.map((p) => Number(p.max_accident_deduction_pct || 25)))
        : 25;

    // 1. Lightweight read-only aggregations (SQL GROUP BY for trips + custody + active plans + period contracts)
    const { totalDrivers, periodCustodyLogs, activeDeductionPlans, validContracts, tripCountByDriver } =
      await this.prisma.withTenant(authUser.tenantId, async (tx) => {
        const [driverTotal, custodyLogs, deductionPlans, activeContracts, tripGroups] = await Promise.all([
          tx.driver.count(),
          tx.vehicleCustodyLog.findMany({
            where: {
              action_type: 'CHECKOUT',
              created_at: { gte: periodStart, lt: nextMonth },
            },
            select: { driver_id: true, vehicle_type: true, created_at: true },
            orderBy: { created_at: 'asc' },
          }),
          tx.driverDeductionPlan.findMany({
            where: { status: 'ACTIVE' },
            orderBy: { created_at: 'asc' }, // FIFO seniority!
          }),
          tx.partnerContract.findMany({
            where: { status: 'ACTIVE' },
            orderBy: { created_at: 'desc' },
          }),
          tx.driverTrip.groupBy({
            by: ['driver_id'],
            where: {
              status: 'COMPLETED',
              updated_at: { gte: periodStart, lt: nextMonth },
            },
            _count: { _all: true },
          }),
        ]);

        // Match contracts active during the target payroll period [periodStartIso .. periodEndIso]
        const contractsInPeriod = activeContracts.filter((c) => {
          const extra = (c.extra_data as Record<string, any>) || {};
          if (extra.start_date && periodEndIso < String(extra.start_date)) return false;
          if (extra.end_date && periodStartIso > String(extra.end_date)) return false;
          return true;
        });

        const tripMap = new Map<string, number>();
        for (const g of tripGroups) {
          tripMap.set(g.driver_id, g._count._all);
        }

        return {
          totalDrivers: driverTotal,
          periodCustodyLogs: custodyLogs,
          activeDeductionPlans: deductionPlans,
          validContracts: contractsInPeriod,
          tripCountByDriver: tripMap,
        };
      });

    const contractByPartner = new Map<string, (typeof validContracts)[number]>();
    let generalContract: (typeof validContracts)[number] | null = null;
    for (const c of validContracts) {
      if (c.partner_id) {
        if (!contractByPartner.has(c.partner_id)) contractByPartner.set(c.partner_id, c);
      } else if (!generalContract) {
        generalContract = c;
      }
    }

    const plansByDriver = new Map<string, typeof activeDeductionPlans>();
    for (const pl of activeDeductionPlans) {
      const arr = plansByDriver.get(pl.driver_id) || [];
      arr.push(pl);
      plansByDriver.set(pl.driver_id, arr);
    }

    const logsByDriver = new Map<string, typeof periodCustodyLogs>();
    for (const log of periodCustodyLogs) {
      if (!log.driver_id) continue;
      const arr = logsByDriver.get(log.driver_id) || [];
      arr.push(log);
      logsByDriver.set(log.driver_id, arr);
    }

    // 2. Chunked Non-Blocking Processing (BATCH_SIZE = 50 drivers per short transaction + event-loop yield)
    const BATCH_SIZE = 50;
    const generated: any[] = [];
    let processed = 0;

    for (let skip = 0; skip < Math.max(1, totalDrivers); skip += BATCH_SIZE) {
      const batchPaystubs = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
        const driversBatch = await tx.driver.findMany({
          orderBy: { id: 'asc' },
          skip,
          take: BATCH_SIZE,
        });
        if (driversBatch.length === 0) return [];

        const batchIds = driversBatch.map((d) => `WPS-${period}-${d.id}`);
        const existingRows = await tx.driverPaystub.findMany({
          where: { id: { in: batchIds } },
        });
        const existingMap = new Map(existingRows.map((r) => [r.id, r]));

        const batchResults: any[] = [];
        for (const d of driversBatch) {
          const drvLogs = logsByDriver.get(d.id) || [];
          const daysByType = new Map<string, Set<string>>();
          for (const log of drvLogs) {
            const vType = String(log.vehicle_type || 'CAR').toUpperCase();
            const dayKey = log.created_at.toISOString().slice(0, 10);
            if (!daysByType.has(vType)) daysByType.set(vType, new Set<string>());
            daysByType.get(vType)!.add(dayKey);
          }

          const allowanceBreakdown: Record<
            string,
            { days: number; daily_rate_sar: number; subtotal_sar: number }
          > = {};
          let totalVehicleAllowanceSar = 0;

          for (const [vType, daySet] of daysByType.entries()) {
            const days = daySet.size;
            const rate = allowanceRateMap.get(vType) ?? 0;
            const subtotal = Number((days * rate).toFixed(2));
            totalVehicleAllowanceSar = Number((totalVehicleAllowanceSar + subtotal).toFixed(2));
            allowanceBreakdown[vType] = { days, daily_rate_sar: rate, subtotal_sar: subtotal };
          }

          const psId = `WPS-${period}-${d.id}`;
          const existingPs = existingMap.get(psId);
          const existingExtra = (existingPs?.extra_data as Record<string, any>) || {};
          const driverExtra = (d.extra_data as Record<string, any>) || {};

          const appliedContract =
            (d.assigned_partner_id ? contractByPartner.get(d.assigned_partner_id) : null) ||
            generalContract ||
            null;

          const completedOrders = Math.max(
            tripCountByDriver.get(d.id) || 0,
            Number(driverExtra.current_month_orders || 0),
          );

          let contractRateSar = 0;
          let contractMonthlyTarget = Number(d.monthly_target_orders || 350);
          let targetAchievementPct = 0;
          let contractRevenueSar = 0;
          let ordersBonusSar = 0;
          let tierAchieved = 'NO_ACTIVE_CONTRACT';

          if (appliedContract) {
            const cExtra = (appliedContract.extra_data as Record<string, any>) || {};
            contractRateSar = Number(cExtra.base_order_rate_sar ?? cExtra.base_rate_sar ?? 0);
            contractMonthlyTarget = Number(cExtra.monthly_target ?? d.monthly_target_orders ?? 350);
            targetAchievementPct =
              contractMonthlyTarget > 0
                ? Number(((completedOrders / contractMonthlyTarget) * 100).toFixed(1))
                : 0;
            contractRevenueSar = Number((completedOrders * contractRateSar).toFixed(2));

            const t1 = Number(cExtra.tier1_bonus_sar ?? 0);
            const t2 = Number(cExtra.tier2_bonus_sar ?? 0);
            const t3 = Number(cExtra.tier3_bonus_sar ?? 0);

            if (targetAchievementPct >= 100) {
              ordersBonusSar = t3;
              tierAchieved = 'TIER_3 (100%+)';
            } else if (targetAchievementPct >= 85) {
              ordersBonusSar = t2;
              tierAchieved = 'TIER_2 (85%+)';
            } else if (targetAchievementPct >= 70) {
              ordersBonusSar = t1;
              tierAchieved = 'TIER_1 (70%+)';
            } else {
              ordersBonusSar = 0;
              tierAchieved = 'BELOW_TIER_1';
            }
          }

          const commissions = ordersBonusSar;
          const otherDeductions =
            Number(existingExtra.violations_deductions || existingExtra.traffic_violations_deduction || 0) +
            Number(existingExtra.housing_advances || existingExtra.advances_deduction || 0);

          // Refinement #2: Cumulative 25% Legal WPS Cap (FIFO across multiple active DriverDeductionPlans)
          const baseSalary = Number(d.base_salary || 0);
          const legalMonthlyCap = Number(
            (baseSalary > 0 ? baseSalary * (maxDedPct / 100) : 750).toFixed(2),
          );
          let remainingCap = Math.max(0, Number((legalMonthlyCap - otherDeductions).toFixed(2)));
          let accidentRepairDeduction = 0;
          const accidentDeductionBreakdown: Array<Record<string, any>> = [];

          const drvPlans = plansByDriver.get(d.id) || [];
          for (const plan of drvPlans) {
            const planRemaining = Number(plan.remaining_amount_sar || 0);
            if (planRemaining <= 0) continue;
            const desired = Math.min(Number(plan.monthly_installment_sar || planRemaining), planRemaining);
            const allocated = Number(Math.min(desired, remainingCap).toFixed(2));
            if (allocated > 0) {
              accidentRepairDeduction = Number((accidentRepairDeduction + allocated).toFixed(2));
              remainingCap = Number(Math.max(0, remainingCap - allocated).toFixed(2));
            }
            accidentDeductionBreakdown.push({
              plan_id: plan.id,
              incident_id: plan.incident_id,
              allocated_this_month_sar: allocated,
              deferred_to_next_month_sar: Number(Math.max(0, desired - allocated).toFixed(2)),
              plan_remaining_sar: planRemaining,
            });
          }

          const totalDeductions = Number((otherDeductions + accidentRepairDeduction).toFixed(2));
          const netPayout = Number(
            Math.max(0, baseSalary + commissions + totalVehicleAllowanceSar - totalDeductions).toFixed(2),
          );
          const driverProfitabilitySar = Number((contractRevenueSar - netPayout).toFixed(2));

          const contractAttribution = {
            assigned_partner_id: d.assigned_partner_id || null,
            assigned_partner_name: d.assigned_partner_name || 'غير معين لقطاع',
            applied_contract_id: appliedContract?.id || null,
            applied_contract_title: appliedContract?.title || null,
            contract_rate_sar: contractRateSar,
            completed_orders_count: completedOrders,
            monthly_target_orders: contractMonthlyTarget,
            target_achievement_pct: targetAchievementPct,
            tier_achieved: tierAchieved,
            orders_bonus: ordersBonusSar,
            order_bonus_sar: ordersBonusSar,
            commission_amount: ordersBonusSar,
            contract_revenue_sar: contractRevenueSar,
            driver_profitability_sar: driverProfitabilitySar,
          };

          const ps = await tx.driverPaystub.upsert({
            where: { id: psId },
            update: {
              base_salary: d.base_salary,
              net_payout: netPayout,
              extra_data: {
                ...existingExtra,
                ...contractAttribution,
                driver_name: d.full_name,
                iban: d.iban,
                bonus_surge: totalVehicleAllowanceSar,
                vehicle_allowance_sar: totalVehicleAllowanceSar,
                allowance_breakdown: allowanceBreakdown,
                accident_repair_deduction: accidentRepairDeduction,
                accident_deduction_breakdown: accidentDeductionBreakdown,
                legal_deduction_cap_sar: legalMonthlyCap,
                net_payout_sar: netPayout,
              },
            },
            create: {
              id: psId,
              tenant_id: authUser.tenantId,
              driver_id: d.id,
              period,
              base_salary: d.base_salary,
              net_payout: netPayout,
              status: 'READY',
              extra_data: {
                ...contractAttribution,
                driver_name: d.full_name,
                iban: d.iban,
                bonus_surge: totalVehicleAllowanceSar,
                vehicle_allowance_sar: totalVehicleAllowanceSar,
                allowance_breakdown: allowanceBreakdown,
                accident_repair_deduction: accidentRepairDeduction,
                accident_deduction_breakdown: accidentDeductionBreakdown,
                legal_deduction_cap_sar: legalMonthlyCap,
                net_payout_sar: netPayout,
              },
            },
          });
          batchResults.push(this.flatten(ps));
        }

        return batchResults;
      });

      generated.push(...batchPaystubs);
      processed += batchPaystubs.length;
      if (onProgress) {
        await onProgress(processed, totalDrivers);
      }

      // Yield back to Node.js Event Loop between chunks so LiveOps/Telemetry/Mobile API stay < 15ms!
      await new Promise<void>((resolve) => setImmediate(resolve));
    }

    const ledgerEntry = await this.prisma.withTenant(authUser.tenantId, (tx) =>
      this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'WPS_PAYROLL_RECALCULATED',
        accountDebit: 'مسيرات الرواتب وبدلات الأصول (WPS)',
        accountCredit: `احتساب مسير ${period} لـ ${generated.length} سائق على دفعات (Chunked Multi-Asset + Contracts)`,
        amountSar: generated.reduce((s, p) => s + Number(p.net_payout || 0), 0),
        entityRef: `WPS-${period}`,
        performer: authUser.fullName,
      }),
    );

    return {
      success: true,
      period,
      count: generated.length,
      ledger_hash: ledgerEntry.sha256_hash,
      paystubs: generated,
    };
  }

  /**
   * Generates a real Saudi MOL / Bank-compliant WPS SIF (Salary Information File)
   * with EDR (Employee Detail Record) and SCR (Salary Control Record) lines.
   */
  async generateWpsSifFile(tenantId: string, period?: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const tenant = await tx.tenant.findUnique({ where: { id: tenantId } });
      const targetPeriod = period || new Date().toISOString().slice(0, 7);
      const paystubs = await tx.driverPaystub.findMany({
        where: period ? { period } : undefined,
        orderBy: { created_at: 'desc' },
      });
      const drivers = await tx.driver.findMany({
        select: { id: true, full_name: true, national_id_iqama: true, iban: true },
      });
      const driverMap = new Map(drivers.map((d) => [d.id, d]));

      const lines: string[] = [];
      let totalNet = 0;

      for (const ps of paystubs) {
        const extra = (ps.extra_data as Record<string, any>) || {};
        const drv = ps.driver_id ? driverMap.get(ps.driver_id) : undefined;
        const iqama = drv?.national_id_iqama || extra.national_id_iqama || '0000000000';
        const iban = (extra.iban || drv?.iban || 'SA0000000000000000000000').replace(/\s+/g, '');
        const name = String(extra.driver_name || drv?.full_name || 'Driver').replace(/,/g, ' ');
        const basic = Number(ps.base_salary || 0).toFixed(2);
        const bonus = (Number(extra.commission_amount || 0) + Number(extra.bonus_surge || 0)).toFixed(2);
        const deductions = (
          Number(extra.violations_deductions || extra.traffic_violations_deduction || 0) +
          Number(extra.housing_advances || extra.advances_deduction || 0) +
          Number(extra.accident_repair_deduction || 0)
        ).toFixed(2);
        const net = Number(extra.net_payout_sar ?? ps.net_payout ?? 0);
        totalNet += net;

        // EDR,NationalID,BankCode,IBAN,EmployeeName,Period,BasicSalary,Bonus,Deductions,NetSalary,Currency
        const bankCode = iban.length >= 6 ? iban.slice(4, 6) : '80';
        lines.push(
          `EDR,${iqama},${bankCode},${iban},${name},${ps.period || targetPeriod},${basic},${bonus},${deductions},${net.toFixed(2)},SAR`,
        );
      }

      const estId = tenant?.wps_establishment_id || tenant?.commercial_reg || tenantId;
      const nowStamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      // SCR,EstablishmentID,Timestamp,RecordCount,TotalNetSAR,Currency
      lines.push(`SCR,${estId},${nowStamp},${paystubs.length},${totalNet.toFixed(2)},SAR`);

      return {
        filename: `ASATEEL_WPS_${tenantId}_${targetPeriod}.sif`,
        recordCount: paystubs.length,
        totalNetSar: Number(totalNet.toFixed(2)),
        content: lines.join('\r\n') + '\r\n',
      };
    });
  }

  async getLedger(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 200);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.entryType) where.entry_type = pg.entryType;
      if (pg.cursor) {
        const cursorSeq = Number(pg.cursor);
        if (Number.isFinite(cursorSeq)) {
          where.seq = { lt: cursorSeq };
        }
      }
      if (pg.search) {
        where.OR = [
          { id: { contains: pg.search, mode: 'insensitive' } },
          { entity_ref: { contains: pg.search, mode: 'insensitive' } },
          { performer: { contains: pg.search, mode: 'insensitive' } },
          { entry_type: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      if (pg.from || pg.to) {
        where.timestamp = {};
        if (pg.from) where.timestamp.gte = pg.from;
        if (pg.to) where.timestamp.lte = pg.to;
      }

      const [total, rawEntries] = await Promise.all([
        tx.ledgerEntry.count({
          where: pg.cursor ? { ...where, seq: undefined } : where,
        }),
        tx.ledgerEntry.findMany({
          where,
          orderBy: { seq: 'desc' },
          skip: pg.cursor ? 0 : pg.skip,
          take: pg.limit + 1,
        }),
      ]);

      const hasMore = rawEntries.length > pg.limit;
      const entries = hasMore ? rawEntries.slice(0, pg.limit) : rawEntries;
      const nextCursor = hasMore && entries.length > 0 ? String(entries[entries.length - 1].seq) : null;
      const meta = buildPaginationMeta({
        page: pg.page,
        limit: pg.limit,
        total,
        nextCursor,
      });

      return {
        tenant_id: tenantId,
        count: total,
        items: entries,
        entries,
        ledger_entries: entries,
        meta,
      };
    });
  }

  async logAuditAction(authUser: AuthenticatedUser, body: Record<string, any>) {
    const res = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const entry = await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: String(body.entry_type || 'AUDIT_ACTION'),
        accountDebit: String(body.account_debit || 'التدقيق والرقابة'),
        accountCredit: String(body.account_credit || body.action || 'إجراء إداري'),
        amountSar: Number(body.amount_sar || 0),
        entityRef: String(body.entity_ref || crypto.randomUUID().slice(0, 8)),
        performer: authUser.fullName,
      });
      return { success: true, entry };
    });
    this.realtime.emit(authUser.tenantId, 'ledger.appended', {
      entry_id: res.entry.id,
      entry_type: res.entry.entry_type,
    });
    return res;
  }
}
