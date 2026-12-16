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
  const setText = (id, value, label) => {
    const node = document.getElementById(id);
    if (!value) {
      node.closest('li')?.setAttribute('hidden', '');
      return;
    }
    node.textContent = label ? `${label}: ${value}` : value;
  };

  const zaloRow = document.getElementById('contact-zalo').closest('li');
  if (zaloHref) {
    const zalo = document.getElementById('contact-zalo');
    zalo.href = zaloHref;
    zalo.textContent = config.zalo || 'Nhắn mình qua Zalo';
    zalo.hidden = false;
    zaloRow.hidden = false;
    const heroZalo = document.getElementById('hero-zalo');
    heroZalo.href = zaloHref;
    heroZalo.hidden = false;
  } else {
    zaloRow.hidden = true;
  }

  setText('contact-phone', config.phone);
  setText('contact-address', config.address);
  setText('contact-hours', config.hours);

  const facebook = document.getElementById('contact-facebook');
  if (config.facebookUrl) {
    facebook.href = config.facebookUrl;
    facebook.hidden = false;
  } else {
    facebook.closest('li')?.setAttribute('hidden', '');
  }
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
  // Nút Zalo trên card sản phẩm
  const zaloButton = event.target.closest('.btn-zalo:not(.btn-order)');
  if (zaloButton) {
    const ok = await copyText(orderMessage(zaloButton.dataset.name));
    showToast(ok ? 'Đã chép tên mẫu — dán vào chat nhé' : 'Không chép được, bạn tự gõ tên mẫu nhé');
    if (zaloHref) window.open(zaloHref, '_blank', 'noopener');
    else showToast('Chưa có số Zalo. Bạn điền số trong js/config.js nhé.');
    return;
  }

  // Nút Gửi đơn đặt hàng trên modal xem chi tiết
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
