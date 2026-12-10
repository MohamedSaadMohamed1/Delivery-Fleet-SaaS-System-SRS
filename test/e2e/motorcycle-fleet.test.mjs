import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.API_BASE_URL || 'http://localhost:8088';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, json, text };
}

const FULL_MOTO_SAFETY = {
  'خوذة حماية معتمدة': true,
  'سترة عاكسة': true,
  'قفازات مبطنة': true,
  'صندوق حفظ حراري مطابق للاشتراطات': true,
};

test('v2.0 E2E (1-3): License Category 403, Expired Moto License 403 & TGA Safety Gate 400', async () => {
  // 1. DRV-CAR-ONLY MUST be rejected with 403 when attempting MOTORCYCLE checkout
  const carOnlyLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-CAR-ONLY' }),
  });
  assert.equal(carOnlyLogin.status, 201);
  const carOnlyAuth = { Authorization: `Bearer ${carOnlyLogin.json.access_token}` };

  // Also verify GET /api/vehicles/available hides motorcycles from CAR-ONLY driver!
  const carOnlyAvail = await req('/api/vehicles/available', { headers: carOnlyAuth });
  assert.equal(carOnlyAvail.status, 200);
  assert.equal(
    carOnlyAvail.json.vehicles.some((v) => v.vehicle_type === 'MOTORCYCLE'),
    false,
    'MOTORCYCLE vehicles must be filtered out for CAR-only drivers',
  );

  const rejectCarOnly = await req('/api/custody/checkout', {
    method: 'POST',
    headers: carOnlyAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-201',
      odometer_km: 4100,
      fuel_level_percent: 90,
      safety_checklist: FULL_MOTO_SAFETY,
    }),
  });
  assert.equal(rejectCarOnly.status, 403);

  // 2. DRV-EXPIRED-MOTO has valid CAR license but EXPIRED MOTORCYCLE license -> MUST fail with 403
  const expMotoLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-EXPIRED-MOTO' }),
  });
  assert.equal(expMotoLogin.status, 201);
  const expMotoAuth = { Authorization: `Bearer ${expMotoLogin.json.access_token}` };

  const rejectExpired = await req('/api/custody/checkout', {
    method: 'POST',
    headers: expMotoAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-201',
      odometer_km: 4100,
      fuel_level_percent: 90,
      safety_checklist: FULL_MOTO_SAFETY,
    }),
  });
  assert.equal(rejectExpired.status, 403);

  // 3. Missing TGA Safety Item (missing helmet) -> MUST fail with 400 TGA_SAFETY_ITEMS_MISSING
  const bandarLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-4905' }),
  });
  assert.equal(bandarLogin.status, 201);
  const bandarAuth = { Authorization: `Bearer ${bandarLogin.json.access_token}` };

  const rejectSafety = await req('/api/custody/checkout', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-202',
      odometer_km: 1950,
      fuel_level_percent: 92,
      safety_checklist: {
        'خوذة حماية معتمدة': false, // Missing!
        'سترة عاكسة': true,
        'قفازات مبطنة': true,
        'صندوق حفظ حراري مطابق للاشتراطات': true,
      },
    }),
  });
  assert.equal(rejectSafety.status, 400);
  assert.ok(String(rejectSafety.json?.message || '').includes('TGA_SAFETY_ITEMS_MISSING'));
});

