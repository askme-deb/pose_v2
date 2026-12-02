import { test } from 'node:test';
import assert from 'node:assert/strict';
import { featureForAdminPath, featuresForPath } from './plans';

test('core paths need no plan feature', () => {
  for (const path of [
    '/api/sales/invoices',
    '/api/sales/customers',
    '/api/sales/customers/c1',
    '/api/inventory/products',
    '/api/inventory/products/p1/batches',
    '/api/reporting/dashboard',
    '/api/auth/users',
    '/api/place-order',
  ]) {
    assert.deepEqual(featuresForPath(path), [], path);
  }
});

test('module paths need their feature', () => {
  assert.deepEqual(featuresForPath('/api/purchase/purchase-orders'), ['purchasing']);
  assert.deepEqual(featuresForPath('/api/purchase-store'), ['purchasing']);
  assert.deepEqual(featuresForPath('/api/get-sellers'), ['purchasing']);
  assert.deepEqual(featuresForPath('/api/inventory/stock-adjustments/a1/approve'), ['stock_control']);
  assert.deepEqual(featuresForPath('/api/inventory/warehouses/w1/racks'), ['stock_control']);
  assert.deepEqual(featuresForPath('/api/inventory/batches/expiring'), ['stock_control']);
  assert.deepEqual(featuresForPath('/api/sales/quotations'), ['sales_documents']);
  assert.deepEqual(featuresForPath('/api/sales/credit-notes/n1/cancel'), ['sales_documents']);
  assert.deepEqual(featuresForPath('/api/sales/gst-summary'), ['gst_suite']);
  assert.deepEqual(featuresForPath('/api/sales/membership-plans'), ['crm_loyalty']);
  assert.deepEqual(featuresForPath('/api/sales/customers/c1/wallet/topup'), ['crm_loyalty']);
  assert.deepEqual(featuresForPath('/api/sales/customers/birthday-offers/run'), ['crm_loyalty']);
  assert.deepEqual(featuresForPath('/api/reporting/reports/analytics'), ['analytics']);
});

test('lookalike paths are not caught', () => {
  assert.deepEqual(featuresForPath('/api/sales/quotations-archive-x'), []);
  assert.deepEqual(featuresForPath('/api/inventory/warehousesx'), []);
  assert.deepEqual(featuresForPath('/api/purchases'), []);
});

test('admin pages map to features', () => {
  assert.equal(featureForAdminPath('/purchases'), 'purchasing');
  assert.equal(featureForAdminPath('/purchases/orders/new'), 'purchasing');
  assert.equal(featureForAdminPath('/warehouse/transfers'), 'stock_control');
  assert.equal(featureForAdminPath('/gst/reports'), 'gst_suite');
  assert.equal(featureForAdminPath('/mobile-apps'), 'mobile_app');
  assert.equal(featureForAdminPath('/dashboard'), null);
  assert.equal(featureForAdminPath('/sales/invoices'), null);
  assert.equal(featureForAdminPath('/inventory/products'), null);
});
