// Tạo chuỗi HTML cho các trạng thái của trang khách.
// Không chạm DOM ở đây để có thể test bằng node --test.

import { formatVnd } from './format.js';

const FLOWER_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="6" fill="#e8b4b8"/>
  <ellipse cx="32" cy="18" rx="8" ry="13" fill="#f2cdd0"/>
  <ellipse cx="46" cy="32" rx="13" ry="8" fill="#f2cdd0"/>
  <ellipse cx="32" cy="46" rx="8" ry="13" fill="#f2cdd0"/>
  <ellipse cx="18" cy="32" rx="13" ry="8" fill="#f2cdd0"/>
</svg>`;

export function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderCard(product) {
  const item = product ?? {};
  const name = escapeHtml(item.name);
  const category = escapeHtml(item.category);
  const price = formatVnd(item.price) || 'Liên hệ';
  const oldPrice = item.old_price !== null && item.old_price !== undefined && item.old_price !== ''
  
    ? formatVnd(item.old_price)
    : '';
  const description = escapeHtml(item.description || '');
  const material = escapeHtml(item.material || '');
  const occasion = escapeHtml(item.occasion || '');

  const media = item.image_url
    ? `<div class="card-media"><img src="${escapeHtml(item.image_url)}" alt="${name}" loading="lazy" decoding="async"></div>`
    : `<div class="card-media card-placeholder" data-placeholder="true">${FLOWER_SVG}<span>Ảnh đang cập nhật</span></div>`;

  return `<article class="card" data-id="${escapeHtml(item.id ?? '')}">
    ${media}
    <div class="card-body">
      ${category ? `<p class="card-category">${category}</p>` : ''}
      <h3 class="card-name">${name}</h3>
      <p class="card-price">${oldPrice ? `<del>${escapeHtml(oldPrice)}</del>` : ''}<strong>${escapeHtml(price)}</strong></p>
      ${description ? `<p class="card-description">${description}</p>` : ''}
      ${material ? `<p class="card-detail"><strong>Chất liệu:</strong> ${material}</p>` : ''}
      ${occasion ? `<p class="card-detail"><strong>Dịp tặng:</strong> ${occasion}</p>` : ''}
      <button class="btn-zalo" type="button" data-name="${name}">Nhắn Zalo để đặt</button>
    </div>
  </article>`;
}

export function renderSkeleton(count) {
  const n = Number.isInteger(count) && count > 0 ? count : 4;
  return Array.from({ length: n }, () => '<div class="card skeleton"></div>').join('');
}

export function renderEmptyState() {
  return `<div class="state-panel">
    <p>Chưa có mẫu hoa nào.</p>
    <p>Bạn nhắn Zalo cho tiệm để được tư vấn mẫu hoa theo yêu cầu nhé.</p>
  </div>`;
}

export function renderErrorState(message) {
  return `<div class="state-panel" role="alert">
    <p>${escapeHtml(message || 'Không tải được danh sách mẫu hoa.')}</p>
    <button class="btn-retry" type="button">Thử lại</button>
  </div>`;
}

export function renderBanner(text) {
  return `<div class="demo-banner" role="status">${escapeHtml(text)}</div>`;
}

export function renderOrderForm(product) {
  const item = product ?? {};
  const name = escapeHtml(item.name);
  const category = escapeHtml(item.category);
  const price = formatVnd(item.price) || 'Liên hệ';
  const oldPrice = item.old_price !== null && item.old_price !== undefined && item.old_price !== ''
    ? formatVnd(item.old_price)
    : '';
  const description = escapeHtml(item.description || '');
  const material = escapeHtml(item.material || '');
  const occasion = escapeHtml(item.occasion || '');

  return `<section class="modal order-modal" role="dialog" aria-modal="true" aria-labelledby="order-title" style="position:relative;">
    <div class="modal-inner" style="position:relative;">
      <button class="modal-close" type="button" aria-label="Đóng form đặt hàng" style="position:absolute; top:12px; right:12px; z-index:10; background:rgba(255,255,255,0.85); box-shadow:0 2px 8px rgba(0,0,0,0.15);">×</button>
      <div class="modal-body">
        <h2 id="order-title" class="modal-name">Đặt mẫu hoa</h2>
        <p class="order-product">${name} ${category ? `(${category})` : ''}</p>
        <p class="order-price">${oldPrice ? `<del>${escapeHtml(oldPrice)}</del> ` : ''}<strong>${escapeHtml(price)}</strong></p>
        ${description ? `<p class="order-description">${description}</p>` : ''}
        ${material ? `<p class="order-detail"><strong>Chất liệu:</strong> ${material}</p>` : ''}
        ${occasion ? `<p class="order-detail"><strong>Dịp tặng:</strong> ${occasion}</p>` : ''}
        <form class="order-form" data-product-id="${escapeHtml(item.id ?? '')}" novalidate>
          <input type="hidden" name="productName" value="${name}">
          <div class="form-field">
            <label for="order-fullName">Họ và tên <span class="required">*</span></label>
            <input type="text" id="order-fullName" name="fullName" required maxlength="100">
          </div>
          <div class="form-field">
            <label for="order-phone">Số điện thoại <span class="required">*</span></label>
            <input type="tel" id="order-phone" name="phone" required maxlength="20" placeholder="090xxxxxxx">
          </div>
          <div class="form-field">
            <label for="order-address">Địa Chỉ<span class="required">*</span></label>
            <input type="text" id="order-address" name="address" required maxlength="100" placeholder="Nhập địa chỉ của bạn">
          </div>
          <div class="form-field">
            <label for="order-message">Lời nhắn (tùy chọn)</label>
            <textarea id="order-message" name="message" rows="3" maxlength="500"></textarea>
          </div>
          <div class="form-actions">
            <button type="button" class="btn-cancel">Hủy</button>
            <button type="submit" class="btn-submit">Gửi đơn hàng</button>
          </div>
        </form>
      </div>
    </div>
  </section>`;
}

export function renderModal(product) {
  const item = product ?? {};
  const name = escapeHtml(item.name);
  const category = escapeHtml(item.category);
  const price = formatVnd(item.price) || 'Liên hệ';
  const oldPrice = item.old_price !== null && item.old_price !== undefined && item.old_price !== ''
    ? formatVnd(item.old_price)
    : '';
  const description = escapeHtml(item.description || '');
  const material = escapeHtml(item.material || '');
  const occasion = escapeHtml(item.occasion || '');

  const media = item.image_url
    ? `<div class="modal-media"><img src="${escapeHtml(item.image_url)}" alt="${name}" loading="lazy" decoding="async"></div>`
    : `<div class="modal-media card-placeholder" data-placeholder="true">${FLOWER_SVG}<span>Ảnh đang cập nhật</span></div>`;

  return `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="position:relative;">
    <div class="modal-inner" style="position:relative;">
      <button class="modal-close" type="button" aria-label="Đóng cửa sổ chi tiết" style="position:absolute; top:12px; right:12px; z-index:10; background:rgba(255,255,255,0.85); box-shadow:0 2px 8px rgba(0,0,0,0.15);">×</button>
      ${media}
      <div class="modal-body">
        <h2 id="modal-title" class="modal-name">${name}</h2>
        ${category ? `<p class="modal-category">${category}</p>` : ''}
        <p class="modal-price">${oldPrice ? `<del>${escapeHtml(oldPrice)}</del>` : ''}<strong>${escapeHtml(price)}</strong></p>
        ${description ? `<p class="modal-description">${description}</p>` : ''}
        ${material ? `<p class="modal-detail"><strong>Chất liệu:</strong> ${material}</p>` : ''}
        ${occasion ? `<p class="modal-detail"><strong>Dịp tặng:</strong> ${occasion}</p>` : ''}
        <p class="order-hint">Vui lòng bấm nút "Nhắn Zalo để đặt" ở sản phẩm để điền thông tin đặt hàng.</p>
      </div>
    </div>
  </section>`;
}
