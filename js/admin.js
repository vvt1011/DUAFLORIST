// Trang quản trị: đăng nhập, danh sách, thêm/sửa/xoá mẫu hoa và upload ảnh.

import { isConfigured, signIn, signOut, getSession, listAllProducts, createProduct, updateProduct, deleteProduct, uploadImage } from './api.js';
import { validateProduct } from './validate.js';
import { formatVnd } from './format.js';
import { escapeHtml } from './render.js';

const $ = (id) => document.getElementById(id);
const setupNotice = $('setup-notice');
const loginSection = $('login');
const panel = $('panel');
const formSection = $('form-section');

let products = [];
let previewUrl = null;

function showMessage(text, isError = false) {
  const node = $('admin-message');
  node.textContent = text;
  node.style.color = isError ? '#b42318' : '';
}

function clearErrors() {
  for (const id of ['error-name', 'error-price', 'error-oldPrice']) $(id).textContent = '';
}

function showErrors(errors) {
  clearErrors();
  for (const [key, value] of Object.entries(errors)) {
    const node = $(`error-${key}`);
    if (node) node.textContent = value;
  }
}

function setView(name) {
  setupNotice.hidden = name !== 'setup';
  loginSection.hidden = name !== 'login';
  panel.hidden = name !== 'panel';
}

function friendlyAuthError(message) {
  const text = String(message ?? '').toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (text.includes('email not confirmed')) return 'Email chưa được xác nhận. Mở Supabase để xác nhận tài khoản.';
  if (text.includes('failed to fetch') || text.includes('network')) return 'Không kết nối được Supabase. Kiểm tra mạng rồi thử lại.';
  return message || 'Đăng nhập không thành công. Thử lại nhé.';
}

function renderList() {
  const host = $('admin-list');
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
  products = await listAllProducts();
  renderList();
}

function setPreview(url) {
  const img = $('image-preview');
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
  $('price-preview').textContent = /^\d+$/.test(value) ? formatVnd(Number(value)) : '';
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

    showMessage(id ? 'Đã lưu thay đổi.' : 'Đã thêm mẫu hoa. Khách sẽ thấy sau khi tải lại trang.');
    formSection.hidden = true;
    await refresh();
  } catch (error) {
    showMessage(error.message || 'Lưu không thành công. Thử lại nhé.', true);
  }
}

async function start() {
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

$('login-form').addEventListener('submit', async (event) => {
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

$('btn-logout').addEventListener('click', async () => {
  try {
    await signOut();
    setView('login');
  } catch (error) {
    showMessage(error.message || 'Đăng xuất không thành công.', true);
  }
});

$('btn-add').addEventListener('click', () => openForm());

$('btn-cancel').addEventListener('click', () => {
  formSection.hidden = true;
  clearErrors();
});

$('product-form').addEventListener('submit', submitProduct);
$('field-price').addEventListener('input', updatePricePreview);
$('field-image').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) setPreview(URL.createObjectURL(file));
});

$('admin-list').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.closest('.admin-row')?.dataset.id;
  const row = products.find((item) => item.id === id);
  if (!row) return;

  if (button.dataset.action === 'edit') {
    openForm(row);
    return;
  }
  if (window.confirm(`Xoá mẫu hoa "${row.name}"? Mẫu này sẽ biến mất khỏi trang khách.`)) {
    try {
      await deleteProduct(row);
      showMessage('Đã xoá mẫu hoa.');
      await refresh();
    } catch (error) {
      showMessage(error.message || 'Xoá không thành công.', true);
    }
  }
});

start();
