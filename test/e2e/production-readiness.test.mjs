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

test('Phase 5: Health Check verifies PostgreSQL + Redis + MinIO S3 + App Config', async () => {
  const h = await req('/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.json.status, 'OK');
  assert.equal(h.json.services.postgres.status, 'OK');
  assert.equal(h.json.services.redis.status, 'OK');
  assert.equal(h.json.services.storage.status, 'OK');

  const cfg = await req('/api/system/app-config');
  assert.equal(cfg.status, 200);
  assert.ok(cfg.json.min_android_version);
  assert.ok(cfg.json.latest_version);
  assert.equal(typeof cfg.json.maintenance_mode, 'boolean');
});

test('Phase 1: Driver Refresh Token Rotation, Revocation, RBAC 403 & Device FCM Token', async () => {
  const login = await req('/api/driver/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'DRV-4905', device_id: 'TEST-DEVICE-01' }),
  });
  assert.equal(login.status, 201);
  assert.equal(login.json.success, true);
  assert.ok(login.json.access_token);
  assert.ok(login.json.refresh_token);

  const driverToken = login.json.access_token;
  const firstRefresh = login.json.refresh_token;

  // RBAC: Driver MUST get 403 Forbidden on admin-only routes
  const forbidVeh = await req('/api/vehicles', {
    method: 'POST',
    headers: { Authorization: `Bearer ${driverToken}` },
    body: JSON.stringify({ plate_number: '9999 أ ب ج', model: 'Fake' }),
  });
  assert.equal(forbidVeh.status, 403);

  const forbidLedger = await req('/api/ledger', {
    headers: { Authorization: `Bearer ${driverToken}` },
  });
  assert.equal(forbidLedger.status, 403);

  // Register FCM Push Token
  const fcm = await req('/api/driver/device-token', {
    method: 'POST',
    headers: { Authorization: `Bearer ${driverToken}` },
    body: JSON.stringify({ fcm_token: 'fcm-test-token-bandar-2026', device_id: 'TEST-DEVICE-01' }),
  });
  assert.equal(fcm.status, 201);
  assert.equal(fcm.json.success, true);

  // Refresh Token Rotation
  const rotated = await req('/api/driver/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: firstRefresh }),
  });
  assert.equal(rotated.status, 201);
  assert.ok(rotated.json.access_token);
  assert.ok(rotated.json.refresh_token);
  assert.notEqual(rotated.json.refresh_token, firstRefresh);

  // Replaying old rotated refresh token MUST be rejected (401)
  const replay = await req('/api/driver/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: firstRefresh }),
  });
  assert.equal(replay.status, 401);

  // Logout revokes the new refresh token
  const logout = await req('/api/driver/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${rotated.json.access_token}` },
    body: JSON.stringify({ refresh_token: rotated.json.refresh_token }),
  });
  assert.equal(logout.status, 201);

  const afterLogout = await req('/api/driver/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: rotated.json.refresh_token }),
  });
  assert.equal(afterLogout.status, 401);
});

