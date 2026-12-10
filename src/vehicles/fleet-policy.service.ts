import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../common/services/redis.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';

export interface InspectionAngleSchema {
  id: string;
  title: string;
  description: string;
}

export interface FleetPolicyDto {
  id: string;
  tenant_id: string;
  vehicle_type: string;
  overspeed_limit_kmh: number;
  maintenance_interval_km: number;
  warning_threshold_km: number;
  auto_block_overdue_km: number;
  max_accident_deduction_pct: number;
  daily_allowance_sar: number;
  required_safety_items: string[];
  inspection_schema: InspectionAngleSchema[];
  is_active: boolean;
}

export const DEFAULT_FLEET_POLICIES: Record<
  string,
  Omit<FleetPolicyDto, 'id' | 'tenant_id' | 'is_active'>
> = {
  MOTORCYCLE: {
    vehicle_type: 'MOTORCYCLE',
    overspeed_limit_kmh: 80,
    maintenance_interval_km: 2000,
    warning_threshold_km: 300,
    auto_block_overdue_km: 500,
    max_accident_deduction_pct: 25,
    daily_allowance_sar: 25.0,
    required_safety_items: [
      'خوذة حماية معتمدة',
      'سترة عاكسة',
      'قفازات مبطنة',
      'صندوق حفظ حراري مطابق للاشتراطات',
    ],
    inspection_schema: [
      {
        id: 'front',
        title: '1. الواجهة والمقود والعداد',
        description: 'صورة واضحة للمصابيح الأمامية والمرايا والمقود وقراءة العداد',
      },
      {
        id: 'rear',
        title: '2. الصندوق الحراري ولوحة الأرقام',
        description: 'صورة للصندوق الحراري المثبت وقفل الإغلاق واللوحة الخلفية',
      },
      {
        id: 'right',
        title: '3. الجانب الأيمن وحالة الإطار',
        description: 'سلامة الهيكل الأيمن والعادم والإطار والفرامل',
      },
      {
        id: 'left',
        title: '4. الجانب الأيسر والجنزير وتجهيزات السلامة',
        description: 'سلسلة الحركة والإطار الأمامي مع الخوذة والسترة العاكسة',
      },
    ],
  },
  CAR: {
    vehicle_type: 'CAR',
    overspeed_limit_kmh: 120,
    maintenance_interval_km: 10000,
    warning_threshold_km: 1000,
    auto_block_overdue_km: 500,
    max_accident_deduction_pct: 25,
    daily_allowance_sar: 60.0,
    required_safety_items: [
      'حقيبة إسعافات أولية',
      'طفاية حريق سارية',
      'مثلث تحذير عاكس',
    ],
    inspection_schema: [
      {
        id: 'front',
        title: '1. الواجهة واللوحة',
        description: 'صورة حية مباشرة للصدام الأمامي واللوحة',
      },
      {
        id: 'rear',
        title: '2. الجهة الخلفية',
        description: 'صورة واضحة للحقيبة الخلفية والمصابيح',
      },
      {
        id: 'right',
        title: '3. الجانب الأيمن',
        description: 'سلامة الأبواب وهيكل الجانب الأيمن',
      },
      {
        id: 'left',
        title: '4. الجانب الأيسر',
        description: 'سلامة الإطارات ومقابض الجانب الأيسر',
      },
    ],
  },
  VAN: {
    vehicle_type: 'VAN',
    overspeed_limit_kmh: 110,
    maintenance_interval_km: 10000,
    warning_threshold_km: 1000,
    auto_block_overdue_km: 500,
    max_accident_deduction_pct: 25,
    daily_allowance_sar: 75.0,
    required_safety_items: [
      'حقيبة إسعافات أولية',
      'طفاية حريق سارية',
      'مثلث تحذير عاكس',
      'قفل ومبرد مقصورة الشحن',
    ],
    inspection_schema: [
      {
        id: 'front',
        title: '1. الواجهة الأمامية واللوحة',
        description: 'الصدام والمصابيح والزجاج الأمامي واللوحة',
      },
      {
        id: 'rear',
        title: '2. أبواب الشحن الخلفية',
        description: 'سلامة الأبواب الخلفية وأقفال الحمولة',
      },
      {
        id: 'right',
        title: '3. الجانب الأيمن',
        description: 'هيكل الجانب الأيمن والأبواب المنزلقة',
      },
      {
        id: 'left',
        title: '4. الجانب الأيسر',
        description: 'هيكل الجانب الأيسر والإطارات',
      },
    ],
  },
};

