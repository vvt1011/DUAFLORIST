import { test } from 'node:test';
import assert from 'node:assert/strict';

import { demoProducts } from '../js/demo-data.js';

const REQUIRED_CATEGORIES = ['Hoa sáp', 'Hoa lụa', 'Hoa tươi'];

test('có đủ mẫu hoa cho mỗi danh mục chính', () => {
  for (const category of REQUIRED_CATEGORIES) {
    assert.ok(
      demoProducts.some((item) => item.category === category),
      `thiếu mẫu hoa danh mục ${category}`
    );
  }
});

test('tổng số mẫu hoa đủ lớn để trưng bày lưới sản phẩm', () => {
  assert.ok(demoProducts.length >= 8, 'cần ít nhất 8 mẫu hoa');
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
    assert.ok(item.old_price > item.price, `${item.name} phải có giá cũ lớn hơn giá bán`);
    assert.equal(typeof item.description, 'string');
    assert.ok(item.description.trim().length > 0, 'mô tả không được rỗng');
    assert.equal(typeof item.material, 'string');
    assert.ok(item.material.trim().length > 0, 'chất liệu không được rỗng');
    assert.equal(typeof item.occasion, 'string');
    assert.ok(item.occasion.trim().length > 0, 'dịp tặng không được rỗng');
    assert.equal(item.is_visible, true);
  }
});

test('mọi mẫu đều có giá cũ lớn hơn giá bán', () => {
  for (const item of demoProducts) {
    assert.ok(item.old_price > item.price, `${item.name} phải có giá cũ lớn hơn giá bán`);
  }
});

test('có ít nhất 2 mẫu trong mỗi danh mục chính', () => {
  for (const category of REQUIRED_CATEGORIES) {
    const count = demoProducts.filter((item) => item.category === category).length;
    assert.ok(count >= 2, `danh mục ${category} chỉ có ${count} mẫu, cần ít nhất 2`);
  }
});
