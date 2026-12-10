import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';

@Injectable()
export class FleetEquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 50, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (pg.status) where.status = pg.status;
      if (query.equipment_type && query.equipment_type !== 'ALL') {
        where.equipment_type = String(query.equipment_type).toUpperCase();
      }
      if (query.hygiene_verified !== undefined && query.hygiene_verified !== '') {
        where.hygiene_verified = String(query.hygiene_verified) === 'true';
      }
      if (pg.search) {
        where.OR = [
          { serial_number: { contains: pg.search, mode: 'insensitive' } },
          { id: { contains: pg.search, mode: 'insensitive' } },
          { equipment_type: { contains: pg.search, mode: 'insensitive' } },
        ];
      }

      const [total, rows] = await Promise.all([
        tx.fleetEquipment.count({ where }),
        tx.fleetEquipment.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);

      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        tenant_id: tenantId,
        count: total,
        items: rows,
        equipment: rows,
        meta,
      };
    });
  }

  async create(authUser: AuthenticatedUser, body: Record<string, any>) {
    const serial = String(body.serial_number || '').trim();
    if (!serial) {
      throw new BadRequestException('الرقم التسلسلي للمعدة (serial_number) مطلوب');
    }
    const eqType = String(body.equipment_type || 'THERMAL_BOX').trim().toUpperCase();
    const id =
      String(body.id || '').trim() ||
      `EQP-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      try {
        const created = await tx.fleetEquipment.create({
          data: {
            id,
            tenant_id: authUser.tenantId,
            equipment_type: eqType,
            serial_number: serial,
            status: String(body.status || 'AVAILABLE').toUpperCase(),
            hygiene_verified: Boolean(body.hygiene_verified ?? false),
            specs: (body.specs && typeof body.specs === 'object' ? body.specs : {}) as any,
          },
        });
        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'EQUIPMENT_REGISTERED',
          accountDebit: 'عهدة الصناديق والمعدات',
          accountCredit: `إضافة معدة ${eqType} برقم تسلسلي ${serial}`,
          amountSar: 0,
          entityRef: created.id,
          performer: authUser.fullName,
        });
        return { success: true, equipment: created };
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException(`الرقم التسلسلي (${serial}) مسجل مسبقاً لدى شركتك`);
        }
        throw err;
      }
    });
  }

  async update(authUser: AuthenticatedUser, id: string, body: Record<string, any>) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.fleetEquipment.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المعدة غير موجودة');

      const updated = await tx.fleetEquipment.update({
        where: { id: cleanId },
        data: {
          ...(body.equipment_type ? { equipment_type: String(body.equipment_type).toUpperCase() } : {}),
          ...(body.status ? { status: String(body.status).toUpperCase() } : {}),
          ...(body.hygiene_verified !== undefined ? { hygiene_verified: Boolean(body.hygiene_verified) } : {}),
          ...(body.specs ? { specs: { ...((existing.specs as any) || {}), ...body.specs } } : {}),
        },
      });

      if (body.hygiene_verified !== undefined) {
        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'EQUIPMENT_HYGIENE_VERIFIED',
          accountDebit: 'التعقيم والامتثال الغذائي',
          accountCredit: `تحديث حالة تعقيم المعدة ${updated.serial_number}: ${updated.hygiene_verified ? 'معقمة ومعتمدة' : 'تحتاج تعقيم'}`,
          amountSar: 0,
          entityRef: updated.id,
          performer: authUser.fullName,
        });
      }

      return { success: true, equipment: updated };
    });
  }
}
