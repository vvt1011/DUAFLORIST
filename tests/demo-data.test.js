import { test } from 'node:test';
import assert from 'node:assert/strict';

import { demoProducts } from '../js/demo-data.js';

test('có đúng 4 mẫu hoa mẫu', () => {
  assert.equal(demoProducts.length, 4);
});

test('mỗi mẫu mẫu có đủ trường bắt buộc và hợp lệ', () => {
  for (const item of demoProducts) {
    assert.equal(typeof item.id, 'string');
    assert.ok(item.id.length > 0, 'id không được rỗng');
    assert.equal(typeof item.name, 'string');
    assert.ok(item.name.trim().length > 0, 'tên không được rỗng');
    assert.equal(typeof item.category, 'string');
    assert.ok(item.category.trim().length > 0, 'danh mục không được rỗng');
    assert.ok(Number.isInteger(item.price), 'giá phải là số nguyên');
    assert.ok(item.price >= 0, 'giá không âm');
    assert.equal(item.image_url, null);
    assert.equal(item.is_visible, true);
  }
});

test('có đúng 2 mẫu hoa sáp và 2 mẫu hoa lụa', () => {
  const sap = demoProducts.filter((item) => item.category === 'Hoa sáp');
  const lua = demoProducts.filter((item) => item.category === 'Hoa lụa');
  assert.equal(sap.length, 2);
  assert.equal(lua.length, 2);
});

test('mọi mẫu đều có giá cũ lớn hơn giá bán', () => {
  for (const item of demoProducts) {
    assert.ok(item.old_price > item.price, `${item.name} phải có giá cũ lớn hơn giá bán`);
  }
});
