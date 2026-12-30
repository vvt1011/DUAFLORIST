// Trang quản lý Mẫu hoa
import { isConfigured, signIn, signOut, getSession, listAllProducts, createProduct, updateProduct, deleteProduct, uploadImage } from './api.js';
import { validateProduct } from './validate.js';
import { formatVnd } from './format.js';
import { escapeHtml } from './render.js';
import { demoProducts } from './demo-data.js';

const $ = (id) => document.getElementById(id);
const setupNotice = $('setup-notice');
const loginSection = $('login');
const panel = $('panel');
const formSection = $('form-section');

let products = [];
let previewUrl = null;
const isDemoMode = sessionStorage.getItem('admin-demo-mode') === '1';

function showMessage(text, isError = false) {
  const node = $('admin-message');
  if (node) {
    node.textContent = text;
    node.style.color = isError ? '#b42318' : '';
  }
}

function clearErrors() {
  for (const id of ['error-name', 'error-price', 'error-oldPrice']) {
    const n = $(id);
    if (n) n.textContent = '';
  }
}

function showErrors(errors) {
  clearErrors();
  for (const [key, value] of Object.entries(errors)) {
    const node = $(`error-${key}`);
    if (node) node.textContent = value;
  }
}

function setView(name) {
  if (setupNotice) setupNotice.hidden = name !== 'setup';
  if (loginSection) loginSection.hidden = name !== 'login';
  if (panel) panel.hidden = name !== 'panel';
}

function friendlyAuthError(message) {
  const text = String(message ?? '').toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (text.includes('email not confirmed')) return 'Email chưa được xác nhận.';
  if (text.includes('failed to fetch') || text.includes('network')) return 'Không kết nối được Supabase.';
  return message || 'Đăng nhập không thành công.';
}

function renderList() {
  const host = $('admin-list');
  if (!host) return;
  if (!products.length) {
    host.innerHTML = '<p class="muted">Chưa có mẫu hoa nào. Bấm “Thêm mẫu hoa” để tạo mẫu đầu tiên.</p>';
    return;
  }
  host.innerHTML = products.map((item) => {
    const name = escapeHtml(item.name);
    const image = item.image_url
      ? `<img class="thumb" src="${escapeHtml(item.image_url)}" alt="">`
      : '<span class="thumb">Chưa có ảnh</span>';
    const price = formatVnd(item.price) || 'Liên hệ';
    return `<article class="admin-row ${item.is_visible ? '' : 'is-hidden'}" data-id="${escapeHtml(item.id)}">
      ${image}
      <div class="info"><strong>${name}</strong>
        <small>${escapeHtml(item.category || '')} · ${escapeHtml(price)}${item.is_visible ? '' : ' · Đang ẩn'}</small>
      </div>
      <div class="actions">
        <button type="button" class="btn-edit" data-action="edit">Sửa</button>
        <button type="button" class="btn-delete" data-action="delete">Xoá</button>
      </div>
    </article>`;
  }).join('');
}

async function refresh() {
  if (isDemoMode) {
    products = [...demoProducts];
    renderList();
    return;
  }
  products = await listAllProducts();
  renderList();
}

function setPreview(url) {
  const img = $('image-preview');
  if (!img) return;
  if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  previewUrl = url || null;
  if (url) {
    img.src = url;
    img.hidden = false;
  } else {
    img.removeAttribute('src');
    img.hidden = true;
  }
}

