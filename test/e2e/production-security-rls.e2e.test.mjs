import test from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.E2E_API_URL || 'http://localhost:4044';

async function api(method, path, body, headers = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, json };
}

test('Security: unauthenticated and spoofed X-Tenant-ID requests are rejected with 401', async () => {
  const r1 = await api('GET', '/api/drivers');
  assert.equal(r1.status, 401);

  const r2 = await api('GET', '/api/drivers', undefined, { 'X-Tenant-ID': 'TENANT-COMP-793' });
  assert.equal(r2.status, 401);

  const r3 = await api('GET', '/api/auth/tenants');
  assert.ok([401, 404].includes(r3.status));
});

test('Auth: wrong password rejected, valid kity@gmail.com credentials issue JWT + 10 drivers under RLS', async () => {
  const bad = await api('POST', '/api/auth/login', {
    email: 'kity@gmail.com',
    password: 'InvalidPassword!',
  });
  assert.equal(bad.status, 401);

  const ok = await api('POST', '/api/auth/login', {
    email: 'kity@gmail.com',
    password: process.env.MIGRATION_DEFAULT_PASSWORD || 'Kity@2026!',
  });
  assert.ok([200, 201].includes(ok.status));
  assert.equal(ok.json.tenant.id, 'TENANT-COMP-793');
  assert.ok(ok.json.token);

  const drv = await api('GET', '/api/drivers', undefined, {
    Authorization: `Bearer ${ok.json.token}`,
  });
  assert.equal(drv.status, 200);
  assert.ok(drv.json.count >= 10);
});

test('Storage: rejects fake PNG magic bytes with 400 and signs valid PNG via MinIO S3', async () => {
  const login = await api('POST', '/api/auth/login', {
    email: 'kity@gmail.com',
    password: process.env.MIGRATION_DEFAULT_PASSWORD || 'Kity@2026!',
  });
  const auth = { Authorization: `Bearer ${login.json.token}` };

  const fake = 'data:image/png;base64,' + Buffer.from('<script>alert(1)</script>'.repeat(4)).toString('base64');
  const rej = await api('POST', '/api/drivers/DRV-4731/documents', { iqama_image_base64: fake }, auth);
  assert.equal(rej.status, 400);

  const validPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const up = await api('POST', '/api/drivers/DRV-4731/documents', { iqama_image_base64: validPng }, auth);
  assert.ok([200, 201].includes(up.status));
  assert.match(up.json.driver.iqama_image_url, /X-Amz-Signature=/);
});

test('Ledger Concurrency: parallel writes preserve strictly linear SHA-256 chain (FOR UPDATE)', async () => {
  const login = await api('POST', '/api/auth/login', {
    email: 'kity@gmail.com',
    password: process.env.MIGRATION_DEFAULT_PASSWORD || 'Kity@2026!',
  });
  const auth = { Authorization: `Bearer ${login.json.token}` };

  // Fire 4 concurrent ledger writes
  const writes = await Promise.all(
    [1, 2, 3, 4].map((n) =>
      api('POST', '/api/audit/log-action', {
        entry_type: 'E2E_CONCURRENCY_CHECK',
        account_debit: 'اختبار التزامن',
        account_credit: `قيد متزامن #${n}`,
        amount_sar: n * 10,
        entity_ref: `CONC-${n}`,
      }, auth),
    ),
  );
  for (const w of writes) {
    assert.ok([200, 201].includes(w.status));
  }

  const ledger = await api('GET', '/api/ledger', undefined, auth);
  assert.equal(ledger.status, 200);
  const entries = ledger.json.ledger_entries;
  assert.ok(entries.length >= 4);
  // Entries are returned newest-first; verify unbroken prev_hash linkage on top 4 entries!
  for (let i = 0; i < 3; i++) {
    assert.equal(entries[i].prev_hash, entries[i + 1].sha256_hash);
  }
});