test('v2.0 E2E (4-7): Electric Moto + Thermal Box Checkout, Overspeed Debouncing, Odometer Anti-Tampering & Mixed-Vehicle Payroll', async () => {
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'kity@gmail.com', password: 'Kity@2026!' }),
  });
  assert.equal(adminLogin.status, 201);
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.token}` };

  // Verify Fleet Policies & Periodic Maintenance Alert on MOTO-KITY-203 (150 km left)
  const policiesRes = await req('/api/fleet-policies', { headers: adminAuth });
  assert.equal(policiesRes.status, 200);
  const motoPol = policiesRes.json.policies.find((p) => p.vehicle_type === 'MOTORCYCLE');
  assert.equal(motoPol.overspeed_limit_kmh, 80);
  assert.equal(motoPol.daily_allowance_sar, 25);

  const alertsRes = await req('/api/vehicles/compliance/alerts', { headers: adminAuth });
  assert.equal(alertsRes.status, 200);
  assert.ok(
    alertsRes.json.alerts.some((a) => a.vehicle_id === 'MOTO-KITY-203' && a.alert_kind === 'PERIODIC_MAINTENANCE'),
    'MOTO-KITY-203 must trigger periodic maintenance warning alert (150 km remaining)',
  );

  // 4. DRV-4905 checks out Electric Motorcycle MOTO-KITY-202 + Hygienic Thermal Box BOX-KITY-01
  const bandarLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-4905' }),
  });
  const bandarAuth = { Authorization: `Bearer ${bandarLogin.json.access_token}` };

  const checkout = await req('/api/custody/checkout', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-202',
      equipment_id: 'BOX-KITY-01',
      odometer_km: 1950,
      fuel_level_percent: 92,
      safety_checklist: FULL_MOTO_SAFETY,
    }),
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.json.success, true);
  assert.ok(checkout.json.ledger_hash, 'Checkout must return SHA-256 ledger hash');

  // Verify BOX-KITY-01 is now ASSIGNED to DRV-4905
  const eqCheck = await req('/api/fleet-equipment?status=ASSIGNED', { headers: adminAuth });
  assert.ok(eqCheck.json.equipment.some((e) => e.id === 'BOX-KITY-01' && e.assigned_driver_id === 'DRV-4905'));

  // 5. GPS Overspeed Debouncing: 1st 95 km/h point debounced -> wait 2.2s -> 2nd 95 km/h triggers overspeed_alert!
  const spike1 = await req('/api/telemetry/batch', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      points: [{ latitude: 24.7136, longitude: 46.6753, speed_kmh: 95, battery_level: 90 }],
    }),
  });
  assert.equal(spike1.status, 201);
  assert.equal(spike1.json.overspeed_limit_kmh, 80);
  assert.equal(spike1.json.overspeed_debounced, true);
  assert.equal(spike1.json.overspeed_alert, false);

  await new Promise((r) => setTimeout(r, 2200));

  const spike2 = await req('/api/telemetry/batch', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      points: [{ latitude: 24.7142, longitude: 46.6759, speed_kmh: 95, battery_level: 89 }],
    }),
  });
  assert.equal(spike2.status, 201);
  assert.equal(spike2.json.overspeed_alert, true);

  // 6. Odometer Anti-Tampering Guard: +200 km odometer delta vs only 15 km GPS distance -> ODOMETER_DISCREPANCY!
  const checkinTamper = await req('/api/custody/checkin', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      odometer_km: 2150, // +200 km
      gps_calculated_km: 15, // Only 15 km GPS!
      fuel_level_percent: 80,
    }),
  });
  assert.equal(checkinTamper.status, 201);
  assert.equal(checkinTamper.json.status, 'ODOMETER_DISCREPANCY');
  assert.equal(checkinTamper.json.flag, 'ODOMETER_DISCREPANCY');
  assert.equal(checkinTamper.json.summary.tamper_suspected, true);

  // Verify BOX-KITY-01 is automatically released back to AVAILABLE
  const eqReleased = await req('/api/fleet-equipment?status=AVAILABLE', { headers: adminAuth });
  assert.ok(eqReleased.json.equipment.some((e) => e.id === 'BOX-KITY-01'));

  // 7. Mixed-Vehicle Event-Driven Payroll: DRV-4905 now also checks out & checks in CAR-KITY-101, then recalculatePayroll!
  const carOut = await req('/api/custody/checkout', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'CAR-KITY-101',
      odometer_km: 18400,
      fuel_level_percent: 95,
      safety_checklist: {
        'حقيبة إسعافات أولية': true,
        'طفاية حريق سارية': true,
        'مثلث تحذير عاكس': true,
      },
    }),
  });
  assert.equal(carOut.status, 201);

  const carIn = await req('/api/custody/checkin', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      odometer_km: 18410,
      gps_calculated_km: 10,
      fuel_level_percent: 92,
    }),
  });
  assert.equal(carIn.status, 201);
  assert.equal(carIn.json.status, 'COMPLETED');

  const payrollRecalc = await req('/api/payroll/recalculate', {
    method: 'POST',
    headers: adminAuth,
  });
  assert.equal(payrollRecalc.status, 201);
  assert.ok(payrollRecalc.json.ledger_hash);
  const bandarStub = payrollRecalc.json.paystubs.find((p) => p.driver_id === 'DRV-4905');
  assert.ok(bandarStub, 'DRV-4905 paystub must exist');
  assert.ok(bandarStub.allowance_breakdown?.MOTORCYCLE?.subtotal_sar >= 25, 'Must include MOTORCYCLE daily allowance (25 SAR)');
  assert.ok(bandarStub.allowance_breakdown?.CAR?.subtotal_sar >= 60, 'Must include CAR daily allowance (60 SAR)');
  assert.ok(bandarStub.vehicle_allowance_sar >= 85, 'Mixed-vehicle total allowance must sum CAR + MOTORCYCLE days');
});
