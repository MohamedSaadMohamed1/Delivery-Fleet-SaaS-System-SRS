/**
 * Asateel Fleet ERP — Idempotent Realistic Test Data Seeder
 * Populates PostgreSQL 16 (with FORCE RLS) + MinIO Private S3 for company `كيتي` (TENANT-COMP-793)
 * Preserves all 10 existing migrated drivers and seals every financial/fleet action in the SHA-256 ledger.
 *
 * Run via: npm run seed:test
 */
import 'dotenv/config';
import * as crypto from 'crypto';
import * as zlib from 'zlib';
import { PrismaClient } from '@prisma/client';
import { S3Client, PutObjectCommand, CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';

const TENANT_ID = 'TENANT-COMP-793';

// Allow running from host against Docker PostgreSQL (:5444) and Docker MinIO (:9044)
const dbUrl =
  process.env.SEED_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://asateel_admin:AsateelAdmin2026!@localhost:5444/asateel_erp?schema=public';

const prisma = new PrismaClient({
  datasources: { db: { url: dbUrl } },
});

const s3Endpoint = process.env.SEED_S3_ENDPOINT || 'http://localhost:9044';
const s3Bucket = process.env.S3_BUCKET || 'asateel-private-docs';
const s3 = new S3Client({
  region: process.env.S3_REGION || 'us-east-1',
  endpoint: s3Endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || 'asateel_minio_admin',
    secretAccessKey: process.env.S3_SECRET_KEY || 'AsateelMinio2026!Secret',
  },
});

function daysFromToday(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Generate a valid minimal crisp PNG image buffer (solid colored badge card) passing Magic-Byte validation */
function makeSolidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  // Using zlib (built-in Node) to create a valid 24-bit RGB PNG
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return (c ^ 0xffffffff) >>> 0;
  };

  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crcBuf]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowLen = 1 + width * 3;
  const raw = Buffer.alloc(rowLen * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowLen;
    raw[rowStart] = 0; // filter none
    const isBand = y >= 18 && y <= 38;
    const isCardLine = y >= 56 && y <= 62;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      if (isBand) {
        raw[px] = Math.max(0, r - 35);
        raw[px + 1] = Math.max(0, g - 35);
        raw[px + 2] = Math.max(0, b - 25);
      } else if (isCardLine && x >= 20 && x <= width - 40) {
        raw[px] = 245;
        raw[px + 1] = 247;
        raw[px + 2] = 252;
      } else {
        raw[px] = r;
        raw[px + 1] = g;
        raw[px + 2] = b;
      }
    }
  }

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeValidContractPdf(lines: string[]): Buffer {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const textOps = lines
    .map((line, idx) => `BT /F1 ${idx === 0 ? 15 : 11} Tf 50 ${760 - idx * 24} Td (${esc(line)}) Tj ET`)
    .join('\n');
  const stream = `${textOps}\n`;
  const objs: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

async function ensureBucketAndUpload(key: string, buf: Buffer, contentType = 'image/png') {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: s3Bucket }));
  } catch {
    await s3.send(new CreateBucketCommand({ Bucket: s3Bucket })).catch(() => {});
  }
  await s3.send(
    new PutObjectCommand({
      Bucket: s3Bucket,
      Key: key,
      Body: buf,
      ContentType: contentType,
    }),
  );
}

async function appendLedger(
  tx: any,
  entryType: string,
  accountDebit: string,
  accountCredit: string,
  amountSar: number,
  entityRef: string,
  performer: string,
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${TENANT_ID}))`;
  const existing = await tx.ledgerEntry.findFirst({
    where: { tenant_id: TENANT_ID, entity_ref: entityRef, entry_type: entryType },
  });
  if (existing) return existing;

  const latest = await tx.$queryRaw<Array<{ sha256_hash: string }>>`
    SELECT sha256_hash FROM "ledger_entries"
    WHERE tenant_id = ${TENANT_ID}
    ORDER BY seq DESC
    LIMIT 1
    FOR UPDATE
  `;
  const prevHash = latest[0]?.sha256_hash || 'GENESIS_00000000000000000000000000000000';
  const id = `LDG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date();
  const payload = JSON.stringify({
    id,
    tenantId: TENANT_ID,
    timestamp: now.toISOString(),
    entryType,
    accountDebit,
    accountCredit,
    amountSar,
    entityRef,
    performer,
    prevHash,
  });
  const sha256Hash = crypto.createHash('sha256').update(payload).digest('hex');

  return tx.ledgerEntry.create({
    data: {
      id,
      tenant_id: TENANT_ID,
      timestamp: now,
      entry_type: entryType,
      account_debit: accountDebit,
      account_credit: accountCredit,
      amount_sar: amountSar,
      entity_ref: entityRef,
      performer,
      prev_hash: prevHash,
      sha256_hash: sha256Hash,
      immutable_verified: true,
    },
  });
}