function openForm(row = null) {
  clearErrors();
  $('form-title').textContent = row ? 'Sửa mẫu hoa' : 'Thêm mẫu hoa';
  $('btn-save').textContent = row ? 'Lưu thay đổi' : 'Lưu mẫu hoa';
  $('field-id').value = row?.id ?? '';
  $('field-name').value = row?.name ?? '';
  $('field-category').value = row?.category ?? '';
  $('field-price').value = row?.price ?? '';
  $('field-old-price').value = row?.old_price ?? '';
  $('field-description').value = row?.description ?? '';
  $('field-visible').checked = row ? row.is_visible !== false : true;
  $('field-image').value = '';
  setPreview(row?.image_url ?? null);
  updatePricePreview();
  formSection.hidden = false;
  formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updatePricePreview() {
  const value = $('field-price').value;
  const hint = $('price-preview');
  if (hint) hint.textContent = /^\d+$/.test(value) ? formatVnd(Number(value)) : '';
}

async function submitProduct(event) {
  event.preventDefault();
  clearErrors();
  const input = {
    name: $('field-name').value,
    price: $('field-price').value,
    old_price: $('field-old-price').value,
  };
  const check = validateProduct(input);
  if (!check.ok) {
    showErrors(check.errors);
    return;
  }

  const id = $('field-id').value;
  const category = $('field-category').value.trim() || 'Hoa sáp';
  const patch = {
    name: input.name.trim(),
    category,
    price: Number(input.price),
    old_price: input.old_price ? Number(input.old_price) : null,
    description: $('field-description').value.trim(),
    is_visible: $('field-visible').checked,
  };

  try {
    const file = $('field-image').files[0];
    if (file) {
      const uploaded = await uploadImage(file);
      patch.image_url = uploaded.url;
      patch.image_path = uploaded.path;
    } else if (!id && !$('image-preview').src) {
      showMessage('Bạn hãy chọn ảnh cho mẫu hoa.', true);
      return;
    }

    if (id) await updateProduct(id, patch);
    else await createProduct(patch);

    showMessage(id ? 'Đã lưu thay đổi.' : 'Đã thêm mẫu hoa.');
    formSection.hidden = true;
    await refresh();
  } catch (error) {
    showMessage(error.message || 'Lưu không thành công.', true);
  }
}

async function start() {
  if (isDemoMode) {
    setView('panel');
    products = [...demoProducts];
    renderList();
    return;
  }
  if (!isConfigured()) {
    setView('setup');
    return;
  }
  try {
    const session = await getSession();
    setView(session ? 'panel' : 'login');
    if (session) await refresh();
  } catch (error) {
    showMessage(friendlyAuthError(error.message), true);
    setView('login');
  }
}

const loginForm = $('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    $('login-error').textContent = '';
    try {
      await signIn($('login-email').value.trim(), $('login-password').value);
      setView('panel');
      await refresh();
    } catch (error) {
      $('login-error').textContent = friendlyAuthError(error.message);
    }
  });
}

const btnLogout = $('btn-logout');
if (btnLogout) {
  btnLogout.addEventListener('click', async () => {
    try {
      await signOut();
      setView('login');
    } catch (error) {
      showMessage(error.message || 'Đăng xuất không thành công.', true);
    }
  });
}

const btnAdd = $('btn-add');
if (btnAdd) btnAdd.addEventListener('click', () => openForm());

const btnCancel = $('btn-cancel');
if (btnCancel) btnCancel.addEventListener('click', () => {
  formSection.hidden = true;
  clearErrors();
});

const productForm = $('product-form');
if (productForm) productForm.addEventListener('submit', submitProduct);

const fieldPrice = $('field-price');
if (fieldPrice) fieldPrice.addEventListener('input', updatePricePreview);

const fieldImage = $('field-image');
if (fieldImage) fieldImage.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) setPreview(URL.createObjectURL(file));
});

const adminList = $('admin-list');
if (adminList) {
  adminList.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = button.closest('.admin-row')?.dataset.id;
    const row = products.find((item) => item.id === id);
    if (!row) return;

    if (button.dataset.action === 'edit') {
      openForm(row);
      return;
    }
    if (window.confirm(`Xoá mẫu hoa "${row.name}"?`)) {
      try {
        await deleteProduct(row);
        showMessage('Đã xoá mẫu hoa.');
        await refresh();
      } catch (error) {
        showMessage(error.message || 'Xoá không thành công.', true);
      }
    }
  });
}

start();
