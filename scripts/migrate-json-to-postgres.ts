import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

async function main() {
  const adminUrl = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
  if (!adminUrl) {
    throw new Error('DATABASE_ADMIN_URL or DATABASE_URL must be set');
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: adminUrl } },
  });

  const jsonPath = path.resolve(process.cwd(), 'data', 'asateel_db.json');
  if (!fs.existsSync(jsonPath)) {
    console.log('[MIGRATE] No data/asateel_db.json found — skipping JSON migration.');
    await prisma.$disconnect();
    return;
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  const defaultPassword = process.env.MIGRATION_DEFAULT_PASSWORD || 'Kity@2026!';
  const defaultHash = await bcrypt.hash(defaultPassword, 12);

  console.log('====================================================================');
  console.log('Asateel ERP — Safe Idempotent JSON -> PostgreSQL 16 Migration');
  console.log('====================================================================');

  // 1. Migrate Tenants
  const tenants = Array.isArray(raw.tenants) ? raw.tenants : [];
  for (const t of tenants) {
    await prisma.tenant.upsert({
      where: { id: t.id },
      update: {
        company_name: t.company_name,
        brand_short: t.brand_short || t.company_name,
        operating_mode: t.operating_mode || 'HYBRID',
        subscription_tier: t.subscription_tier || 'ENTERPRISE_UNLIMITED',
        commercial_reg: t.commercial_reg || null,
        tga_license: t.tga_license || null,
        wps_establishment_id: t.wps_establishment_id || null,
        admin_name: t.admin_name || null,
        admin_email: t.admin_email ? String(t.admin_email).toLowerCase().trim() : null,
        is_active: t.is_active !== false,
      },
      create: {
        id: t.id,
        company_name: t.company_name,
        brand_short: t.brand_short || t.company_name,
        operating_mode: t.operating_mode || 'HYBRID',
        subscription_tier: t.subscription_tier || 'ENTERPRISE_UNLIMITED',
        commercial_reg: t.commercial_reg || null,
        tga_license: t.tga_license || null,
        wps_establishment_id: t.wps_establishment_id || null,
        admin_name: t.admin_name || null,
        admin_email: t.admin_email ? String(t.admin_email).toLowerCase().trim() : null,
        is_active: t.is_active !== false,
        created_at: t.created_at ? new Date(t.created_at) : new Date(),
      },
    });
  }
  console.log(`[OK] Migrated ${tenants.length} tenant(s)`);

  // 2. Migrate Users (generate initial bcrypt password_hash so kity@gmail.com retains login access)
  const users = Array.isArray(raw.users) ? raw.users : [];
  for (const u of users) {
    const email = (u.email || `admin@${String(u.tenant_id).toLowerCase()}.sa`).toLowerCase().trim();
    const passwordHash =
      u.password_hash && String(u.password_hash).startsWith('$2')
        ? u.password_hash
        : defaultHash;

    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        full_name: u.full_name || 'مدير النظام',
        email,
        role: u.role || 'SUPER_ADMIN',
        role_label: u.role_label || null,
        department: u.department || null,
        phone: u.phone || '',
        branch: u.branch || null,
        permissions: u.permissions || [],
        is_active: u.is_active !== false,
      },
      create: {
        id: u.id,
        tenant_id: u.tenant_id,
        full_name: u.full_name || 'مدير النظام',
        email,
        password_hash: passwordHash,
        national_id: u.national_id || '',
        role: u.role || 'SUPER_ADMIN',
        role_label: u.role_label || null,
        department: u.department || null,
        phone: u.phone || '',
        branch: u.branch || null,
        last_login: u.last_login || null,
        actions_count: Number(u.actions_count || 0),
        security_clearance: u.security_clearance || null,
        permissions: u.permissions || [],
        is_active: u.is_active !== false,
        status_label: u.status_label || 'نشط',
      },
    });
  }
  console.log(`[OK] Migrated ${users.length} user(s) with bcrypt password hashes`);

  // 3. Migrate Drivers (preserve every single extra field inside extra_data)
  const drivers = Array.isArray(raw.drivers) ? raw.drivers : [];
  for (const d of drivers) {
    const {
      id,
      tenant_id,
      full_name,
      nationality,
      national_id_iqama,
      phone,
      iqama_image_key,
      iqama_expiry_date,
      license_image_key,
      license_expiry_date,
      tga_card_number,
      sponsorship_type,
      scheme_type,
      base_salary,
      monthly_target_orders,
      iban,
      assigned_partner_id,
      assigned_partner_name,
      assigned_vehicle_id,
      assigned_vehicle_plate,
      wallet_balance,
      compliance_status,
      status,
      status_label,
      ...rest
    } = d;

    await prisma.driver.upsert({
      where: { id },
      update: {
        full_name: full_name || d.name || 'سائق',
        nationality: nationality || 'سعودي',
        phone: phone || '',
        iqama_expiry_date: iqama_expiry_date || null,
        license_expiry_date: license_expiry_date || null,
        extra_data: rest,
      },
      create: {
        id,
        tenant_id,
        full_name: full_name || d.name || 'سائق',
        nationality: nationality || 'سعودي',
        national_id_iqama: String(national_id_iqama || id),
        phone: phone || '',
        iqama_image_key: iqama_image_key || null,
        iqama_expiry_date: iqama_expiry_date || null,
        license_image_key: license_image_key || null,
        license_expiry_date: license_expiry_date || null,
        tga_card_number: tga_card_number || null,
        sponsorship_type: sponsorship_type || null,
        scheme_type: scheme_type || 'FIXED_PLUS_TIERED_BONUS',
        base_salary: Number(base_salary || 0),
        monthly_target_orders: Number(monthly_target_orders || 0),
        iban: iban || null,
        assigned_partner_id: assigned_partner_id || '',
        assigned_partner_name: assigned_partner_name || '',
        assigned_vehicle_id: assigned_vehicle_id || '',
        assigned_vehicle_plate: assigned_vehicle_plate || 'غير معينة',
        wallet_balance: Number(wallet_balance || 0),
        compliance_status: compliance_status || 'COMPLIANT',
        status: status || 'ACTIVE',
        status_label: status_label || 'نشط ميدانياً',
        extra_data: rest,
      },
    });
  }
  console.log(`[OK] Migrated ${drivers.length} driver(s)`);

  // 4. Migrate Ledger Entries in exact chronological order (oldest -> newest) so seq preserves SHA-256 chain
  const ledger = Array.isArray(raw.ledger_entries) ? [...raw.ledger_entries] : [];
  ledger.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
  for (const le of ledger) {
    await prisma.ledgerEntry.upsert({
      where: { id: le.id },
      update: {},
      create: {
        id: le.id,
        tenant_id: le.tenant_id,
        timestamp: le.timestamp ? new Date(le.timestamp) : new Date(),
        entry_type: le.entry_type || 'SYSTEM_EVENT',
        account_debit: le.account_debit || '',
        account_credit: le.account_credit || '',
        amount_sar: Number(le.amount_sar || 0),
        entity_ref: le.entity_ref || '',
        performer: le.performer || 'Asateel Core',
        prev_hash: le.prev_hash || '0'.repeat(64),
        sha256_hash: le.sha256_hash || '0'.repeat(64),
        immutable_verified: le.immutable_verified !== false,
      },
    });
  }
  console.log(`[OK] Migrated ${ledger.length} immutable ledger entr(y/ies)`);

  // Final verification counts
  const counts = {
    tenants: await prisma.tenant.count(),
    users: await prisma.user.count(),
    drivers: await prisma.driver.count(),
    ledger: await prisma.ledgerEntry.count(),
  };
  console.log('[VERIFY] PostgreSQL Record Counts:', JSON.stringify(counts));
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('[MIGRATE ERROR]', err);
  process.exit(1);
});
