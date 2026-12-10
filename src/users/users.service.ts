import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private sanitize(u: any) {
    const { password_hash, ...safe } = u;
    return safe;
  }

  async findAll(tenantId: string, query: Record<string, any> = {}) {
    const pg = parsePaginationQuery(query, 20, 100);
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: any = {};
      if (query.role && query.role !== 'ALL') where.role = String(query.role);
      if (pg.search) {
        where.OR = [
          { full_name: { contains: pg.search, mode: 'insensitive' } },
          { email: { contains: pg.search, mode: 'insensitive' } },
          { department: { contains: pg.search, mode: 'insensitive' } },
          { role: { contains: pg.search, mode: 'insensitive' } },
        ];
      }
      const [total, users] = await Promise.all([
        tx.user.count({ where }),
        tx.user.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: pg.skip,
          take: pg.limit,
        }),
      ]);
      const sanitized = users.map((u) => this.sanitize(u));
      const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
      return {
        framework: 'NestJS Enterprise Engine (PostgreSQL RLS)',
        tenant_id: tenantId,
        count: total,
        items: sanitized,
        users: sanitized,
        meta,
      };
    });
  }

  async findOne(tenantId: string, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(tenantId, async (tx) => {
      const user = await tx.user.findFirst({
        where: {
          OR: [
            { id: { equals: cleanId, mode: 'insensitive' } },
            { full_name: { contains: cleanId, mode: 'insensitive' } },
          ],
        },
      });
      if (!user) throw new NotFoundException('المستخدم غير موجود');
      return { tenant_id: tenantId, user: this.sanitize(user) };
    });
  }

  async create(authUser: AuthenticatedUser, dto: CreateUserDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const rawPass = dto.password || crypto.randomBytes(12).toString('base64url');
    const passwordHash = await bcrypt.hash(rawPass, 12);
    const newId = `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      try {
        const created = await tx.user.create({
          data: {
            id: newId,
            tenant_id: authUser.tenantId,
            full_name: dto.full_name.trim(),
            email: cleanEmail,
            password_hash: passwordHash,
            role: dto.role || 'FLEET_SUPERVISOR',
            role_label: dto.role_label || 'مشرف عمليات وتشغيل',
            department: dto.department || 'إدارة العمليات المركزية',
            branch: dto.branch || 'المركز الرئيسي',
            phone: dto.phone || '',
            national_id: dto.national_id || '',
            permissions: dto.permissions || ['DRIVERS_VIEW', 'TELEMETRY_VIEW'],
            is_active: true,
            status_label: 'نشط - على رأس العمل',
          },
        });

        await this.prisma.appendImmutableLedgerEntryTx(tx, {
          tenantId: authUser.tenantId,
          entryType: 'RBAC_USER_CREATED',
          accountDebit: 'إدارة أمن المعلومات (IAM)',
          accountCredit: `إنشاء مستخدم جديد: ${created.full_name} (#${created.id})`,
          amountSar: 0,
          entityRef: created.id,
          performer: authUser.fullName,
        });

        return { success: true, user: this.sanitize(created) };
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException('البريد الإلكتروني مستخدم مسبقاً');
        }
        throw err;
      }
    });
  }

  async update(authUser: AuthenticatedUser, id: string, dto: UpdateUserDto) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.user.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المستخدم غير موجود');

      const updated = await tx.user.update({
        where: { id: cleanId },
        data: {
          ...(dto.full_name ? { full_name: dto.full_name.trim() } : {}),
          ...(dto.role ? { role: dto.role } : {}),
          ...(dto.role_label ? { role_label: dto.role_label } : {}),
          ...(dto.department ? { department: dto.department } : {}),
          ...(dto.branch ? { branch: dto.branch } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
          ...(dto.permissions ? { permissions: dto.permissions } : {}),
        },
      });

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'RBAC_PERMISSIONS_UPDATED',
        accountDebit: `تحديث صلاحيات المستخدم (${updated.full_name})`,
        accountCredit: `الدور: ${updated.role}`,
        amountSar: 0,
        entityRef: updated.id,
        performer: authUser.fullName,
      });

      return { success: true, user: this.sanitize(updated) };
    });
  }

  async remove(authUser: AuthenticatedUser, id: string) {
    const cleanId = decodeURIComponent(id).replace(/^#/, '');
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const existing = await tx.user.findUnique({ where: { id: cleanId } });
      if (!existing) throw new NotFoundException('المستخدم غير موجود');
      await tx.user.delete({ where: { id: cleanId } });
      return { success: true, removed: this.sanitize(existing) };
    });
  }
}
