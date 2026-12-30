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
import { isConfigured, listProducts, listMeanings, listBanners, listPromos } from './api.js';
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

async function loadPromoBanners() {
  const host = document.getElementById('promo-banner');
  if (!host) return;

  try {
    const promos = await listPromos();
    if (!promos || promos.length === 0) {
      host.innerHTML = `<div style="padding:1rem; text-align:center; color:#888; font-size:0.9rem;">Chưa có ưu đãi nào.</div>`;
      return;
    }

    host.innerHTML = `
      <div style="position:relative; width:100%; height:200px; overflow:hidden; border-radius:12px; box-shadow:0 4px 12px rgba(185,116,124,0.12);">
        <div id="promo-track" style="display:flex; height:100%; transition:transform 0.5s ease-in-out;">
          ${promos.map(p => `
            <div style="flex:0 0 100%; height:100%; position:relative; background:linear-gradient(135deg, #fdf2f4 0%, #fae8eb 50%, #fbcfe8 100%); display:flex; align-items:center; justify-content:center;">
              <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.title || 'Ưu đãi')}" style="width:100%; height:100%; object-fit:cover;">
              ${p.title ? `<div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.55); color:#fff; padding:8px 12px; font-size:1rem; text-align:center; font-weight:500;">${escapeHtml(p.title)}</div>` : ''}
            </div>
          `).join('')}
        </div>
        ${promos.length > 1 ? `
          <button type="button" id="promo-prev" style="position:absolute; top:50%; left:8px; transform:translateY(-50%); background:rgba(255,255,255,0.85); border:none; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:1.1rem; font-weight:bold; z-index:2; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.2);">‹</button>
          <button type="button" id="promo-next" style="position:absolute; top:50%; right:8px; transform:translateY(-50%); background:rgba(255,255,255,0.85); border:none; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:1.1rem; font-weight:bold; z-index:2; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.2);">›</button>
        ` : ''}
      </div>
    `;

    const track = document.getElementById('promo-track');
    if (!track || promos.length <= 1) return;

    let index = 0;
    const count = promos.length;

    const update = () => {
      track.style.transform = `translateX(-${index * 100}%)`;
    };

    const next = () => {
      index = (index + 1) % count;
      update();
    };

    const prev = () => {
      index = (index - 1 + count) % count;
      update();
    };

    let timer = setInterval(next, 4500);

    const btnPrev = document.getElementById('promo-prev');
    const btnNext = document.getElementById('promo-next');

    if (btnPrev && btnNext) {
      btnPrev.addEventListener('click', () => {
        clearInterval(timer);
        prev();
        timer = setInterval(next, 4500);
      });
      btnNext.addEventListener('click', () => {
        clearInterval(timer);
        next();
        timer = setInterval(next, 4500);
      });
    }
  } catch (err) {
    console.error('Lỗi khi tải ưu đãi:', err);
  }
}

async function loadBanners() {
  const bannerHost = document.getElementById('banner');
  if (!bannerHost) return;
  try {
    const banners = await listBanners();
    if (!banners || banners.length === 0) {
      bannerHost.innerHTML = renderBanner('Đang xem dữ liệu mẫu — chưa nối Supabase. Xem SETUP.md để nối thật.');
      return;
    }
    
    // Render slider dải băng chuyển động ngang hàng với cẩm nang, dùng object-fit: contain hoặc hiện full ảnh
    bannerHost.innerHTML = `
      <div class="banner-ribbon-main" style="position:relative; width:100%; height:340px; overflow:hidden; border-radius:12px; margin-bottom:2rem; background:#fcf5f6; box-shadow:0 4px 16px rgba(185,116,124,0.15);">
        <div class="banner-track" id="main-banner-track" style="display:flex; height:100%; transition:transform 0.5s ease-in-out;">
          ${banners.map(b => `
            <div class="banner-item" style="flex:0 0 100%; height:100%; position:relative; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, #fdf2f4 0%, #fae8eb 50%, #fbcfe8 100%);">
              <img src="${escapeHtml(b.image_url)}" alt="${escapeHtml(b.title || 'Banner')}" style="max-width:100%; max-height:100%; object-fit:contain;">
              ${b.title ? `<div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.6); color:#fff; padding:8px 16px; font-size:1.1rem; text-align:center; font-weight:500;">${escapeHtml(b.title)}</div>` : ''}
            </div>
          `).join('')}
        </div>
        ${banners.length > 1 ? `
          <button type="button" class="banner-btn prev" id="main-banner-prev" style="position:absolute; top:50%; left:12px; transform:translateY(-50%); background:rgba(255,255,255,0.85); border:none; width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:1.2rem; font-weight:bold; z-index:2; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(0,0,0,0.2);">‹</button>
          <button type="button" class="banner-btn next" id="main-banner-next" style="position:absolute; top:50%; right:12px; transform:translateY(-50%); background:rgba(255,255,255,0.85); border:none; width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:1.2rem; font-weight:bold; z-index:2; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(0,0,0,0.2);">›</button>
        ` : ''}
      </div>
    `;

    const track = document.getElementById('main-banner-track');
    if (!track || banners.length <= 1) return;

    let currentIndex = 0;
    const items = track.children;
    
    const update = () => {
      track.style.transform = `translateX(-${currentIndex * 100}%)`;
    };

    const next = () => {
      currentIndex = (currentIndex + 1) % items.length;
      update();
    };

    const prev = () => {
      currentIndex = (currentIndex - 1 + items.length) % items.length;
      update();
    };

    let timer = setInterval(next, 4000);

    const btnPrev = document.getElementById('main-banner-prev');
    const btnNext = document.getElementById('main-banner-next');

    if (btnPrev && btnNext) {
      btnPrev.addEventListener('click', () => {
        clearInterval(timer);
        prev();
        timer = setInterval(next, 4000);
      });
      btnNext.addEventListener('click', () => {
        clearInterval(timer);
        next();
        timer = setInterval(next, 4000);
      });
    }
  } catch (err) {
    console.error('Lỗi khi tải banner trang khách:', err);
    bannerHost.innerHTML = renderBanner('Đang xem dữ liệu mẫu — chưa nối Supabase. Xem SETUP.md để nối thật.');
  }
}

async function load() {
  grid.innerHTML = renderSkeleton(4);
  await Promise.allSettled([loadMeanings(), loadBanners(), loadPromoBanners()]);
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
