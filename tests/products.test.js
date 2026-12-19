import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ALL, visibleProducts, categoriesOf, filterProducts, paginate } from '../js/products.js';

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

test('paginate chia trang và trả trang hiện tại hợp lệ', () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(paginate(items, 1, 2), { items: [1, 2], totalPages: 3, page: 1 });
  assert.deepEqual(paginate(items, 2, 2), { items: [3, 4], totalPages: 3, page: 2 });
  assert.deepEqual(paginate(items, 3, 2), { items: [5], totalPages: 3, page: 3 });
});

test('paginate chặn trang vượt biên và rỗng', () => {
  const items = [1, 2, 3];
  assert.deepEqual(paginate(items, 0, 2), { items: [1, 2], totalPages: 2, page: 1 });
  assert.deepEqual(paginate(items, 99, 2), { items: [3], totalPages: 2, page: 2 });
  assert.deepEqual(paginate([], 1, 8), { items: [], totalPages: 1, page: 1 });
});
