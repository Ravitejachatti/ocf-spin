import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatShippingAddress } from './formatAddress';

test('formats structured shippingAddress object safely', () => {
  const formatted = formatShippingAddress({
    recipientName: 'Ravi Kumar',
    phone: '9876543210',
    alternatePhone: '9000011111',
    email: 'ravi@example.com',
    line1: '12 Main Road',
    line2: 'Near Temple',
    landmark: 'Bus Stand',
    city: 'Guntur',
    state: 'AP',
    pincode: '522001',
  });
  assert.match(formatted, /Ravi Kumar, 9876543210 \/ 9000011111/);
  assert.match(formatted, /12 Main Road/);
  assert.match(formatted, /Landmark: Bus Stand/);
  assert.match(formatted, /Guntur, AP 522001/);
});

test('passes through plain string or falls back to deliveryAddress', () => {
  assert.equal(formatShippingAddress('12 Main Road, Guntur'), '12 Main Road, Guntur');
  assert.equal(formatShippingAddress(null, 'Legacy address'), 'Legacy address');
  assert.equal(formatShippingAddress(null, null), '');
});
