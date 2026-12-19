import { test } from 'node:test';
import assert from 'node:assert/strict';

import { flowerMeanings, flowerTypes } from '../js/meanings.js';

const REQUIRED_FIELDS = ['type', 'name', 'image', 'meaning'];

test('mỗi ý nghĩa hoa có đủ trường bắt buộc', () => {
  for (const m of flowerMeanings) {
    for (const field of REQUIRED_FIELDS) {
      assert.ok(field in m, `thiếu trường ${field} trong ý nghĩa ${m.name}`);
    }
  }
});

test('tên ý nghĩa hoa không được để trống', () => {
  for (const m of flowerMeanings) {
    assert.ok(m.name.trim().length > 0, 'tên ý nghĩa không được để trống');
  }
});

test('mỗi ý nghĩa có type hợp lệ (hoa-tuoi, hoa-sap, hoa-lua)', () => {
  const validTypes = new Set(['hoa-tuoi', 'hoa-sap', 'hoa-lua']);
  for (const m of flowerMeanings) {
    assert.ok(validTypes.has(m.type), `type không hợp lệ: ${m.type}`);
  }
});

test('có ít nhất 1 ý nghĩa cho mỗi loại hoa', () => {
  const typesPresent = new Set(flowerMeanings.map((m) => m.type));
  for (const t of ['hoa-tuoi', 'hoa-sap', 'hoa-lua']) {
    assert.ok(typesPresent.has(t), `thiếu ý nghĩa cho loại ${t}`);
  }
});

test('flowerTypes có đúng 3 loại hoa', () => {
  assert.equal(flowerTypes.length, 3);
  assert.deepEqual(
    flowerTypes.map((t) => t.key),
    ['hoa-tuoi', 'hoa-sap', 'hoa-lua'],
  );
});
