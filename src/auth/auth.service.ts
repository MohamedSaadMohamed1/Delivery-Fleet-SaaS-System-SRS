import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { Response } from 'express';
import { PrismaService } from '../database/prisma.service';
import {
  LoginDto,
  RegisterCompanyDto,
  SwitchTenantModeDto,
} from './dto/auth.dto';
import { AuthenticatedUser } from '../common/decorators/auth.decorators';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    const isSecureCookie = process.env.COOKIE_SECURE === 'true';
    // Clear legacy narrow-path refresh cookie so browsers never send duplicate cookies
    res.clearCookie('asateel_refresh_token', { path: '/api/auth' });

    res.cookie('asateel_access_token', accessToken, {
      httpOnly: true,
      secure: isSecureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 1000, // 1 hour
    });
    res.cookie('asateel_refresh_token', refreshToken, {
      httpOnly: true,
      secure: isSecureCookie,
      sameSite: 'lax',
      path: '/', // Root path so Next.js SSR middleware & all API routes see the active 30-day session!
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });
  }

  clearAuthCookies(res: Response) {
    res.clearCookie('asateel_access_token', { path: '/' });
    res.clearCookie('asateel_refresh_token', { path: '/' });
    res.clearCookie('asateel_refresh_token', { path: '/api/auth' });
  }

  private async issueSessionTokens(
    user: { id: string; email: string; tenant_id: string; role: string; full_name: string },
    res: Response,
  ) {
    const payload: AuthenticatedUser = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenant_id,
      role: user.role,
      fullName: user.full_name,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: (process.env.JWT_ACCESS_EXPIRES || '1h') as any,
    });

    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const tokenHash = this.hashToken(rawRefresh);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await this.prisma.withAuthBypass(async (tx) => {
      await tx.refreshToken.create({
        data: {
          id: `RT-${crypto.randomUUID()}`,
          user_id: user.id,
          tenant_id: user.tenant_id,
          token_hash: tokenHash,
          expires_at: expiresAt,
        },
      });
    });

    this.setAuthCookies(res, accessToken, rawRefresh);
    return { accessToken, refreshToken: rawRefresh };
  }

  private sanitizeUser(u: any) {
    if (!u) return null;
    const { password_hash, ...safe } = u;
    return safe;
  }

  async login(dto: LoginDto, res: Response) {
    const cleanEmail = dto.email.trim().toLowerCase();

    const record = await this.prisma.withAuthBypass(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email: cleanEmail },
        include: { tenant: true },
      });
      return user;
    });

    if (!record || !record.is_active || !record.tenant?.is_active) {
      throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    }

    const validPassword = await bcrypt.compare(dto.password, record.password_hash);
    if (!validPassword) {
      throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    }

    await this.prisma.withTenant(record.tenant_id, async (tx) => {
      await tx.user.update({
        where: { id: record.id },
        data: { last_login: new Date().toISOString() },
      });
    });

    const { accessToken } = await this.issueSessionTokens(record, res);
    return {
      success: true,
      token: accessToken,
      tenant: record.tenant,
      user: this.sanitizeUser(record),
    };
  }

  async registerCompany(dto: RegisterCompanyDto, res: Response) {
    const cleanEmail = dto.admin_email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const slugBase =
      (dto.slug_code || dto.company_name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)) ||
      'COMP';
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const newTenantId = `TENANT-${slugBase}-${suffix}`;
    const newUserId = `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const brandShort = (dto.brand_short || dto.company_name.split('(')[0]).trim();
    const crNumber =
      (dto.commercial_reg || '').trim() ||
      `1010${crypto.randomInt(100000, 999999)}`;

    const { tenant, user } = await this.prisma.withAuthBypass(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email: cleanEmail } });
      if (existing) {
        throw new ConflictException('البريد الإلكتروني مسجل مسبقاً — يرجى تسجيل الدخول');
      }

      const createdTenant = await tx.tenant.create({
        data: {
          id: newTenantId,
          company_name: dto.company_name.trim(),
          brand_short: brandShort,
          operating_mode: dto.operating_mode,
          subscription_tier: 'ENTERPRISE_UNLIMITED',
          commercial_reg: crNumber,
          tga_license: `TGA-${slugBase}-${new Date().getUTCFullYear()}-${suffix}`,
          wps_establishment_id: `700${crypto.randomInt(1000000, 9999999)}`,
          admin_name: dto.admin_name.trim(),
          admin_email: cleanEmail,
          is_active: true,
        },
      });

      const createdUser = await tx.user.create({
        data: {
          id: newUserId,
          tenant_id: newTenantId,
          full_name: dto.admin_name.trim(),
          email: cleanEmail,
          password_hash: passwordHash,
          role: 'SUPER_ADMIN',
          role_label: `المدير التنفيذي لنسخة ${brandShort}`,
          department: 'الإدارة العليا والعمليات اللوجستية',
          phone: dto.admin_phone || '',
          branch: 'المركز الرئيسي',
          last_login: new Date().toISOString(),
          actions_count: 1,
          security_clearance: 'المستوى الأول (صلاحية كاملة على نسخة الشركة)',
          permissions: [
            'إدارة الأسطول والسماسرة',
            'اعتماد مسيرات WPS',
            'تعديل نماذج العمولات',
            'التدقيق الجنائي للقيود',
          ],
          is_active: true,
          status_label: 'متصل الآن (نشط)',
        },
      });

      // Switch transaction context to the new tenant before writing to RLS-strict ledger_entries
      await tx.$executeRaw`SELECT set_config('app.current_tenant', ${newTenantId}, true)`;
      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: newTenantId,
        entryType: 'TENANT_WORKSPACE_PROVISIONED',
        accountDebit: `تأسيس نسخة الشركة المستقلة (${createdTenant.company_name})`,
        accountCredit: `نمط التشغيل المعتمد: ${dto.operating_mode}`,
        amountSar: 0,
        entityRef: newTenantId,
        performer: createdUser.full_name,
      });

      return { tenant: createdTenant, user: createdUser };
    });

    const { accessToken } = await this.issueSessionTokens(user, res);
    return {
      success: true,
      token: accessToken,
      tenant,
      user: this.sanitizeUser(user),
      message: `تم تأسيس مساحة العمل المعزولة لشركة (${tenant.company_name}) بنجاح.`,
    };
  }

  async refresh(rawRefreshToken: string | undefined, res: Response) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('انتهت صلاحية الجلسة — يرجى تسجيل الدخول مجدداً');
    }
    const tokenHash = this.hashToken(rawRefreshToken);

    const stored = await this.prisma.withAuthBypass(async (tx) => {
      const rt = await tx.refreshToken.findUnique({
        where: { token_hash: tokenHash },
        include: { user: { include: { tenant: true } } },
      });
      if (!rt || rt.expires_at < new Date()) {
        return null;
      }
      // Allow a 15-second grace window for concurrent multi-tab refreshes so parallel tabs never log each other out
      if (rt.revoked_at) {
        const revokedAgeMs = Date.now() - rt.revoked_at.getTime();
        if (revokedAgeMs > 15_000) {
          return null;
        }
        return rt;
      }
      await tx.refreshToken.update({
        where: { id: rt.id },
        data: { revoked_at: new Date() },
      });
      return rt;
    });

    if (!stored || !stored.user || !stored.user.is_active) {
      this.clearAuthCookies(res);
      throw new UnauthorizedException('رمز التحديث غير صالح أو منتهي الصلاحية');
    }

    const { accessToken } = await this.issueSessionTokens(stored.user, res);
    return {
      success: true,
      token: accessToken,
      tenant: stored.user.tenant,
      user: this.sanitizeUser(stored.user),
    };
  }

  async logout(rawRefreshToken: string | undefined, res: Response) {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await this.prisma.withAuthBypass(async (tx) => {
        await tx.refreshToken.updateMany({
          where: { token_hash: tokenHash, revoked_at: null },
          data: { revoked_at: new Date() },
        });
      });
    }
    this.clearAuthCookies(res);
    return { success: true, message: 'تم تسجيل الخروج بأمان وإلغاء الجلسة' };
  }

  async getMe(authUser: AuthenticatedUser) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const [tenant, user] = await Promise.all([
        tx.tenant.findUnique({ where: { id: authUser.tenantId } }),
        tx.user.findUnique({ where: { id: authUser.sub } }),
      ]);
      if (!tenant || !user) {
        throw new UnauthorizedException('الجلسة لم تعد صالحة');
      }
      return { tenant, user: this.sanitizeUser(user) };
    });
  }

  async switchTenantMode(authUser: AuthenticatedUser, dto: SwitchTenantModeDto) {
    return this.prisma.withTenant(authUser.tenantId, async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: authUser.tenantId },
        data: { operating_mode: dto.operating_mode },
      });

      await this.prisma.appendImmutableLedgerEntryTx(tx, {
        tenantId: authUser.tenantId,
        entryType: 'OPERATING_MODE_SWITCH',
        accountDebit: `تغيير نمط تشغيل (${updated.company_name})`,
        accountCredit: `النمط الجديد: ${dto.operating_mode}`,
        amountSar: 0,
        entityRef: updated.id,
        performer: authUser.fullName,
      });

      return { success: true, tenant: updated };
    });
  }
}
