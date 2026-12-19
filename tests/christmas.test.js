import { test } from 'node:test';
import assert from 'node:assert/strict';

import { trackClick, burstPoints, initChristmasEffects } from '../js/christmas.js';

function createFakeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value))
  };
}

function createFakeDom() {
  const listeners = {};
  const layer = {
    children: [],
    get childElementCount() { return this.children.length; },
    append(node) { this.children.push(node); },
    replaceChildren() { this.children = []; }
  };
  const body = {
    tag: 'body',
    child: null,
    children: [],
    append(node) {
      this.child = node;
      this.children.push(node);
    }
  };
  const nodes = { grid: {}, 'christmas-effects': layer };
  const doc = {
    body,
    getElementById: (id) => nodes[id] ?? null,
    querySelector: (sel) => (sel === 'body' ? body : null),
    createElement: (tag) => ({
      tag,
      className: '',
      textContent: '',
      innerHTML: '',
      style: { values: {}, setProperty(key, value) { this.values[key] = value; } },
      addEventListener() {},
      remove() {}
    }),
    addEventListener: (type, handler) => { listeners[type] = handler; }
  };
  return { doc, listeners, layer, body };
}

function clickEvent(onCard) {
  return {
    target: { closest: (selector) => (selector === '.card' && onCard ? {} : null) },
    clientX: 100,
    clientY: 200,
    blocked: false,
    preventDefault() { this.blocked = true; },
    stopPropagation() { this.blocked = true; }
  };
}

test('trackClick tăng bộ đếm bình thường trước khi tới ngưỡng', () => {
  assert.deepEqual(trackClick(0, 6), { count: 1, burst: false });
  assert.deepEqual(trackClick(2, 6), { count: 3, burst: false });
});

test('trackClick reset bộ đếm và báo burst ở click thứ sáu', () => {
  assert.deepEqual(trackClick(5, 6), { count: 0, burst: true });
});

test('trackClick xử lý giá trị lưu hỏng mà không làm giao diện dừng', () => {
  assert.deepEqual(trackClick(NaN, 6), { count: 1, burst: false });
  assert.deepEqual(trackClick(999, 0), { count: 1000, burst: false });
});

test('burstPoints trả về đúng số hạt, hạt đầu ở vị trí click', () => {
  const points = burstPoints(120, 340, 3);
  assert.equal(points.length, 3);
  assert.deepEqual(points[0], { x: 120, y: 340, delay: 0, size: 12 });
});

test('burstPoints không tạo hạt khi số lượng không hợp lệ', () => {
  assert.deepEqual(burstPoints(10, 20, 0), []);
  assert.deepEqual(burstPoints(10, 20, NaN), []);
});

test('burstPoints lặp quỹ đạo sau 5 hạt và đổi kích thước sau 3 hạt', () => {
  const points = burstPoints(0, 0, 7);
  assert.deepEqual(
    { x: points[5].x, y: points[5].y, delay: points[5].delay },
    { x: points[0].x, y: points[0].y, delay: points[0].delay }
  );
  assert.equal(points[1].delay, 45);
  assert.equal(points[2].delay, 90);
  assert.equal(points[6].size, 12);
});

test('initChristmasEffects bỏ qua click ngoài card và không chặn event', () => {
  const { doc, listeners, layer } = createFakeDom();
  initChristmasEffects({ doc, storage: createFakeStorage() });
  const event = clickEvent(false);

  listeners.click(event);

  assert.equal(layer.children.length, 0);
  assert.equal(event.blocked, false);
});

test('initChristmasEffects tạo ít hạt khi click card và burst ở click thứ sáu', () => {
  const { doc, listeners, layer } = createFakeDom();
  const storage = createFakeStorage();
  initChristmasEffects({ doc, storage });

  const events = Array.from({ length: 6 }, () => clickEvent(true));
  events.forEach((event) => listeners.click(event));

  assert.equal(layer.children.length, 25);
  assert.equal(storage.getItem('duaflorist:christmas-clicks'), '0');
  assert.ok(events.every((event) => !event.blocked));
});

test('initChristmasEffects chèn thêm các biểu tượng trang trí tĩnh', () => {
  const { doc } = createFakeDom();
  // Giả lập các selector cần thiết
  const hero = { tag: 'header', className: 'hero', append(n) { this.child = n; } };
  const body = { tag: 'body', append(n) { this.child = n; } };
  doc.querySelector = (sel) => (sel === '.hero' ? hero : sel === 'body' ? body : null);

  initChristmasEffects({ doc });

  assert.ok(hero.child, 'Hero phải có vật trang trí');
  assert.equal(hero.child.className, 'christmas-santa');
});

test('initChristmasEffects chèn thiệp giáng sinh và ẩn sau 2.5s', async () => {
  const { doc, body } = createFakeDom();
  
  // Fake timer for testing
  const originalSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (cb, delay) => {
    assert.equal(delay, 2500);
    return 123;
  };

  initChristmasEffects({ doc });
  
  assert.ok(body.child, 'Thiệp phải xuất hiện');
  assert.equal(body.child.className, 'christmas-greeting');
  
  globalThis.setTimeout = originalSetTimeout;
});
