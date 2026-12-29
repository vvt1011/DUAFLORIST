// Trang khách: nạp danh sách mẫu hoa và gắn các nút tương tác.

import { config } from './config.js';
import { demoProducts } from './demo-data.js';
import { flowerMeanings, flowerTypes } from './meanings.js';
import { zaloUrl, orderMessage } from './format.js';
import { ALL, visibleProducts, categoriesOf, filterProducts, paginate } from './products.js';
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
import { isConfigured, listProducts, listMeanings } from './api.js';
import { renderChatUI } from './chat.js';

const grid = document.getElementById('grid');
const filters = document.getElementById('filters');
const banner = document.getElementById('banner');
const toast = document.getElementById('toast');
const searchInput = document.getElementById('search-input');
const btnOpenMeanings = document.getElementById('btn-open-meanings');
const meaningsModal = document.getElementById('meanings-modal');
const meaningsList = document.getElementById('meanings-list');
const pagination = document.getElementById('pagination');
const zaloHref = zaloUrl(config.zalo);

const PAGE_SIZE = 8;

// Loại hoa đang được chọn trong cẩm nang (null = đang chọn loại)
let meaningType = null;

// Ý nghĩa hoa (nạp từ Supabase nếu có, ngược lại dùng dữ liệu tĩnh)
let meanings = [];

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
let currentSearch = '';
let currentPage = 1;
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
  const effectiveAddress = config.address || '12 Vũ Như Tô, P.Thành Đông, TP.Hải Phòng';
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
  const addressEl = document.getElementById('contact-address');
  addressEl.textContent = effectiveAddress;
  addressEl.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(effectiveAddress)}`;

  const mapFrame = document.getElementById('contact-map-frame');
  if (mapFrame) {
    mapFrame.src = `https://www.google.com/maps?q=${encodeURIComponent(effectiveAddress)}&z=18&output=embed`;
  }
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
  let shown = filterProducts(visibleProducts(products), currentCategory);
  
  if (currentSearch) {
    const query = currentSearch.toLowerCase();
    shown = shown.filter(p => p.name.toLowerCase().includes(query));
  }
  
  const page = paginate(shown, currentPage, PAGE_SIZE);
  currentPage = page.page;

  const cardsHtml = page.items.map((item, i) => {
    const stagger = ((i % 8) + 1);
    const html = renderCard(item);
    // Inject staggered attribute into card element for animation
    return html.replace('<article', `<article data-stagger="${stagger}"`);
  });
  
  grid.innerHTML = cardsHtml.length ? cardsHtml.join('') : renderEmptyState();
  renderPagination(page.page, page.totalPages);
}

function renderPagination(page, totalPages) {
  if (!pagination) return;
  if (totalPages <= 1) {
    pagination.innerHTML = '';
    pagination.hidden = true;
    return;
  }

  const btn = (label, target, { active = false, disabled = false, aria = '' } = {}) => {
    const ariaLabel = aria ? ` aria-label="${aria}"` : '';
    return `<button type="button" class="page-btn${active ? ' is-active' : ''}" data-page="${target}" ${disabled ? 'disabled' : ''}${active ? ' aria-current="page"' : ''}${ariaLabel}>${label}</button>`;
  };

  let html = '';
  html += btn('‹', page - 1, { disabled: page === 1, aria: 'Trang trước' });
  for (let i = 1; i <= totalPages; i += 1) {
    html += btn(String(i), i, { active: i === page });
  }
  html += btn('›', page + 1, { disabled: page === totalPages, aria: 'Trang sau' });

  pagination.innerHTML = html;
  pagination.hidden = false;
}

function renderMeaningsList(type) {
  const items = meanings.filter(m => m.type === type);
  const backBtnHtml = `
    <div class="meaning-back-bar">
      <button type="button" class="btn-back-types">
        ← Chọn loại hoa khác
      </button>
    </div>
  `;

  if (!items.length) {
    meaningsList.innerHTML = backBtnHtml + '<p class="empty" style="text-align:center; padding:20px; color:var(--muted);">Chưa có ý nghĩa cho loại này.</p>';
  } else {
    meaningsList.innerHTML = backBtnHtml + items.map(m => `
      <div class="meaning-item">
        <div class="meaning-flower-img">
          <img src="${escapeHtml(m.image_url || m.image)}" alt="${escapeHtml(m.name)}" loading="lazy">
        </div>
        <div class="meaning-text">
          <h4>${escapeHtml(m.name)}</h4>
          <p>${escapeHtml(m.meaning)}</p>
        </div>
      </div>
    `).join('');
  }

  const btnBack = meaningsList.querySelector('.btn-back-types');
  if (btnBack) {
    btnBack.addEventListener('click', () => {
      openMeanings();
    });
  }
}

