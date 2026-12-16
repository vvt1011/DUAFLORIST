import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  escapeHtml,
  renderCard,
  renderSkeleton,
  renderEmptyState,
  renderErrorState,
  renderBanner,
  renderModal,
} from '../js/render.js';

const product = {
  name: 'Hoa hồng trắng sáp kèm quà tặng',
  category: 'Hoa sáp',
  price: 350000,
  old_price: 400000,
  image_url: null,
  description: 'Bó hoa hồng trắng làm từ sáp cao cấp, không héo, giữ ngọt ngào trong nhiều năm.',
  material: 'Hoa sáp cao cấp',
  occasion: 'Sinh nhật · Lễ tốt nghiệp',
};

test('renderCard hiện tên, giá, giá cũ và danh mục', () => {
  const html = renderCard(product);
  assert.ok(html.includes('Hoa hồng trắng sáp kèm quà tặng'));
  assert.ok(html.includes('350.000₫'));
  assert.ok(html.includes('400.000₫'));
  assert.ok(html.includes('Hoa sáp'));
});

test('renderCard dùng khung chờ khi chưa có ảnh', () => {
  assert.ok(renderCard(product).includes('data-placeholder="true"'));
});

test('renderCard không bao giờ hiện NaN hay undefined khi giá thiếu', () => {
  const html = renderCard({ ...product, price: null, old_price: undefined });
  assert.ok(!html.includes('NaN'));
  assert.ok(!html.includes('undefined'));
});

test('renderCard escape HTML trong tên mẫu', () => {
  const html = renderCard({ ...product, name: '<b>x</b>' });
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;'));
});

test('renderCard có nút nhắn Zalo kèm tên mẫu', () => {
  const html = renderCard(product);
  assert.ok(html.includes('class="btn-zalo"'));
  assert.ok(html.includes('data-name="Hoa hồng trắng sáp kèm quà tặng"'));
});

test('renderErrorState có thông báo và nút thử lại', () => {
  const html = renderErrorState('Không tải được danh sách mẫu hoa');
  assert.ok(html.includes('Không tải được danh sách mẫu hoa'));
  assert.ok(html.includes('Thử lại'));
});

test('renderEmptyState báo chưa có mẫu hoa', () => {
  assert.ok(renderEmptyState().includes('Chưa có mẫu hoa'));
});

test('renderSkeleton tạo đúng số khung chờ', () => {
  const html = renderSkeleton(3);
  assert.equal((html.match(/class="card skeleton"/g) || []).length, 3);
});

test('renderBanner có role status', () => {
  const html = renderBanner('Đang xem dữ liệu mẫu');
  assert.ok(html.includes('Đang xem dữ liệu mẫu'));
  assert.ok(html.includes('role="status"'));
});

test('escapeHtml thay ký tự nguy hiểm', () => {
  assert.equal(escapeHtml('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('renderModal hiển thị tên, mô tả, chất liệu và dịp tặng', () => {
  const html = renderModal(product);
  assert.ok(html.includes('Hoa hồng trắng sáp kèm quà tặng'));
  assert.ok(html.includes('Hoa sáp'));
  assert.ok(html.includes('Hoa sáp cao cấp'));
  assert.ok(html.includes('Sinh nhật · Lễ tốt nghiệp'));
});

test('renderModal hiển thị giá và nút nhắn Zalo', () => {
  const html = renderModal(product);
  assert.ok(html.includes('350.000₫'));
  assert.ok(html.includes('400.000₫'));
  assert.ok(html.includes('class="btn-zalo"'));
  assert.ok(html.includes('data-name="Hoa hồng trắng sáp kèm quà tặng"'));
});

test('renderModal có nút đóng và backdrop', () => {
  const html = renderModal(product);
  assert.ok(html.includes('aria-label="Đóng"') || html.includes('aria-label="Đóng cửa sổ chi tiết"'));
  assert.ok(html.includes('class="modal-backdrop"') || html.includes('class="modal"'));
});

test('renderModal escape HTML trong tên mẫu', () => {
  const html = renderModal({ ...product, name: '<b>x</b>' });
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;'));
});