const POLICY_CACHE_TTL_SECONDS = 3600;

@Injectable()
export class FleetPolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private cacheKey(tenantId: string): string {
    return `policy:${tenantId}`;
  }

  private normalizePolicy(row: any): FleetPolicyDto {
    const vType = String(row.vehicle_type || 'CAR').toUpperCase();
    const fallback = DEFAULT_FLEET_POLICIES[vType] || DEFAULT_FLEET_POLICIES.CAR;
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      vehicle_type: vType,
      overspeed_limit_kmh: Number(row.overspeed_limit_kmh ?? fallback.overspeed_limit_kmh),
      maintenance_interval_km: Number(row.maintenance_interval_km ?? fallback.maintenance_interval_km),
      warning_threshold_km: Number(row.warning_threshold_km ?? fallback.warning_threshold_km),
      auto_block_overdue_km: Number(row.auto_block_overdue_km ?? fallback.auto_block_overdue_km),
      max_accident_deduction_pct: Number(
        row.max_accident_deduction_pct ?? fallback.max_accident_deduction_pct,
      ),
      daily_allowance_sar: Number(row.daily_allowance_sar ?? fallback.daily_allowance_sar),
      required_safety_items: Array.isArray(row.required_safety_items)
        ? row.required_safety_items
        : fallback.required_safety_items,
      inspection_schema:
        Array.isArray(row.inspection_schema) && row.inspection_schema.length > 0
          ? row.inspection_schema
          : fallback.inspection_schema,
      is_active: row.is_active !== false,
    };
  }

  async ensureDefaultPoliciesTx(tx: any, tenantId: string) {
    const existing = await tx.fleetPolicy.findMany();
    const existingTypes = new Set(existing.map((p: any) => String(p.vehicle_type).toUpperCase()));
    for (const key of ['MOTORCYCLE', 'CAR', 'VAN']) {
      if (!existingTypes.has(key)) {
        const def = DEFAULT_FLEET_POLICIES[key];
        await tx.fleetPolicy.create({
          data: {
            tenant_id: tenantId,
            vehicle_type: def.vehicle_type,
            overspeed_limit_kmh: def.overspeed_limit_kmh,
            maintenance_interval_km: def.maintenance_interval_km,
            warning_threshold_km: def.warning_threshold_km,
            daily_allowance_sar: def.daily_allowance_sar,
            required_safety_items: def.required_safety_items,
            inspection_schema: def.inspection_schema as any,
            is_active: true,
          },
        });
      }
    }
  }

  async getPoliciesForTenant(tenantId: string): Promise<FleetPolicyDto[]> {
    const key = this.cacheKey(tenantId);
    const cached = await this.redis.get(key);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // fall through to DB
      }
    }

    const rows = await this.prisma.withTenant(tenantId, async (tx) => {
      await this.ensureDefaultPoliciesTx(tx, tenantId);
      return tx.fleetPolicy.findMany({ orderBy: { vehicle_type: 'asc' } });
    });

    const normalized = rows.map((r) => this.normalizePolicy(r));
    await this.redis.set(key, JSON.stringify(normalized), POLICY_CACHE_TTL_SECONDS);
    return normalized;
  }

  async getPolicyByType(tenantId: string, vehicleType: string): Promise<FleetPolicyDto> {
    const vType = String(vehicleType || 'CAR').trim().toUpperCase();
    const policies = await this.getPoliciesForTenant(tenantId);
    const match = policies.find((p) => p.vehicle_type === vType);
    if (match) return match;
    const def = DEFAULT_FLEET_POLICIES[vType] || DEFAULT_FLEET_POLICIES.CAR;
    return {
      id: `default-${vType}`,
      tenant_id: tenantId,
      ...def,
      is_active: true,
    };
  }

  async upsertPolicy(
    authUser: AuthenticatedUser,
    vehicleType: string,
    body: Record<string, any>,
  ) {
    const vType = String(vehicleType || '').trim().toUpperCase();
    if (!['CAR', 'MOTORCYCLE', 'VAN'].includes(vType)) {
      throw new NotFoundException('نوع المركبة غير مدعوم (المتاح: CAR, MOTORCYCLE, VAN)');
    }
    const def = DEFAULT_FLEET_POLICIES[vType];

    const updated = await this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.fleetPolicy.findUnique({
        where: { tenant_id_vehicle_type: { tenant_id: authUser.tenantId, vehicle_type: vType } },
      });

      const dataToSave = {
        overspeed_limit_kmh:
          body.overspeed_limit_kmh !== undefined
            ? Number(body.overspeed_limit_kmh)
            : existing?.overspeed_limit_kmh ?? def.overspeed_limit_kmh,
        maintenance_interval_km:
          body.maintenance_interval_km !== undefined
            ? Number(body.maintenance_interval_km)
            : existing?.maintenance_interval_km ?? def.maintenance_interval_km,
        warning_threshold_km:
          body.warning_threshold_km !== undefined
            ? Number(body.warning_threshold_km)
            : existing?.warning_threshold_km ?? def.warning_threshold_km,
        auto_block_overdue_km:
          body.auto_block_overdue_km !== undefined
            ? Number(body.auto_block_overdue_km)
            : existing?.auto_block_overdue_km ?? def.auto_block_overdue_km,
        max_accident_deduction_pct:
          body.max_accident_deduction_pct !== undefined
            ? Math.max(5, Math.min(50, Number(body.max_accident_deduction_pct)))
            : existing?.max_accident_deduction_pct ?? def.max_accident_deduction_pct,
        daily_allowance_sar:
          body.daily_allowance_sar !== undefined
            ? Number(body.daily_allowance_sar)
            : existing
              ? Number(existing.daily_allowance_sar)
              : def.daily_allowance_sar,
        required_safety_items: Array.isArray(body.required_safety_items)
          ? body.required_safety_items.map((x: any) => String(x).trim()).filter(Boolean)
          : existing?.required_safety_items ?? def.required_safety_items,
        inspection_schema:
          Array.isArray(body.inspection_schema) && body.inspection_schema.length > 0
            ? body.inspection_schema
            : (existing?.inspection_schema as any) ?? def.inspection_schema,
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : existing?.is_active ?? true,
      };

      const saved = await tx.fleetPolicy.upsert({
        where: { tenant_id_vehicle_type: { tenant_id: authUser.tenantId, vehicle_type: vType } },
        update: dataToSave,
        create: {
          tenant_id: authUser.tenantId,
          vehicle_type: vType,
          ...dataToSave,
        },
      });

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'FLEET_POLICY_UPDATED',
        accountDebit: 'سياسات الأسطول والامتثال (TGA)',
        accountCredit: `تحديث سياسة ${vType}: سرعة ${saved.overspeed_limit_kmh} كم/س • صيانة ${saved.maintenance_interval_km} كم • بدل ${Number(saved.daily_allowance_sar)} ر.س`,
        amountSar: Number(saved.daily_allowance_sar),
        entityRef: saved.id,
        performer: authUser.fullName,
      });

      return saved;
    });

    // Invalidate Redis cache immediately
    await this.redis.del(this.cacheKey(authUser.tenantId));
    return { success: true, policy: this.normalizePolicy(updated) };
  }
}
