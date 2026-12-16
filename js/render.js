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

  const media = item.image_url
    ? `<div class="card-media"><img src="${escapeHtml(item.image_url)}" alt="${name}" loading="lazy" decoding="async"></div>`
    : `<div class="card-media card-placeholder" data-placeholder="true">${FLOWER_SVG}<span>Ảnh đang cập nhật</span></div>`;

  return `<article class="card">
    ${media}
    <div class="card-body">
      ${category ? `<p class="card-category">${category}</p>` : ''}
      <h3 class="card-name">${name}</h3>
      <p class="card-price">${oldPrice ? `<del>${escapeHtml(oldPrice)}</del>` : ''}<strong>${escapeHtml(price)}</strong></p>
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
