import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatVnd, zaloUrl, orderMessage } from '../js/format.js';

test('formatVnd chèn dấu chấm phân cách nghìn và ký hiệu tiền', () => {
  assert.equal(formatVnd(350000), '350.000₫');
  assert.equal(formatVnd(1234567), '1.234.567₫');
  assert.equal(formatVnd(0), '0₫');
});

test('formatVnd trả chuỗi rỗng với giá trị không dùng được', () => {
  assert.equal(formatVnd(null), '');
  assert.equal(formatVnd(undefined), '');
  assert.equal(formatVnd(NaN), '');
  assert.equal(formatVnd('abc'), '');
  assert.equal(formatVnd(-1), '');
});

test('zaloUrl bỏ khoảng trắng và dấu chấm trong số điện thoại', () => {
  assert.equal(zaloUrl('0912 345 678'), 'https://zalo.me/0912345678');
  assert.equal(zaloUrl('0912.345.678'), 'https://zalo.me/0912345678');
});

test('zaloUrl trả chuỗi rỗng khi số không dùng được', () => {
  assert.equal(zaloUrl(''), '');
  assert.equal(zaloUrl('   '), '');
  assert.equal(zaloUrl('123'), '');
  assert.equal(zaloUrl(null), '');
});

test('orderMessage tạo câu nhắn đặt hoa kèm tên mẫu', () => {
  assert.equal(orderMessage('Hoa hồng'), 'Mình muốn đặt mẫu: Hoa hồng');
  assert.equal(orderMessage('  Hoa hồng  '), 'Mình muốn đặt mẫu: Hoa hồng');
});