test('Phase 2 & 4: Full Pagination, Cursor Ledger, Presigned S3, Batched Telemetry, Idempotency & WPS SIF', async () => {
  // Admin login
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'kity@gmail.com', password: 'Kity@2026!' }),
  });
  assert.equal(adminLogin.status, 201);
  const adminToken = adminLogin.json.token;
  const adminAuth = { Authorization: `Bearer ${adminToken}` };

  // 1. Page-based pagination on Drivers
  const drvPg1 = await req('/api/drivers?page=1&limit=3', { headers: adminAuth });
  assert.equal(drvPg1.status, 200);
  assert.equal(drvPg1.json.drivers.length, 3);
  assert.equal(drvPg1.json.meta.page, 1);
  assert.equal(drvPg1.json.meta.limit, 3);
  assert.ok(drvPg1.json.meta.total >= 10);
  assert.equal(drvPg1.json.meta.hasNext, true);

  // Server-side search on Drivers
  const drvSearch = await req('/api/drivers?search=DRV-4905', { headers: adminAuth });
  assert.equal(drvSearch.status, 200);
  assert.equal(drvSearch.json.drivers.length, 1);
  assert.equal(drvSearch.json.drivers[0].id, 'DRV-4905');

  // 2. Cursor-based pagination on SHA-256 Ledger
  const led1 = await req('/api/ledger?limit=3', { headers: adminAuth });
  assert.equal(led1.status, 200);
  assert.equal(led1.json.entries.length, 3);
  assert.ok(led1.json.meta.nextCursor);

  const led2 = await req(`/api/ledger?limit=3&cursor=${led1.json.meta.nextCursor}`, {
    headers: adminAuth,
  });
  assert.equal(led2.status, 200);
  assert.ok(led2.json.entries.length > 0);
  const ids1 = new Set(led1.json.entries.map((e) => e.id));
  for (const e of led2.json.entries) {
    assert.equal(ids1.has(e.id), false, 'Cursor page 2 must not overlap with page 1');
  }

  // 3. Presigned S3 PUT Upload URL
  const presign = await req('/api/storage/presign-upload', {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({
      folder: 'custody-photos',
      entity_id: 'DRV-4905',
      kind: 'front',
      content_type: 'image/jpeg',
    }),
  });
  assert.equal(presign.status, 201);
  assert.equal(presign.json.success, true);
  assert.ok(presign.json.key.startsWith('TENANT-COMP-793/custody-photos/'));
  assert.ok(presign.json.upload_url.includes('X-Amz-Signature'));

  // 4. Batched Telemetry Ingestion (3 waypoints in 1 HTTP call)
  const batch = await req('/api/telemetry/batch', {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({
      driver_id: 'DRV-4905',
      points: [
        { latitude: 24.7136, longitude: 46.6753, speed_kmh: 35, battery_level: 94 },
        { latitude: 24.7145, longitude: 46.6762, speed_kmh: 42, battery_level: 94 },
        { latitude: 24.7155, longitude: 46.6771, speed_kmh: 48, battery_level: 93 },
      ],
    }),
  });
  assert.equal(batch.status, 201);
  assert.equal(batch.json.ingested, 3);

  // 5. Idempotency-Key deduplication on POST
  const idemKey = `e2e-idem-${Date.now()}`;
  const firstPost = await req('/api/audit/log-action', {
    method: 'POST',
    headers: { ...adminAuth, 'Idempotency-Key': idemKey },
    body: JSON.stringify({
      entry_type: 'IDEMPOTENCY_E2E_TEST',
      account_debit: 'تدقيق',
      account_credit: 'اختبار منع التكرار',
    }),
  });
  assert.equal(firstPost.status, 201);

  const secondPost = await req('/api/audit/log-action', {
    method: 'POST',
    headers: { ...adminAuth, 'Idempotency-Key': idemKey },
    body: JSON.stringify({
      entry_type: 'IDEMPOTENCY_E2E_TEST',
      account_debit: 'تدقيق',
      account_credit: 'اختبار منع التكرار',
    }),
  });
  assert.equal(secondPost.status, 201);
  assert.equal(secondPost.headers.get('x-idempotency-replayed'), 'true');
  assert.equal(secondPost.json.entry.id, firstPost.json.entry.id);

  // 6. Real WPS SIF Bank File Export
  const sif = await req('/api/payroll/export-sif', { headers: adminAuth });
  assert.equal(sif.status, 200);
  assert.ok(sif.text.includes('EDR,'), 'WPS SIF must contain EDR driver lines');
  assert.ok(sif.text.includes('SCR,'), 'WPS SIF must contain SCR summary trailer');
  assert.equal(sif.text.includes('DRV-842'), false, 'WPS SIF must contain ZERO dummy drivers');

  // 7. Vehicle Compliance Alerts
  const vAlerts = await req('/api/vehicles/compliance/alerts', { headers: adminAuth });
  assert.equal(vAlerts.status, 200);
  assert.ok(Array.isArray(vAlerts.json.alerts));
});
