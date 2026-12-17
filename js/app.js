// Trang khách: nạp danh sách mẫu hoa và gắn các nút tương tác.

import { config } from './config.js';
import { demoProducts } from './demo-data.js';
import { zaloUrl, orderMessage } from './format.js';
import { ALL, visibleProducts, categoriesOf, filterProducts } from './products.js';
import {
  escapeHtml,
  renderCard,
  renderSkeleton,
  renderEmptyState,
  renderErrorState,
  renderBanner,
  renderModal,
  renderOrderForm,
} from './render.js';
import { isConfigured, listProducts } from './api.js';

const grid = document.getElementById('grid');
const filters = document.getElementById('filters');
const banner = document.getElementById('banner');
const toast = document.getElementById('toast');
const zaloHref = zaloUrl(config.zalo);

const modal = document.createElement('section');
modal.id = 'product-modal';
modal.className = 'modal';
modal.hidden = true;
document.body.appendChild(modal);

const orderModal = document.createElement('section');
orderModal.id = 'order-modal';
orderModal.className = 'modal';
orderModal.hidden = true;
document.body.appendChild(orderModal);

let products = [];
let currentCategory = ALL;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  }
}

function fillContact() {
  const effectiveZalo = config.zalo || '0354972671';
  const effectivePhone = config.phone || '035 497 2671';
  const effectiveAddress = config.address || '128 Đường Hoa, Phường 1, TP.HCM';
  const effectiveHours = config.hours || '08:00 - 21:00 (Mỗi ngày)';
  const effectiveFb = config.facebookUrl || 'https://facebook.com';

  const zaloRow = document.getElementById('contact-zalo').closest('li');
  const zalo = document.getElementById('contact-zalo');
  zalo.href = zaloUrl(effectiveZalo) || '#';
  zalo.textContent = effectiveZalo;
  zalo.hidden = false;
  zaloRow.hidden = false;

  const heroZalo = document.getElementById('hero-zalo');
  heroZalo.href = zaloUrl(effectiveZalo) || '#';
  heroZalo.hidden = false;

  document.getElementById('contact-phone').textContent = effectivePhone;
  document.getElementById('contact-address').textContent = effectiveAddress;
  document.getElementById('contact-hours').textContent = effectiveHours;

  const facebook = document.getElementById('contact-facebook');
  facebook.href = effectiveFb;
  facebook.hidden = false;
  facebook.closest('li').hidden = false;
}

function fillBanner() {
  if (!isConfigured()) {
    banner.innerHTML = renderBanner('Đang xem dữ liệu mẫu — chưa nối Supabase. Xem SETUP.md để nối thật.');
  }
}

function renderFilters() {
  const categories = categoriesOf(products);
  if (categories.length < 2) {
    filters.innerHTML = '';
    return;
  }
  const options = [ALL, ...categories];
  filters.innerHTML = options.map((category) => {
    const safe = escapeHtml(category);
    return `<button type="button" data-category="${safe}" aria-pressed="${category === currentCategory}">${safe}</button>`;
  }).join('');
}

function renderGrid() {
  const shown = filterProducts(visibleProducts(products), currentCategory);
  grid.innerHTML = shown.length ? shown.map(renderCard).join('') : renderEmptyState();
}

function openModal(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;
  modal.innerHTML = renderModal(product);
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  const close = modal.querySelector('.modal-close');
  if (close) close.addEventListener('click', closeModal, { once: true });
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  const onEscape = (event) => {
    if (event.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', onEscape);
    }
  };
  document.addEventListener('keydown', onEscape);
}

function closeModal() {
  modal.hidden = true;
  modal.innerHTML = '';
  document.body.style.overflow = '';
}

function openOrderForm(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;
  orderModal.innerHTML = renderOrderForm(product);
  orderModal.hidden = false;
  document.body.style.overflow = 'hidden';

  const close = orderModal.querySelector('.modal-close');
  if (close) close.addEventListener('click', closeOrderForm, { once: true });
  const cancelBtn = orderModal.querySelector('.btn-cancel');
  if (cancelBtn) cancelBtn.addEventListener('click', closeOrderForm, { once: true });
  orderModal.addEventListener('click', (event) => {
    if (event.target === orderModal) closeOrderForm();
  });

  const form = orderModal.querySelector('.order-form');
  form.addEventListener('submit', handleOrderSubmit, { once: true });

  const onEscape = (event) => {
    if (event.key === 'Escape') {
      closeOrderForm();
      document.removeEventListener('keydown', onEscape);
    }
  };
  document.addEventListener('keydown', onEscape);
}

function closeOrderForm() {
  orderModal.hidden = true;
  orderModal.innerHTML = '';
  document.body.style.overflow = '';
}

async function handleOrderSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const productId = form.dataset.productId;
  const product = products.find((item) => item.id === productId);
  const fullName = form.fullName?.value?.trim() || '';
  const phone = form.phone?.value?.trim() || '';
  const message = form.message?.value?.trim() || '';

  if (!fullName || !phone) {
    showToast('Vui lòng điền họ tên và số điện thoại.');
    return;
  }

  const msg = `Đặt mẫu: ${escapeHtml(product?.name ?? '')}\nTên: ${escapeHtml(fullName)}\nSĐT: ${escapeHtml(phone)}${message ? `\nLời nhắn: ${escapeHtml(message)}` : ''}`;
  const ok = await copyText(msg);
  showToast(ok ? 'Đã chép thông tin đơn hàng — dán vào chat Zalo nhé' : 'Không chép được, bạn tự sao chép nhé');

  closeOrderForm();
  if (zaloHref) window.open(zaloHref, '_blank', 'noopener');
}

async function load() {
  grid.innerHTML = renderSkeleton(4);
  try {
    products = isConfigured() ? await listProducts() : demoProducts;
    if (!products.some((item) => item.category === currentCategory)) currentCategory = ALL;
    renderFilters();
    renderGrid();
  } catch (error) {
    grid.innerHTML = renderErrorState('Không tải được danh sách mẫu hoa. Kiểm tra kết nối rồi thử lại.');
    const retry = grid.querySelector('.btn-retry');
    if (retry) retry.addEventListener('click', load);
    console.error('Lỗi khi tải mẫu hoa:', error);
  }
}

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-category]');
  if (!button) return;
  currentCategory = button.dataset.category;
  renderFilters();
  renderGrid();
});

grid.addEventListener('click', async (event) => {
  // Nút Zalo trên card sản phẩm -> hiện form điền thông tin trước
  const zaloButton = event.target.closest('.btn-zalo:not(.btn-order)');
  if (zaloButton) {
    const card = event.target.closest('.card[data-id]');
    if (card) openOrderForm(card.dataset.id);
    return;
  }

  // Nút Gửi đơn đặt hàng trên modal xem chi tiết -> hiện form điền thông tin
  const orderButton = event.target.closest('.btn-order');
  if (orderButton) {
    const card = event.target.closest('.card[data-id]');
    if (card) openOrderForm(card.dataset.id);
    return;
  }

  // Click vào card -> mở modal xem chi tiết
  const card = event.target.closest('.card[data-id]');
  if (card) openModal(card.dataset.id);
});

grid.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const media = img.closest('.card-media');
  if (!media || media.dataset.placeholder) return;
  media.classList.add('card-placeholder');
  media.dataset.placeholder = 'true';
  img.replaceWith(Object.assign(document.createElement('span'), { textContent: 'Ảnh đang cập nhật' }));
}, true);

fillContact();
fillBanner();
load();
