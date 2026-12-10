import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { evaluateDriverDocuments } = require('../../dist/drivers/drivers.service.js');

function isoOffsetDays(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

test('FR-2.3: expired iqama triggers CRITICAL alert & EXPIRED doc_status', () => {
  const res = evaluateDriverDocuments({
    id: 'DRV-TEST-1',
    full_name: 'اختبار منتهي',
    iqama_expiry_date: isoOffsetDays(-5),
    license_expiry_date: isoOffsetDays(120),
    iqama_image_key: 'T1/driver-docs/a.png',
    license_image_key: 'T1/driver-docs/b.png',
  });
  assert.equal(res.doc_status, 'EXPIRED');
  assert.equal(res.doc_alerts.length, 1);
  assert.equal(res.doc_alerts[0].severity, 'CRITICAL');
});

test('FR-2.3: license expiring within 7 days triggers CRITICAL alert', () => {
  const res = evaluateDriverDocuments({
    id: 'DRV-TEST-2',
    full_name: 'اختبار حرج',
    iqama_expiry_date: isoOffsetDays(180),
    license_expiry_date: isoOffsetDays(5),
    iqama_image_key: 'T1/driver-docs/a.png',
    license_image_key: 'T1/driver-docs/b.png',
  });
  assert.equal(res.doc_status, 'EXPIRING_SOON');
  assert.equal(res.doc_alerts[0].severity, 'CRITICAL');
});

test('FR-2.3: iqama expiring within 25 days triggers WARNING alert', () => {
  const res = evaluateDriverDocuments({
    id: 'DRV-TEST-3',
    full_name: 'اختبار تحذير',
    iqama_expiry_date: isoOffsetDays(25),
    license_expiry_date: isoOffsetDays(200),
    iqama_image_key: 'T1/driver-docs/a.png',
    license_image_key: 'T1/driver-docs/b.png',
  });
  assert.equal(res.doc_status, 'EXPIRING_SOON');
  assert.equal(res.doc_alerts[0].severity, 'WARNING');
});

test('FR-2.3: missing document photos emit INFO alert', () => {
  const res = evaluateDriverDocuments({
    id: 'DRV-TEST-4',
    full_name: 'اختبار ناقص',
    iqama_expiry_date: isoOffsetDays(300),
    license_expiry_date: isoOffsetDays(300),
    iqama_image_key: null,
    license_image_key: null,
  });
  assert.equal(res.doc_status, 'COMPLIANT');
  assert.equal(res.doc_alerts.length, 1);
  assert.equal(res.doc_alerts[0].severity, 'INFO');
  assert.equal(res.doc_alerts[0].doc_type, 'missing_images');
});
