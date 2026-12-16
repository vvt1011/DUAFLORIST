import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ALL, visibleProducts, categoriesOf, filterProducts } from '../js/products.js';

const list = [
  { name: 'A', category: 'Hoa sáp', is_visible: true },
  { name: 'B', category: 'Hoa lụa', is_visible: false },
  { name: 'C', category: 'Hoa sáp' },
  { name: 'D', category: 'Hoa tươi', is_visible: true },
];

test('visibleProducts bỏ mẫu đã ẩn, giữ mẫu thiếu cờ', () => {
  const result = visibleProducts(list);
  assert.equal(result.length, 3);
  assert.deepEqual(result.map((item) => item.name), ['A', 'C', 'D']);
});

test('categoriesOf gom danh mục duy nhất theo thứ tự xuất hiện', () => {
  assert.deepEqual(categoriesOf(list), ['Hoa sáp', 'Hoa lụa', 'Hoa tươi']);
});

test('categoriesOf bỏ danh mục rỗng', () => {
  assert.deepEqual(categoriesOf([{ category: '' }, { category: '  ' }, { category: 'Hoa sáp' }]), ['Hoa sáp']);
  assert.deepEqual(categoriesOf([]), []);
});

test('filterProducts với Tất cả trả nguyên danh sách', () => {
  assert.equal(filterProducts(list, ALL).length, list.length);
});

test('filterProducts lọc đúng một danh mục', () => {
  assert.deepEqual(
    filterProducts(list, 'Hoa sáp').map((item) => item.name),
    ['A', 'C'],
  );
});

test('filterProducts với danh mục không tồn tại trả mảng rỗng', () => {
  assert.deepEqual(filterProducts(list, 'Hoa giấy'), []);
});
