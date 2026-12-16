import { test } from 'node:test';
import assert from 'node:assert/strict';

import { validateProduct } from '../js/validate.js';

test('tên rỗng hoặc toàn khoảng trắng bị từ chối', () => {
  const result = validateProduct({ name: '   ', price: '350000' });
  assert.equal(result.ok, false);
  assert.equal(result.errors.name, 'Vui lòng nhập tên mẫu hoa');
});

test('dữ liệu hợp lệ tối thiểu được chấp nhận', () => {
  const result = validateProduct({ name: 'Hoa hồng', price: '350000' });
  assert.deepEqual(result, { ok: true, errors: {} });
});

test('giá dạng số được chấp nhận', () => {
  assert.equal(validateProduct({ name: 'Hoa hồng', price: 350000 }).ok, true);
});

test('giá có dấu chấm hoặc âm hoặc rỗng bị từ chối', () => {
  for (const price of ['350.000', '-5', '', 'abc', null]) {
    const result = validateProduct({ name: 'Hoa hồng', price });
    assert.equal(result.ok, false, `giá ${String(price)} phải bị từ chối`);
    assert.equal(result.errors.price, 'Giá phải là số nguyên từ 0 trở lên');
  }
});

test('giá cũ lớn hơn giá bán được chấp nhận', () => {
  const result = validateProduct({ name: 'Hoa', price: '350000', old_price: '400000' });
  assert.equal(result.ok, true);
});

test('giá cũ nhỏ hơn hoặc bằng giá bán bị từ chối', () => {
  for (const oldPrice of ['300000', '350000']) {
    const result = validateProduct({ name: 'Hoa', price: '350000', old_price: oldPrice });
    assert.equal(result.ok, false);
    assert.equal(result.errors.oldPrice, 'Giá cũ phải lớn hơn giá bán');
  }
});

test('bỏ trống giá cũ là hợp lệ', () => {
  const result = validateProduct({ name: 'Hoa', price: '350000', old_price: '' });
  assert.equal(result.ok, true);
  assert.equal(result.errors.oldPrice, undefined);
});