async function main() {
  console.log('=== Asateel Database Seeder (PostgreSQL 16 + MinIO S3) ===');

  // 1. Upload realistic sample Iqama & License PNG images to private MinIO S3
  const docPairs = [
    { driverId: 'DRV-4905', iqamaRgb: [37, 99, 235], licenseRgb: [16, 185, 129] },
    { driverId: 'DRV-1363', iqamaRgb: [124, 58, 237], licenseRgb: [14, 165, 233] },
    { driverId: 'DRV-6077', iqamaRgb: [79, 70, 229], licenseRgb: [217, 119, 6] },
    { driverId: 'DRV-8636', iqamaRgb: [15, 118, 110], licenseRgb: [37, 99, 235] },
  ];

  const uploadedKeys: Record<string, { iqama: string; license: string }> = {};
  for (const dp of docPairs) {
    const iqamaKey = `tenants/${TENANT_ID}/driver-docs/${dp.driverId}_iqama_seed.png`;
    const licenseKey = `tenants/${TENANT_ID}/driver-docs/${dp.driverId}_license_seed.png`;
    await ensureBucketAndUpload(iqamaKey, makeSolidPng(280, 160, dp.iqamaRgb[0], dp.iqamaRgb[1], dp.iqamaRgb[2]));
    await ensureBucketAndUpload(licenseKey, makeSolidPng(280, 160, dp.licenseRgb[0], dp.licenseRgb[1], dp.licenseRgb[2]));
    uploadedKeys[dp.driverId] = { iqama: iqamaKey, license: licenseKey };
  }
  console.log(`[S3] Uploaded ${docPairs.length * 2} private document images to MinIO (${s3Bucket}).`);

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_tenant', ${TENANT_ID}, true)`;

    const tenant = await tx.tenant.findUnique({ where: { id: TENANT_ID } });
    if (!tenant) {
      throw new Error(`Tenant ${TENANT_ID} not found! Run migration first.`);
    }

    // 2. Delivery Partners / Fleet Sectors
    const partners = [
      {
        id: 'PRT-KITY-01',
        name: 'أسطول خاص — شمال ووسط الرياض',
        entity_kind: 'DIRECT_SECTOR',
        status: 'ACTIVE',
        extra_data: {
          city: 'الرياض',
          sla_target: 98.5,
          drivers_assigned: 4,
          commercial_reg: '1010793001',
          webhook_status: 'CONNECTED',
        },
      },
      {
        id: 'PRT-KITY-02',
        name: 'أسطول خاص — جدة والمنطقة الغربية',
        entity_kind: 'DIRECT_SECTOR',
        status: 'ACTIVE',
        extra_data: {
          city: 'جدة',
          sla_target: 97.8,
          drivers_assigned: 3,
          commercial_reg: '4030793002',
          webhook_status: 'CONNECTED',
        },
      },
      {
        id: 'PRT-KITY-03',
        name: 'أسطول خاص — الدمام والخبر',
        entity_kind: 'DIRECT_SECTOR',
        status: 'ACTIVE',
        extra_data: {
          city: 'الدمام',
          sla_target: 99.1,
          drivers_assigned: 3,
          commercial_reg: '2050793003',
          webhook_status: 'CONNECTED',
        },
      },
    ];

    for (const p of partners) {
      await tx.deliveryPartner.upsert({
        where: { id: p.id },
        update: { name: p.name, entity_kind: p.entity_kind, status: p.status, extra_data: p.extra_data },
        create: { id: p.id, tenant_id: TENANT_ID, ...p },
      });
    }
    console.log(`[DB] Seeded ${partners.length} fleet sectors/partners.`);

    // 3. Partner Contracts & Pricing Rate Cards
    const contracts = [
      {
        id: 'CNT-KITY-01',
        partner_id: 'PRT-KITY-01',
        title: 'لائحة تسعير وحوافز قطاع الرياض 2026',
        status: 'ACTIVE',
        extra_data: {
          partner_name: 'أسطول خاص — شمال ووسط الرياض',
          start_date: daysFromToday(-45),
          end_date: daysFromToday(320),
          base_order_rate_sar: 18,
          surge_bonus_sar: 6,
          monthly_target: 350,
          tier1_bonus_sar: 300,
          tier2_bonus_sar: 450,
          tier3_bonus_sar: 650,
          sla_target_minutes: 35,
        },
      },
      {
        id: 'CNT-KITY-02',
        partner_id: 'PRT-KITY-02',
        title: 'لائحة تسعير وحوافز قطاع جدة والمنطقة الغربية 2026',
        status: 'ACTIVE',
        extra_data: {
          partner_name: 'أسطول خاص — جدة والمنطقة الغربية',
          start_date: daysFromToday(-30),
          end_date: daysFromToday(25), // قارب على الانتهاء لاختبار التنبيه
          base_order_rate_sar: 17,
          surge_bonus_sar: 5,
          monthly_target: 340,
          tier1_bonus_sar: 250,
          tier2_bonus_sar: 400,
          tier3_bonus_sar: 600,
          sla_target_minutes: 35,
        },
      },
      {
        id: 'CNT-KITY-03',
        partner_id: 'PRT-KITY-03',
        title: 'لائحة تسعير وحوافز قطاع الدمام والخبر 2026',
        status: 'ACTIVE',
        extra_data: {
          partner_name: 'أسطول خاص — الدمام والخبر',
          start_date: daysFromToday(-20),
          end_date: daysFromToday(180),
          base_order_rate_sar: 16.5,
          surge_bonus_sar: 5,
          monthly_target: 330,
          tier1_bonus_sar: 250,
          tier2_bonus_sar: 400,
          tier3_bonus_sar: 550,
          sla_target_minutes: 35,
        },
      },
    ];

    for (const c of contracts) {
      await tx.partnerContract.upsert({
        where: { id: c.id },
        update: { title: c.title, status: c.status, extra_data: c.extra_data },
        create: { id: c.id, tenant_id: TENANT_ID, ...c },
      });
    }
    console.log(`[DB] Seeded ${contracts.length} pricing contracts.`);

    // 4. Registered Fleet Vehicles (5 real vehicles for كيتي)
    const vehicles = [
      {
        id: 'CAR-KITY-101',
        plate_number: '4510 ك ت ي',
        model: 'تويوتا يارس سيدان 2025',
        year: 2025,
        vin: 'JTDKW3D35S0451001',
        status: 'AVAILABLE',
        assigned_driver_id: null,
        odometer_km: 18400,
        maintenance_interval_km: 10000,
        next_service_odometer_km: 20000,
        extra_data: { fuel_level_pct: 95, insurance_expiry: daysFromToday(260), istimara_expiry: daysFromToday(310), color: 'أبيض لؤلؤي' },
      },
      {
        id: 'CAR-KITY-102',
        plate_number: '8821 ر ح م',
        model: 'هيونداي أكسنت 2025',
        year: 2025,
        vin: 'KMHCT41B9SU882102',
        status: 'AVAILABLE',
        assigned_driver_id: null,
        odometer_km: 12150,
        maintenance_interval_km: 10000,
        next_service_odometer_km: 20000,
        extra_data: { fuel_level_pct: 88, insurance_expiry: daysFromToday(210), istimara_expiry: daysFromToday(290), color: 'فضي معدني' },
      },
      {
        id: 'CAR-KITY-103',
        plate_number: '3309 س ع د',
        model: 'كيا بيجاس 2024',
        year: 2024,
        vin: 'LJDAA22E4R0330903',
        status: 'IN_USE',
        assigned_driver_id: 'DRV-1363',
        odometer_km: 41200,
        maintenance_interval_km: 10000,
        next_service_odometer_km: 50000,
        extra_data: {
          fuel_level_pct: 78,
          assigned_driver_id: 'DRV-1363',
          assigned_driver_name: 'يوسف محمود السيد',
          insurance_expiry: daysFromToday(180),
          istimara_expiry: daysFromToday(240),
          color: 'أبيض',
        },
      },
      {
        id: 'CAR-KITY-104',
        plate_number: '6174 ن ج د',
        model: 'سوزوكي ديزاير 2024',
        year: 2024,
        vin: 'MA3EJKD1SR0617404',
        status: 'IN_USE',
        assigned_driver_id: 'DRV-6077',
        odometer_km: 35890,
        maintenance_interval_km: 10000,
        next_service_odometer_km: 40000,
        extra_data: {
          fuel_level_pct: 64,
          assigned_driver_id: 'DRV-6077',
          assigned_driver_name: 'ناصر بن سعيد الغامدي',
          insurance_expiry: daysFromToday(145),
          istimara_expiry: daysFromToday(195),
          color: 'رمادي',
        },
      },
      {
        id: 'CAR-KITY-105',
        plate_number: '9042 خ ب ر',
        model: 'تويوتا كورولا 2024',
        year: 2024,
        vin: 'JTDBR32E8R0904205',
        status: 'MAINTENANCE',
        assigned_driver_id: null,
        odometer_km: 64500,
        maintenance_interval_km: 10000,
        next_service_odometer_km: 70000,
        extra_data: {
          fuel_level_pct: 50,
          maintenance_note: 'صيانة دورية 60,000 كم + تغيير إطارات',
          insurance_expiry: daysFromToday(300),
          istimara_expiry: daysFromToday(330),
          color: 'أبيض',
        },
      },
    ];

    for (const v of vehicles) {
      await tx.vehicle.upsert({
        where: { id: v.id },
        update: {
          plate_number: v.plate_number,
          model: v.model,
          year: v.year,
          vin: v.vin,
          status: v.status,
          assigned_driver_id: v.assigned_driver_id,
          odometer_km: v.odometer_km,
          maintenance_interval_km: v.maintenance_interval_km,
          next_service_odometer_km: v.next_service_odometer_km,
          extra_data: v.extra_data,
        },
        create: { id: v.id, tenant_id: TENANT_ID, ...v },
      });
    }
    console.log(`[DB] Seeded ${vehicles.length} registered fleet vehicles.`);

    // 5. Enrich Existing 10 Real Drivers of كيتي (NO deletion, NO duplication)
    const nowIso = new Date().toISOString();
    const driverEnrichments: Record<string, any> = {
      'DRV-4905': {
        iqama_expiry_date: daysFromToday(290),
        license_expiry_date: daysFromToday(340),
        base_salary: 3800,
        monthly_target_orders: 350,
        iban: 'SA4480000123608010490501',
        assigned_partner_id: 'PRT-KITY-01',
        assigned_partner_name: 'أسطول خاص — شمال ووسط الرياض',
        assigned_vehicle_id: null,
        assigned_vehicle_plate: 'غير معينة',
        extra_data: {
          bank_name: 'مصرف الراجحي',
          today_orders: 12,
          current_month_orders: 286,
          sla_rate: 99.4,
          rating: 4.9,
          telemetry_online: true,
          in_trip: false,
          active_custody: false,
          assigned_vehicle_model: null,
          lat: 24.7642,
          lng: 46.6789,
          speed_kmh: 0,
          battery_pct: 91,
          current_area: 'الرياض — حي النخيل (جاهز للاستلام)',
          last_seen: nowIso,
        },
      },
      'DRV-1363': {
        iqama_expiry_date: daysFromToday(18), // WARNING FR-2.3 alert (<30d)
        license_expiry_date: daysFromToday(210),
        base_salary: 3600,
        monthly_target_orders: 340,
        iban: 'SA5510000012345678136302',
        assigned_partner_id: 'PRT-KITY-03',
        assigned_partner_name: 'أسطول خاص — الدمام والخبر',
        assigned_vehicle_id: 'CAR-KITY-103',
        assigned_vehicle_plate: '3309 س ع د',
        extra_data: {
          bank_name: 'البنك الأهلي السعودي',
          today_orders: 15,
          current_month_orders: 312,
          sla_rate: 98.8,
          rating: 4.8,
          telemetry_online: true,
          in_trip: true,
          active_custody: true,
          assigned_vehicle_model: 'كيا بيجاس 2024',
          lat: 26.4207,
          lng: 50.0888,
          speed_kmh: 48,
          battery_pct: 82,
          current_area: 'الدمام — طريق الملك فهد',
          last_seen: nowIso,
        },
      },
      'DRV-6077': {
        iqama_expiry_date: daysFromToday(180),
        license_expiry_date: daysFromToday(5), // CRITICAL FR-2.3 alert (<=7d)
        base_salary: 3700,
        monthly_target_orders: 340,
        iban: 'SA2280000987654321607703',
        assigned_partner_id: 'PRT-KITY-02',
        assigned_partner_name: 'أسطول خاص — جدة والمنطقة الغربية',
        assigned_vehicle_id: 'CAR-KITY-104',
        assigned_vehicle_plate: '6174 ن ج د',
        extra_data: {
          bank_name: 'مصرف الراجحي',
          today_orders: 11,
          current_month_orders: 268,
          sla_rate: 99.1,
          rating: 4.9,
          telemetry_online: true,
          in_trip: true,
          active_custody: true,
          assigned_vehicle_model: 'سوزوكي ديزاير 2024',
          lat: 21.5433,
          lng: 39.1728,
          speed_kmh: 62,
          battery_pct: 71,
          current_area: 'جدة — طريق الملك عبدالعزيز',
          last_seen: nowIso,
        },
      },
      'DRV-8636': {
        iqama_expiry_date: daysFromToday(155),
        license_expiry_date: daysFromToday(220),
        base_salary: 3400,
        monthly_target_orders: 340,
        iban: 'SA3320000112233445863604',
        assigned_partner_id: 'PRT-KITY-02',
        assigned_partner_name: 'أسطول خاص — جدة والمنطقة الغربية',
        extra_data: {
          bank_name: 'بنك الرياض',
          today_orders: 8,
          current_month_orders: 215,
          sla_rate: 97.5,
          rating: 4.7,
          telemetry_online: true,
          in_trip: false,
          active_custody: false,
          lat: 21.4858,
          lng: 39.1925,
          speed_kmh: 0,
          battery_pct: 19, // Low battery filter demo!
          current_area: 'جدة — حي الشاطئ',
          last_seen: nowIso,
        },
      },
    };

    const existingDrivers = await tx.driver.findMany({ orderBy: { created_at: 'desc' } });
    for (let i = 0; i < existingDrivers.length; i++) {
      const d = existingDrivers[i];
      const spec = driverEnrichments[d.id];
      const keys = uploadedKeys[d.id];
      const curExtra = (d.extra_data as Record<string, any>) || {};

      if (spec) {
        await tx.driver.update({
          where: { id: d.id },
          data: {
            iqama_expiry_date: spec.iqama_expiry_date,
            license_expiry_date: spec.license_expiry_date,
            ...(keys ? { iqama_image_key: keys.iqama, license_image_key: keys.license } : {}),
            base_salary: spec.base_salary,
            monthly_target_orders: spec.monthly_target_orders,
            iban: spec.iban,
            assigned_partner_id: spec.assigned_partner_id,
            assigned_partner_name: spec.assigned_partner_name,
            ...(spec.assigned_vehicle_id !== undefined ? { assigned_vehicle_id: spec.assigned_vehicle_id } : {}),
            ...(spec.assigned_vehicle_plate !== undefined ? { assigned_vehicle_plate: spec.assigned_vehicle_plate } : {}),
            extra_data: { ...curExtra, ...spec.extra_data },
          },
        });
      } else {
        await tx.driver.update({
          where: { id: d.id },
          data: {
            iqama_expiry_date: d.iqama_expiry_date || daysFromToday(120 + i * 25),
            license_expiry_date: d.license_expiry_date || daysFromToday(160 + i * 20),
            base_salary: d.base_salary > 0 ? d.base_salary : 3400,
            monthly_target_orders: d.monthly_target_orders > 0 ? d.monthly_target_orders : 340,
            iban: d.iban || `SA8880000100200300${String(1000 + i)}00`,
            extra_data: {
              ...curExtra,
              bank_name: curExtra.bank_name || 'مصرف الراجحي',
              today_orders: Number(curExtra.today_orders || (4 + (i % 5))),
              current_month_orders: Number(curExtra.current_month_orders || (190 + i * 14)),
              sla_rate: Number(curExtra.sla_rate || 98.5),
              rating: Number(curExtra.rating || 4.8),
            },
          },
        });
      }
    }
    console.log(`[DB] Enriched all ${existingDrivers.length} drivers with realistic salaries, docs, & live telemetry.`);

    // 6. Vehicle Custody Logs (2 active checkouts + 1 completed handover)
    const custodyLogs = [
      {
        id: 'CST-KITY-103',
        driver_id: 'DRV-1363',
        vehicle_id: 'CAR-KITY-103',
        action_type: 'CHECKOUT',
        status: 'ACTIVE',
        extra_data: {
          driver_name: 'يوسف محمود السيد',
          vehicle_plate: '3309 س ع د',
          vehicle_model: 'كيا بيجاس 2024',
          odometer_km: 41200,
          fuel_level_percent: 78,
          photos_count: 4,
          signed_timestamp: nowIso,
        },
      },
      {
        id: 'CST-KITY-104',
        driver_id: 'DRV-6077',
        vehicle_id: 'CAR-KITY-104',
        action_type: 'CHECKOUT',
        status: 'ACTIVE',
        extra_data: {
          driver_name: 'ناصر بن سعيد الغامدي',
          vehicle_plate: '6174 ن ج د',
          vehicle_model: 'سوزوكي ديزاير 2024',
          odometer_km: 35890,
          fuel_level_percent: 64,
          photos_count: 4,
          signed_timestamp: nowIso,
        },
      },
      {
        id: 'CST-KITY-101H',
        driver_id: 'DRV-4905',
        vehicle_id: 'CAR-KITY-101',
        action_type: 'CHECKIN',
        status: 'COMPLETED',
        extra_data: {
          driver_name: 'بندر بن تركي الحربي',
          vehicle_plate: '4510 ك ت ي',
          vehicle_model: 'تويوتا يارس سيدان 2025',
          odometer_km: 18400,
          fuel_level_percent: 95,
          photos_count: 4,
          summary: {
            checkout_odometer_km: 18285,
            checkin_odometer_km: 18400,
            distance_traveled_km: 115,
            fuel_consumed_pct: 5,
          },
          signed_timestamp: new Date(Date.now() - 86400 * 1000).toISOString(),
        },
      },
    ];

    for (const cl of custodyLogs) {
      await tx.vehicleCustodyLog.upsert({
        where: { id: cl.id },
        update: { status: cl.status, extra_data: cl.extra_data },
        create: { id: cl.id, tenant_id: TENANT_ID, ...cl },
      });
    }
    console.log(`[DB] Seeded ${custodyLogs.length} custody inspection logs.`);

    // 7. Real 7-Day Completed Trips (powers real LiveOps Weekly Curved Area Chart!)
    const dayCounts = [14, 19, 17, 23, 27, 31, 24]; // 7 realistic days ending Today
    let tripIdx = 0;
    const tripDrivers = ['DRV-4905', 'DRV-1363', 'DRV-6077', 'DRV-8636'];
    for (let dOffset = 6; dOffset >= 0; dOffset--) {
      const count = dayCounts[6 - dOffset];
      for (let n = 0; n < count; n++) {
        tripIdx++;
        const tid = `TRP-SEED-${6 - dOffset}-${String(n + 1).padStart(2, '0')}`;
        const created = new Date();
        created.setUTCDate(created.getUTCDate() - dOffset);
        created.setUTCHours(8 + (n % 10), (n * 7) % 60, 0, 0);
        const drvId = tripDrivers[(tripIdx + n) % tripDrivers.length];

        await tx.driverTrip.upsert({
          where: { id: tid },
          update: {},
          create: {
            id: tid,
            tenant_id: TENANT_ID,
            driver_id: drvId,
            status: 'COMPLETED',
            created_at: created,
            extra_data: {
              start_area: 'قطاع شمال الرياض',
              end_area: 'حي العليا — الرياض',
              distance_km: Number((4.5 + ((n * 1.3) % 9)).toFixed(1)),
              fare_sar: 24,
              ended_at: new Date(created.getTime() + 22 * 60000).toISOString(),
            },
          },
        });
      }
    }
    console.log(`[DB] Seeded ${tripIdx} real 7-day completed trips for LiveOps Weekly Analytics.`);

    // 8. Traffic Violations (1 pending on DRV-4905 for live dispute test + 1 resolved on DRV-1363)
    const violations = [
      {
        id: 'VIO-KITY-901',
        driver_id: 'DRV-4905',
        vehicle_id: 'CAR-KITY-101',
        plate_number: '4510 ك ت ي',
        amount_sar: 150,
        status: 'PENDING',
        extra_data: {
          violation_number: '9824510901',
          description: 'تجاوز السرعة المحددة بأكثر من 10 إلى 20 كم/س (رصد ساهر)',
          location: 'الرياض — طريق الملك فهد تقاطع التحلية',
          violation_time: `${daysFromToday(-2)} 14:18:05`,
          driver_name: 'بندر بن تركي الحربي',
          matched_driver_id: 'DRV-4905',
          matched_custody_log_id: 'CST-KITY-101H',
          reconciliation_status: 'MATCHED_PENDING_DEDUCTION',
        },
      },
      {
        id: 'VIO-KITY-902',
        driver_id: 'DRV-1363',
        vehicle_id: 'CAR-KITY-103',
        plate_number: '3309 س ع د',
        amount_sar: 300,
        status: 'RESOLVED',
        extra_data: {
          violation_number: '9824510902',
          description: 'الوقوف في منطقة تحميل غير مخصصة',
          location: 'الدمام — طريق الخليج العربي',
          violation_time: `${daysFromToday(-8)} 11:04:22`,
          driver_name: 'يوسف محمود السيد',
          matched_driver_id: 'DRV-1363',
          matched_custody_log_id: 'CST-KITY-103',
          reconciliation_status: 'ACCEPTED',
          dispute_reason: 'تم التسليم في نقطة التحميل المعتمدة للعميل.',
        },
      },
    ];

    for (const v of violations) {
      await tx.trafficViolation.upsert({
        where: { id: v.id },
        update: { status: v.status, amount_sar: v.amount_sar, extra_data: v.extra_data },
        create: { id: v.id, tenant_id: TENANT_ID, ...v },
      });
    }
    console.log(`[DB] Seeded ${violations.length} real traffic violations.`);

    // 9. WPS Paystubs for all 10 drivers of كيتي
    const period = new Date().toISOString().slice(0, 7);
    const refreshedDrivers = await tx.driver.findMany();
    for (const d of refreshedDrivers) {
      const ex = (d.extra_data as Record<string, any>) || {};
      const base = Number(d.base_salary || 3500);
      const commissions = d.id === 'DRV-4905' ? 950 : Math.round(Number(ex.current_month_orders || 200) * 3.2);
      const surge = d.id === 'DRV-4905' ? 280 : 180;
      const vioDed = d.id === 'DRV-4905' ? 150 : 0;
      const net = base + commissions + surge - vioDed;
      const psId = `WPS-${period}-${d.id}`;

      await tx.driverPaystub.upsert({
        where: { id: psId },
        update: {
          base_salary: base,
          net_payout: net,
          status: 'READY',
          extra_data: {
            driver_name: d.full_name,
            bank_name: ex.bank_name || 'مصرف الراجحي',
            iban: d.iban || '',
            target_commissions: commissions,
            distance_and_surge_allowances: surge,
            traffic_violations_deduction: vioDed,
            vehicle_lease_deduction: 0,
            advances_deduction: 0,
            penalties_deduction: 0,
            wps_status: 'READY_FOR_DISBURSEMENT',
            period_start: `${period}-01`,
            period_end: `${period}-28`,
          },
        },
        create: {
          id: psId,
          tenant_id: TENANT_ID,
          driver_id: d.id,
          period,
          base_salary: base,
          net_payout: net,
          status: 'READY',
          extra_data: {
            driver_name: d.full_name,
            bank_name: ex.bank_name || 'مصرف الراجحي',
            iban: d.iban || '',
            target_commissions: commissions,
            distance_and_surge_allowances: surge,
            traffic_violations_deduction: vioDed,
            vehicle_lease_deduction: 0,
            advances_deduction: 0,
            penalties_deduction: 0,
            wps_status: 'READY_FOR_DISBURSEMENT',
            period_start: `${period}-01`,
            period_end: `${period}-28`,
          },
        },
      });
    }
    console.log(`[DB] Seeded ${refreshedDrivers.length} WPS paystubs for period ${period}.`);

    // 10. Sheet Processing Queues
    const queues = [
      {
        id: 'SHQ-KITY-01',
        partner_id: 'PRT-KITY-01',
        filename: `كشف_تشغيل_الرياض_${period}.xlsx`,
        status: 'PROCESSED',
        extra_data: { rows_count: 142, matched_count: 142, partner_name: 'أسطول خاص — شمال ووسط الرياض' },
      },
      {
        id: 'SHQ-KITY-02',
        partner_id: 'PRT-KITY-02',
        filename: `كشف_تشغيل_جدة_والدمام_${period}.xlsx`,
        status: 'PROCESSED',
        extra_data: { rows_count: 98, matched_count: 98, partner_name: 'أسطول خاص — جدة والمنطقة الغربية' },
      },
    ];
    for (const q of queues) {
      await tx.sheetProcessingQueue.upsert({
        where: { id: q.id },
        update: { status: q.status, extra_data: q.extra_data },
        create: { id: q.id, tenant_id: TENANT_ID, ...q },
      });
    }

    // 10b. Asateel ERP v2.0 — Multi-Asset Fleet Policies, Motorcycles, Thermal Boxes & Driver License Classes
    const v2Policies = [
      {
        vehicle_type: 'MOTORCYCLE',
        overspeed_limit_kmh: 80,
        maintenance_interval_km: 2000,
        warning_threshold_km: 300,
        daily_allowance_sar: 25.0,
        required_safety_items: [
          'خوذة حماية معتمدة',
          'سترة عاكسة',
          'قفازات مبطنة',
          'صندوق حفظ حراري مطابق للاشتراطات',
        ],
        inspection_schema: [
          { id: 'front', title: '1. الواجهة والمقود والعداد', description: 'صورة واضحة للمصابيح الأمامية والمرايا والمقود وقراءة العداد' },
          { id: 'rear', title: '2. الصندوق الحراري ولوحة الأرقام', description: 'صورة للصندوق الحراري المثبت وقفل الإغلاق واللوحة الخلفية' },
          { id: 'right', title: '3. الجانب الأيمن وحالة الإطار', description: 'سلامة الهيكل الأيمن والعادم والإطار والفرامل' },
          { id: 'left', title: '4. الجانب الأيسر والجنزير وتجهيزات السلامة', description: 'سلسلة الحركة والإطار الأمامي مع الخوذة والسترة العاكسة' },
        ],
      },
      {
        vehicle_type: 'CAR',
        overspeed_limit_kmh: 120,
        maintenance_interval_km: 10000,
        warning_threshold_km: 1000,
        daily_allowance_sar: 60.0,
        required_safety_items: [
          'حقيبة إسعافات أولية',
          'طفاية حريق سارية',
          'مثلث تحذير عاكس',
        ],
        inspection_schema: [
          { id: 'front', title: '1. الواجهة واللوحة', description: 'صورة حية مباشرة للصدام الأمامي واللوحة' },
          { id: 'rear', title: '2. الجهة الخلفية', description: 'صورة واضحة للحقيبة الخلفية والمصابيح' },
          { id: 'right', title: '3. الجانب الأيمن', description: 'سلامة الأبواب وهيكل الجانب الأيمن' },
          { id: 'left', title: '4. الجانب الأيسر', description: 'سلامة الإطارات ومقابض الجانب الأيسر' },
        ],
      },
      {
        vehicle_type: 'VAN',
        overspeed_limit_kmh: 110,
        maintenance_interval_km: 10000,
        warning_threshold_km: 1000,
        daily_allowance_sar: 75.0,
        required_safety_items: ['حقيبة إسعافات أولية', 'طفاية حريق سارية', 'مثلث تحذير عاكس', 'قفل ومبرد مقصورة الشحن'],
        inspection_schema: [
          { id: 'front', title: '1. الواجهة الأمامية واللوحة', description: 'الصدام والمصابيح والزجاج الأمامي واللوحة' },
          { id: 'rear', title: '2. أبواب الشحن الخلفية', description: 'سلامة الأبواب الخلفية وأقفال الحمولة' },
          { id: 'right', title: '3. الجانب الأيمن', description: 'هيكل الجانب الأيمن والأبواب المنزلقة' },
          { id: 'left', title: '4. الجانب الأيسر', description: 'هيكل الجانب الأيسر والإطارات' },
        ],
      },
    ];
    for (const pol of v2Policies) {
      await tx.fleetPolicy.upsert({
        where: { tenant_id_vehicle_type: { tenant_id: TENANT_ID, vehicle_type: pol.vehicle_type } },
        update: pol,
        create: { tenant_id: TENANT_ID, ...pol },
      });
    }

    const motorcycles = [
      {
        id: 'MOTO-KITY-201',
        plate_number: '7104 م ط ر',
        model: 'هوندا CB150R توصيل 2025',
        year: 2025,
        vin: 'MLHMC5100S5201001',
        vehicle_type: 'MOTORCYCLE',
        power_source: 'PETROL',
        specs: { engine_cc: 150, fuel_tank_liters: 12 },
        maintenance_interval_km: 2000,
        next_service_odometer_km: 6000,
        status: 'AVAILABLE',
        assigned_driver_id: null,
        odometer_km: 4100,
        extra_data: { fuel_level_pct: 90, insurance_expiry: daysFromToday(240), istimara_expiry: daysFromToday(300), color: 'أحمر/أسود' },
      },
      {
        id: 'MOTO-KITY-202',
        plate_number: '7208 ك هـ ر',
        model: 'دراجة كهربائية E-Moto Pro 2025',
        year: 2025,
        vin: 'EMOTO2025PRO00202',
        vehicle_type: 'MOTORCYCLE',
        power_source: 'ELECTRIC',
        specs: { battery_capacity_kwh: 4.8, battery_health_pct: 97, battery_soc_pct: 92, swap_cycles: 42 },
        maintenance_interval_km: 2000,
        next_service_odometer_km: 4000,
        status: 'AVAILABLE',
        assigned_driver_id: null,
        odometer_km: 1950,
        extra_data: { fuel_level_pct: 92, insurance_expiry: daysFromToday(280), istimara_expiry: daysFromToday(340), color: 'أخضر كهربائي' },
      },
      {
        id: 'MOTO-KITY-203',
        plate_number: '7315 د ر ج',
        model: 'ياماها YBR125G 2024',
        year: 2024,
        vin: 'JYARJ2800R0731503',
        vehicle_type: 'MOTORCYCLE',
        power_source: 'PETROL',
        specs: { engine_cc: 125, fuel_tank_liters: 13 },
        maintenance_interval_km: 2000,
        next_service_odometer_km: 8000,
        status: 'IN_USE',
        assigned_driver_id: 'DRV-6077',
        odometer_km: 7850, // 150 km remaining -> triggers WARNING periodic maintenance alert!
        extra_data: { fuel_level_pct: 62, assigned_driver_id: 'DRV-6077', assigned_driver_name: 'ناصر بن سعيد الغامدي', insurance_expiry: daysFromToday(150), istimara_expiry: daysFromToday(200), color: 'أزرق' },
      },
    ];
    for (const m of motorcycles) {
      await tx.vehicle.upsert({
        where: { id: m.id },
        update: m,
        create: { tenant_id: TENANT_ID, ...m },
      });
    }

    const equipmentItems = [
      {
        id: 'BOX-KITY-01',
        equipment_type: 'THERMAL_BOX',
        serial_number: 'SN-THBOX-001',
        status: 'AVAILABLE',
        hygiene_verified: true,
        assigned_driver_id: null,
        assigned_custody_id: null,
        specs: { capacity_liters: 45, thermal_rating: 'FDA/TGA-ISO-9001' },
      },
      {
        id: 'BOX-KITY-02',
        equipment_type: 'THERMAL_BOX',
        serial_number: 'SN-THBOX-002',
        status: 'ASSIGNED',
        hygiene_verified: true,
        assigned_driver_id: 'DRV-6077',
        assigned_custody_id: 'CST-KITY-103',
        specs: { capacity_liters: 55, thermal_rating: 'INSULATED-PRO' },
      },
      {
        id: 'POS-KITY-01',
        equipment_type: 'POS_TERMINAL',
        serial_number: 'SN-MADA-POS-001',
        status: 'AVAILABLE',
        hygiene_verified: true,
        assigned_driver_id: null,
        assigned_custody_id: null,
        specs: { network: 'Mada 4G/NFC', model: 'PAX A920' },
      },
    ];
    for (const eq of equipmentItems) {
      await tx.fleetEquipment.upsert({
        where: { id: eq.id },
        update: eq,
        create: { tenant_id: TENANT_ID, ...eq },
      });
    }

    // Update DRV-4905 with dual valid CAR + MOTORCYCLE licenses (dynamic future dates)
    await tx.driver.updateMany({
      where: { id: 'DRV-4905' },
      data: {
        allowed_vehicle_types: ['CAR', 'MOTORCYCLE'],
        license_expiries: {
          CAR: `${daysFromToday(365)}T23:59:59Z`,
          MOTORCYCLE: `${daysFromToday(220)}T23:59:59Z`,
        },
      },
    });

    // Ensure DRV-CAR-ONLY (CAR only) & DRV-EXPIRED-MOTO (expired motorcycle license) exist for testing
    await tx.driver.upsert({
      where: { id: 'DRV-CAR-ONLY' },
      update: {
        allowed_vehicle_types: ['CAR'],
        license_expiries: { CAR: `${daysFromToday(365)}T23:59:59Z` },
        status: 'ACTIVE',
      },
      create: {
        id: 'DRV-CAR-ONLY',
        tenant_id: TENANT_ID,
        full_name: 'سالم بن فهد الدوسري',
        nationality: 'سعودي',
        national_id_iqama: '1088991101',
        phone: '+966509988101',
        iqama_expiry_date: daysFromToday(300),
        license_expiry_date: daysFromToday(365),
        allowed_vehicle_types: ['CAR'],
        license_expiries: { CAR: `${daysFromToday(365)}T23:59:59Z` },
        tga_card_number: 'TGA-2026-8801',
        base_salary: 3500,
        monthly_target_orders: 320,
        iban: 'SA4480000123608010889901',
        assigned_partner_id: 'PRT-KITY-01',
        assigned_partner_name: 'أسطول خاص — شمال ووسط الرياض',
        assigned_vehicle_plate: 'غير معينة',
        compliance_status: 'COMPLIANT',
        status: 'ACTIVE',
        status_label: 'سائق سيارات معتمد',
        extra_data: { today_orders: 4, current_month_orders: 88, sla_rate: 98.5, rating: 4.8 },
      },
    });

    await tx.driver.upsert({
      where: { id: 'DRV-EXPIRED-MOTO' },
      update: {
        allowed_vehicle_types: ['CAR', 'MOTORCYCLE'],
        license_expiries: {
          CAR: `${daysFromToday(365)}T23:59:59Z`,
          MOTORCYCLE: `${daysFromToday(-10)}T23:59:59Z`,
        },
        status: 'ACTIVE',
      },
      create: {
        id: 'DRV-EXPIRED-MOTO',
        tenant_id: TENANT_ID,
        full_name: 'خالد بن عمر الشهري',
        nationality: 'سعودي',
        national_id_iqama: '1088991102',
        phone: '+966509988102',
        iqama_expiry_date: daysFromToday(250),
        license_expiry_date: daysFromToday(365),
        allowed_vehicle_types: ['CAR', 'MOTORCYCLE'],
        license_expiries: {
          CAR: `${daysFromToday(365)}T23:59:59Z`,
          MOTORCYCLE: `${daysFromToday(-10)}T23:59:59Z`,
        },
        tga_card_number: 'TGA-2026-8802',
        base_salary: 3200,
        monthly_target_orders: 350,
        iban: 'SA4480000123608010889902',
        assigned_partner_id: 'PRT-KITY-01',
        assigned_partner_name: 'أسطول خاص — شمال ووسط الرياض',
        assigned_vehicle_plate: 'غير معينة',
        compliance_status: 'WARNING',
        status: 'ACTIVE',
        status_label: 'رخصة دراجة منتهية (للاختبار)',
        extra_data: { today_orders: 0, current_month_orders: 40, sla_rate: 96.0, rating: 4.7 },
      },
    });
    console.log('[DB] Seeded Asateel ERP v2.0 Policies (3), Motorcycles (3), Equipment (3) & License Classes!');

    // 10c. Asateel ERP v2.5 — Maintenance Work Orders, Roadside SOS Breakdown, Accident Liability & WPS Deduction Plans
    await tx.vehicle.upsert({
      where: { id: 'CAR-KITY-OVERDUE' },
      update: {
        status: 'AVAILABLE',
        odometer_km: 20700,
        next_service_odometer_km: 20000, // Overdue by 700 km >= 500 km auto_block_overdue_km!
      },
      create: {
        id: 'CAR-KITY-OVERDUE',
        tenant_id: TENANT_ID,
        plate_number: '5590 ص ي ن',
        model: 'هيونداي إلنترا 2023 (صيانة متأخرة)',
        year: 2023,
        vin: 'KMHD84LF9PU559001',
        vehicle_type: 'CAR',
        power_source: 'PETROL',
        maintenance_interval_km: 10000,
        next_service_odometer_km: 20000,
        status: 'AVAILABLE',
        odometer_km: 20700,
        extra_data: { fuel_level_pct: 70, color: 'رمادي' },
      },
    });

    await tx.maintenanceWorkOrder.upsert({
      where: { id: 'WO-KITY-01' },
      update: { status: 'IN_WORKSHOP' },
      create: {
        id: 'WO-KITY-01',
        tenant_id: TENANT_ID,
        vehicle_id: 'CAR-KITY-105',
        vehicle_type: 'CAR',
        category: 'PERIODIC_SERVICE',
        status: 'IN_WORKSHOP',
        workshop_name: 'مركز صيانة أساطيل — طريق خريص',
        odometer_at_service: 64500,
        checklist_items: [
          { title: 'تغيير زيت المحرك وفلتر الزيت', done: true },
          { title: 'فحص الفرامل والأقراص', done: true },
          { title: 'تغيير الإطارات الأربعة', done: false },
        ],
        parts_cost_sar: 850,
        labor_cost_sar: 250,
        total_cost_sar: 1100,
        cost_bearer: 'COMPANY',
        notes: 'صيانة دورية 60,000 كم + فحص شامل',
        started_at: new Date(),
      },
    });

    await tx.fleetIncident.upsert({
      where: { id: 'INC-KITY-01' },
      update: { status: 'LIABILITY_ASSIGNED' },
      create: {
        id: 'INC-KITY-01',
        tenant_id: TENANT_ID,
        vehicle_id: 'CAR-KITY-103',
        vehicle_type: 'CAR',
        driver_id: 'DRV-1363',
        incident_type: 'ACCIDENT',
        severity: 'HIGH',
        status: 'LIABILITY_ASSIGNED',
        location_lat: 24.7255,
        location_lng: 46.6812,
        location_address: 'الرياض — تقاطع طريق الملك عبدالعزيز مع العروبة',
        najm_report_number: 'NAJM-2026-884120',
        description: 'احتكاك بالصدام الأمامي والرفرف الأيمن أثناء الانعطاف (تقرير نجم: خطأ 100%)',
        final_repair_cost_sar: 2400,
        insurance_covered_sar: 900,
        insurance_deductible: 1500,
        driver_fault_pct: 100,
        driver_liability_sar: 1500,
        company_liability_sar: 0,
        extra_data: { driver_name: 'يوسف محمود السيد', plate_number: '3309 س ع د', vehicle_model: 'كيا بيجاس 2024' },
      },
    });

    await tx.driverDeductionPlan.upsert({
      where: { id: 'DED-KITY-01' },
      update: { status: 'ACTIVE', remaining_amount_sar: 1500 },
      create: {
        id: 'DED-KITY-01',
        tenant_id: TENANT_ID,
        driver_id: 'DRV-1363',
        incident_id: 'INC-KITY-01',
        total_amount_sar: 1500,
        remaining_amount_sar: 1500,
        monthly_installment_sar: 750,
        installments_total: 2,
        installments_paid: 0,
        status: 'ACTIVE',
        deduction_history: [],
      },
    });

    await tx.fleetIncident.upsert({
      where: { id: 'INC-KITY-02' },
      update: { status: 'REPORTED' },
      create: {
        id: 'INC-KITY-02',
        tenant_id: TENANT_ID,
        vehicle_id: 'MOTO-KITY-203',
        vehicle_type: 'MOTORCYCLE',
        driver_id: 'DRV-6077',
        incident_type: 'EMERGENCY_BREAKDOWN',
        severity: 'CRITICAL',
        status: 'REPORTED',
        location_lat: 24.7511,
        location_lng: 46.6624,
        location_address: 'الرياض — حي النخيل، طريق التخصصي',
        description: 'عطل مفاجئ في جنزير الحركة والإطار الخلفي — السائق بانتظار السطحة/الاستبدال',
        driver_fault_pct: 0,
        extra_data: { driver_name: 'ناصر بن سعيد الغامدي', plate_number: '7315 د ر ج', vehicle_model: 'ياماها YBR125G 2024' },
      },
    });
    console.log('[DB] Seeded Asateel ERP v2.5 WorkOrders, Breakdown SOS, Accident Liability & WPS Deduction Plans!');

    // 10b. Upload valid PDF contracts to MinIO S3 for ALL Platform Contracts & ALL Drivers (with Start/End dates!)
    const allSeedContracts = await tx.partnerContract.findMany();
    for (const c of allSeedContracts) {
      const cExtra = (c.extra_data as Record<string, any>) || {};
      const pdfKey = `${TENANT_ID}/partner-contracts/${c.id}_contract.pdf`;
      const pdfFilename = `${c.id}_Agreement.pdf`;
      const pdfBuf = makeValidContractPdf([
        `ASATEEL ERP v2.5 - OFFICIAL PLATFORM / SECTOR CONTRACT`,
        `Contract Reference: ${c.id}`,
        `Tenant: KITY LOGISTICS (${TENANT_ID})`,
        `Sector / Partner ID: ${c.partner_id || 'ALL SECTORS'}`,
        `Effective Period: ${cExtra.start_date || daysFromToday(-30)} to ${cExtra.end_date || daysFromToday(335)}`,
        `Base Rate: ${cExtra.base_order_rate_sar || 17} SAR / Order | Surge Bonus: ${cExtra.surge_bonus_sar || 5} SAR`,
        `Monthly Target: ${cExtra.monthly_target || 350} Orders | SLA: ${cExtra.sla_target_minutes || 35} min`,
        `Tiers: T1=${cExtra.tier1_bonus_sar || 300} SAR | T2=${cExtra.tier2_bonus_sar || 450} SAR | T3=${cExtra.tier3_bonus_sar || 650} SAR`,
        `Digitally Sealed by Asateel Cryptographic Ledger (SHA-256)`,
      ]);
      await ensureBucketAndUpload(pdfKey, pdfBuf, 'application/pdf');
      await tx.partnerContract.update({
        where: { id: c.id },
        data: {
          extra_data: {
            ...cExtra,
            contract_pdf_key: pdfKey,
            contract_pdf_filename: pdfFilename,
          },
        },
      });
    }

    const allSeedDrivers = await tx.driver.findMany();
    for (let idx = 0; idx < allSeedDrivers.length; idx++) {
      const drv = allSeedDrivers[idx];
      const dExtra = (drv.extra_data as Record<string, any>) || {};
      const cStart = daysFromToday(-(90 + idx * 10));
      // Seed realistic expiry alert scenarios: DRV-6077 expires in 10d (CRITICAL), DRV-1363 in 22d (WARNING)
      const cEnd =
        drv.id === 'DRV-6077'
          ? daysFromToday(10)
          : drv.id === 'DRV-1363'
            ? daysFromToday(22)
            : daysFromToday(240 + idx * 12);
      const pdfKey = `${TENANT_ID}/driver-contracts/${drv.id}_employment_contract.pdf`;
      const pdfFilename = `${drv.id}_Employment_Contract.pdf`;
      const pdfBuf = makeValidContractPdf([
        `ASATEEL ERP v2.5 - DRIVER EMPLOYMENT CONTRACT (KSA LABOR LAW)`,
        `Driver ID: ${drv.id} | Iqama / ID: ${drv.national_id_iqama || 'N/A'}`,
        `Employer Tenant: KITY LOGISTICS (${TENANT_ID})`,
        `Assigned Sector: ${drv.assigned_partner_id || 'DIRECT_FLEET'}`,
        `Contract Start Date: ${cStart}`,
        `Contract End Date:   ${cEnd}`,
        `Monthly Base Salary: ${drv.base_salary || 3500} SAR (WPS Compliant)`,
        `Liability Policy: Max 25% Monthly Installment Cap (Saudi Labor Law)`,
        `Digitally Stored in Private MinIO S3 & Audited via SHA-256 Ledger`,
      ]);
      await ensureBucketAndUpload(pdfKey, pdfBuf, 'application/pdf');
      await tx.driver.update({
        where: { id: drv.id },
        data: {
          extra_data: {
            ...dExtra,
            contract_start_date: cStart,
            contract_end_date: cEnd,
            contract_pdf_key: pdfKey,
            contract_pdf_filename: pdfFilename,
          },
        },
      });
    }
    console.log(
      `[S3/DB] Uploaded real PDF contracts & Start/End dates for ${allSeedContracts.length} platform contracts and ${allSeedDrivers.length} drivers!`,
    );

    // 10c. Seed realistic completed Maintenance History + valid Maintenance PDF reports in MinIO S3
    const seededPastMaintenance = [
      {
        id: 'WO-KITY-HIST-01',
        vehicle_id: 'CAR-KITY-101',
        vehicle_type: 'CAR',
        category: 'PERIODIC_SERVICE',
        status: 'COMPLETED',
        workshop_name: 'مركز صيانة عبداللطيف جميل — الرياض',
        odometer_at_service: 10000,
        parts_cost_sar: 340,
        labor_cost_sar: 180,
        total_cost_sar: 520,
        days_ago: 42,
        notes: 'تغيير زيت المحرك والفلتر وفحص الفرامل وتبديل الإطارات (صيانة 10,000 كم)',
      },
      {
        id: 'WO-KITY-HIST-02',
        vehicle_id: 'MOTO-KITY-201',
        vehicle_type: 'MOTORCYCLE',
        category: 'PERIODIC_SERVICE',
        status: 'COMPLETED',
        workshop_name: 'ورشة هوندا للدراجات النارية — الرياض',
        odometer_at_service: 4000,
        parts_cost_sar: 130,
        labor_cost_sar: 75,
        total_cost_sar: 205,
        days_ago: 18,
        notes: 'صيانة 4,000 كم: تغيير زيت 10W-40 + شد وتشحيم الجنزير + فحص فحمات الفرامل',
      },
      {
        id: 'WO-KITY-HIST-03',
        vehicle_id: 'MOTO-KITY-202',
        vehicle_type: 'MOTORCYCLE',
        category: 'BATTERY_SERVICE',
        status: 'COMPLETED',
        workshop_name: 'مركز صيانة الدراجات الكهربائية المعتمد',
        odometer_at_service: 1800,
        parts_cost_sar: 90,
        labor_cost_sar: 110,
        total_cost_sar: 200,
        days_ago: 14,
        notes: 'فحص صحة بطارية الليثيوم BMS (97%) + فحص تيل الفرامل وضغط الإطارات',
      },
      {
        id: 'WO-KITY-HIST-04',
        vehicle_id: 'MOTO-KITY-203',
        vehicle_type: 'MOTORCYCLE',
        category: 'PERIODIC_SERVICE',
        status: 'COMPLETED',
        workshop_name: 'ورشة ياماها السريعة — الرياض',
        odometer_at_service: 6000,
        parts_cost_sar: 165,
        labor_cost_sar: 85,
        total_cost_sar: 250,
        days_ago: 28,
        notes: 'صيانة 6,000 كم: زيت + فلتر هواء + شمعة إشعال + تشحيم سلسلة الحركة',
      },
    ];

    for (const pm of seededPastMaintenance) {
      const pdfKey = `${TENANT_ID}/maintenance-invoices/${pm.id}_maintenance.pdf`;
      const svcDate = new Date(Date.now() - pm.days_ago * 86400000);
      const pdfBuf = makeValidContractPdf([
        `ASATEEL ERP v2.5 - CERTIFIED MAINTENANCE & WORKSHOP INVOICE`,
        `Work Order ID: ${pm.id} | Vehicle ID: ${pm.vehicle_id} (${pm.vehicle_type})`,
        `Service Date: ${svcDate.toISOString().slice(0, 10)} | Odometer: ${pm.odometer_at_service} km`,
        `Category: ${pm.category} | Status: ${pm.status}`,
        `Parts: ${pm.parts_cost_sar} SAR | Labor: ${pm.labor_cost_sar} SAR | TOTAL: ${pm.total_cost_sar} SAR`,
        `Cost Bearer: COMPANY | Audited via Asateel SHA-256 Ledger`,
      ]);
      await ensureBucketAndUpload(pdfKey, pdfBuf, 'application/pdf');
      await tx.maintenanceWorkOrder.upsert({
        where: { id: pm.id },
        update: { invoice_image_key: pdfKey, status: pm.status, completed_at: svcDate },
        create: {
          id: pm.id,
          tenant_id: TENANT_ID,
          vehicle_id: pm.vehicle_id,
          vehicle_type: pm.vehicle_type,
          category: pm.category,
          status: pm.status,
          workshop_name: pm.workshop_name,
          odometer_at_service: pm.odometer_at_service,
          parts_cost_sar: pm.parts_cost_sar,
          labor_cost_sar: pm.labor_cost_sar,
          total_cost_sar: pm.total_cost_sar,
          cost_bearer: 'COMPANY',
          invoice_image_key: pdfKey,
          notes: pm.notes,
          started_at: svcDate,
          completed_at: svcDate,
        },
      });
    }
    console.log(`[S3/DB] Seeded ${seededPastMaintenance.length} past maintenance records with certified PDF invoices!`);

    // 11. Seal Seeded Fleet & Payroll Actions into Immutable SHA-256 Ledger
    await appendLedger(tx, 'FLEET_SEEDED', 'إدارة الأسطول والأصول', 'تجهيز 5 مركبات معتمدة و3 قطاعات تشغيلية لشركة كيتي', 0, 'SEED-FLEET-2026', 'سلمان (مدير النظام)');
    await appendLedger(tx, 'WPS_PAYROLL_GENERATED', 'مسيرات الرواتب (WPS)', `اعتماد مسير رواتب ${period} لـ ${refreshedDrivers.length} سائق في شركة كيتي`, 45200, `SEED-WPS-${period}`, 'سلمان (مدير النظام)');
  });

  console.log('=== [SUCCESS] Seeder finished 100% cleanly for كيتي (TENANT-COMP-793)! ===');
}

main()
  .catch((e) => {
    console.error('[SEED ERROR]', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
