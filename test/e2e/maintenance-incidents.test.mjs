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

test('v2.5 E2E (1): Maintenance Overdue Auto-Block (400) + Workshop Odometer Anti-Rollback Guard + Atomic Completion', async () => {
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'kity@gmail.com', password: 'Kity@2026!' }),
  });
  assert.equal(adminLogin.status, 201);
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.token}` };

  const bandarLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-4905' }),
  });
  const bandarAuth = { Authorization: `Bearer ${bandarLogin.json.access_token}` };

  // 1. Overdue maintenance vehicle CAR-KITY-OVERDUE (+700 km >= 500 km policy) MUST block checkout!
  const blockedCheckout = await req('/api/custody/checkout', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'CAR-KITY-OVERDUE',
      odometer_km: 20700,
      fuel_level_percent: 70,
    }),
  });
  assert.equal(blockedCheckout.status, 400);
  assert.ok(String(blockedCheckout.json?.message || '').includes('VEHICLE_MAINTENANCE_OVERDUE'));

  // 2. Open periodic maintenance work order -> vehicle grounded in MAINTENANCE
  const openedWo = await req('/api/maintenance/work-orders', {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({
      vehicle_id: 'CAR-KITY-OVERDUE',
      category: 'PERIODIC_SERVICE',
      workshop_name: 'ورشة أساطيل المركزية',
      odometer_at_service: 20700,
    }),
  });
  assert.equal(openedWo.status, 201);
  const woId = openedWo.json.work_order.id;
  assert.ok(openedWo.json.ledger_hash);

  // 3. Refinement #1: Attempting to complete maintenance with rolled-back odometer (< 20700) MUST fail (400)
  const rollbackAttempt = await req(`/api/maintenance/work-orders/${woId}/complete`, {
    method: 'PATCH',
    headers: adminAuth,
    body: JSON.stringify({
      odometer_at_service: 20500,
      parts_cost_sar: 400,
      labor_cost_sar: 150,
    }),
  });
  assert.equal(rollbackAttempt.status, 400);
  assert.ok(String(rollbackAttempt.json?.message || '').includes('MAINTENANCE_ODOMETER_ROLLBACK'));

  // 4. Complete work order with valid odometer -> resets next_service_odometer_km + releases vehicle to AVAILABLE
  const completedWo = await req(`/api/maintenance/work-orders/${woId}/complete`, {
    method: 'PATCH',
    headers: adminAuth,
    body: JSON.stringify({
      odometer_at_service: 20750,
      parts_cost_sar: 400,
      labor_cost_sar: 150,
    }),
  });
  assert.equal(completedWo.status, 200);
  assert.equal(completedWo.json.work_order.status, 'COMPLETED');
  assert.equal(completedWo.json.work_order.total_cost_sar, 550);
  assert.equal(completedWo.json.vehicle.odometer_km, 20750);
  assert.equal(completedWo.json.vehicle.next_service_odometer_km, 30750);
  assert.equal(completedWo.json.vehicle.status, 'AVAILABLE');
  assert.ok(completedWo.json.ledger_hash);
});

test('v2.5 E2E (2): Roadside SOS Breakdown + Quick-Swap Eligibility + Accident Liability + 25% Cumulative FIFO WPS Cap + Dispute Freeze', async () => {
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'kity@gmail.com', password: 'Kity@2026!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.token}` };

  const bandarLogin = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-4905' }),
  });
  const bandarAuth = { Authorization: `Bearer ${bandarLogin.json.access_token}` };

  // 1. DRV-4905 checks out MOTO-KITY-201 then reports EMERGENCY_BREAKDOWN SOS
  const co = await req('/api/custody/checkout', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-201',
      odometer_km: 4100,
      fuel_level_percent: 90,
      safety_checklist: {
        'خوذة حماية معتمدة': true,
        'سترة عاكسة': true,
        'قفازات مبطنة': true,
        'صندوق حفظ حراري مطابق للاشتراطات': true,
      },
    }),
  });
  assert.equal(co.status, 201);

  const sos = await req('/api/incidents/report', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      incident_type: 'EMERGENCY_BREAKDOWN',
      description: 'ثقب مفاجئ في الإطار الخلفي على طريق الملك فهد',
      latitude: 24.7136,
      longitude: 46.6753,
    }),
  });
  assert.equal(sos.status, 201);
  assert.equal(sos.json.incident.incident_type, 'EMERGENCY_BREAKDOWN');
  const sosId = sos.json.incident.id;

  // 2. Refinement #3: Quick-Swap DRV-4905 onto MOTO-KITY-202 atomically
  const swap = await req(`/api/incidents/${sosId}/quick-swap`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({ replacement_vehicle_id: 'MOTO-KITY-202' }),
  });
  assert.equal(swap.status, 201);
  assert.equal(swap.json.success, true);
  assert.ok(swap.json.work_order_id);
  assert.ok(swap.json.new_custody_id);
  assert.ok(swap.json.ledger_hash);

  // 3. Report TWO Accidents on DRV-4905 to test Refinement #2 (Cumulative 25% Legal WPS Payroll Cap FIFO!)
  // DRV-4905 base_salary = 3800 SAR -> 25% legal monthly cap = 950 SAR!
  const acc1 = await req('/api/incidents/report', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      incident_type: 'ACCIDENT',
      najm_report_number: 'NAJM-2026-E2E-01',
      description: 'حادث احتكاك جانبي أول (تقرير نجم 100%)',
      latitude: 24.72,
      longitude: 46.68,
    }),
  });
  assert.equal(acc1.status, 201);
  const acc1Id = acc1.json.incident.id;

  const acc2 = await req('/api/incidents/report', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      incident_type: 'ACCIDENT',
      vehicle_id: 'MOTO-KITY-202',
      najm_report_number: 'NAJM-2026-E2E-02',
      description: 'حادث احتكاك ثانٍ (تقرير نجم 100%)',
    }),
  });
  assert.equal(acc2.status, 201);
  const acc2Id = acc2.json.incident.id;

  // Assess Accident #1 (2000 SAR, 100% fault -> 950/mo) and Accident #2 (1500 SAR with 500 insurance -> 1000 liability -> 950/mo)
  const assess1 = await req(`/api/incidents/${acc1Id}/assess-liability`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({ final_repair_cost_sar: 2000, driver_fault_pct: 100 }),
  });
  assert.equal(assess1.status, 201);
  assert.equal(assess1.json.incident.driver_liability_sar, 2000);
  assert.equal(assess1.json.deduction_plan.monthly_installment_sar, 950);

  const assess2 = await req(`/api/incidents/${acc2Id}/assess-liability`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({ final_repair_cost_sar: 1500, insurance_covered_sar: 500, driver_fault_pct: 100 }),
  });
  assert.equal(assess2.status, 201);
  assert.equal(assess2.json.incident.driver_liability_sar, 1000);

  // 4. Recalculate WPS Payroll -> cumulative accident_repair_deduction MUST NOT exceed 950 SAR (25% legal cap)!
  const payroll = await req('/api/payroll/recalculate', {
    method: 'POST',
    headers: adminAuth,
  });
  assert.equal(payroll.status, 201);
  const bandarStub = payroll.json.paystubs.find((p) => p.driver_id === 'DRV-4905');
  assert.ok(bandarStub);
  assert.ok(
    bandarStub.accident_repair_deduction <= 950,
    `Cumulative deduction (${bandarStub.accident_repair_deduction}) must respect 25% legal cap (950 SAR)`,
  );
  assert.equal(bandarStub.accident_deduction_breakdown.length, 2);
  assert.equal(bandarStub.accident_deduction_breakdown[1].deferred_to_next_month_sar, 950);

  // 5. Driver disputes Accident #1 -> freezes deduction plan (PAUSED_DISPUTE)
  const disp = await req(`/api/incidents/${acc1Id}/dispute`, {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({ dispute_reason: 'تقرير نجم يثبت خطأ الطرف الآخر بنسبة 50%' }),
  });
  assert.equal(disp.status, 201);
  assert.equal(disp.json.deduction_frozen, true);

  const myDed = await req('/api/incidents/my-deductions', { headers: bandarAuth });
  assert.equal(myDed.status, 200);
  assert.ok(myDed.json.deduction_plans.some((p) => p.incident_id === acc1Id && p.status === 'PAUSED_DISPUTE'));

  // 6. Cleanly check in MOTO-KITY-202 & complete MOTO-KITY-201 SOS work order so subsequent E2E tests find both AVAILABLE
  const ci = await req('/api/custody/checkin', {
    method: 'POST',
    headers: bandarAuth,
    body: JSON.stringify({
      vehicle_id: 'MOTO-KITY-202',
      odometer_km: 1950,
      fuel_level_percent: 88,
    }),
  });
  assert.equal(ci.status, 201);

  const closeSosWo = await req(`/api/maintenance/work-orders/${swap.json.work_order_id}/complete`, {
    method: 'PATCH',
    headers: adminAuth,
    body: JSON.stringify({
      odometer_at_service: 4100,
      parts_cost_sar: 120,
      labor_cost_sar: 50,
    }),
  });
  assert.equal(closeSosWo.status, 200);
  assert.equal(closeSosWo.json.vehicle.status, 'AVAILABLE');
});