function renderMeaningsTypeSelection() {
  meaningsList.innerHTML = `
    <div class="meaning-types">
      <p class="meaning-types-title">Chọn loại hoa để xem ý nghĩa</p>
      ${flowerTypes.map(t => `
        <button type="button" class="meaning-type-btn" data-type="${escapeHtml(t.key)}">
          ${t.symbol} ${escapeHtml(t.label)}
        </button>
      `).join('')}
    </div>
  `;

  meaningsList.querySelectorAll('.meaning-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      meaningType = btn.dataset.type;
      const header = meaningsModal.querySelector('.modal-header h2');
      if (header) header.textContent = `Ý nghĩa hoa ${flowerTypes.find(t => t.key === meaningType)?.label}`;
      renderMeaningsList(meaningType);
    });
  });
}

function openMeanings() {
  meaningType = null;
  renderMeaningsTypeSelection();
  const header = meaningsModal.querySelector('.modal-header h2');
  if (header) header.textContent = 'Cẩm nang ý nghĩa hoa';
  meaningsModal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeMeanings() {
  meaningType = null;
  meaningsModal.hidden = true;
  document.body.style.overflow = '';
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
  const address = form.address?.value?.trim() || '';
  const message = form.message?.value?.trim() || '';

  if (!fullName || !phone || !address) {
    showToast('Vui lòng điền họ tên, số điện thoại và địa chỉ.');
    return;
  }

  const msg = `Đặt mẫu: ${product?.name ?? ''}\nTên: ${fullName}\nSĐT: ${phone}\nĐịa chỉ: ${address}${message ? `\nLời nhắn: ${message}` : ''}`;
  const ok = await copyText(msg);
  const target = zaloUrl(config.zalo || '0354972671', msg);
  showToast(ok
    ? 'Đã chép thông tin đơn hàng — đang mở Zalo (nếu ô chat chưa có sẵn nội dung, bạn chỉ cần dán).'
    : 'Đang mở Zalo — nếu ô chat chưa có sẵn nội dung, bạn dán thông tin đã điền giúp mình nhé.');

  closeOrderForm();
  if (target) window.location.href = target;
}

async function loadMeanings() {
  try {
    meanings = isConfigured() ? await listMeanings() : [...flowerMeanings];
  } catch (error) {
    console.error('Lỗi khi tải ý nghĩa hoa:', error);
    meanings = [...flowerMeanings];
  }
}

async function load() {
  grid.innerHTML = renderSkeleton(4);
  await loadMeanings();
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
  currentPage = 1;
  renderFilters();
  renderGrid();
});

searchInput.addEventListener('input', (event) => {
  currentSearch = event.target.value.trim();
  currentPage = 1;
  renderGrid();
});

pagination.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-page]');
  if (!button || button.disabled) return;
  currentPage = Number(button.dataset.page);
  renderGrid();
  document.getElementById('models')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

btnOpenMeanings.addEventListener('click', openMeanings);

meaningsModal.querySelector('.modal-close').addEventListener('click', closeMeanings);
meaningsModal.addEventListener('click', (event) => {
  if (event.target === meaningsModal) closeMeanings();
});

grid.addEventListener('click', async (event) => {
  // Nút Zalo trên card sản phẩm -> hiện form điền thông tin trước
  const zaloButton = event.target.closest('.btn-zalo:not(.btn-order)');
  if (zaloButton) {
    const card = event.target.closest('.card[data-id]');
    if (card) openOrderForm(card.dataset.id);
    return;
  }

  // Nút Gửi đơn đặt hàng trên modal xem chi tiết -> nhắc khách dùng nút Nhắn Zalo để đặt
  const orderHintButton = event.target.closest('.btn-order-hint');
  if (orderHintButton) {
    showToast('Vui lòng bấm nút "Nhắn Zalo để đặt" ở sản phẩm để điền thông tin đặt hàng.');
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
renderChatUI();
