// Trang quản trị: đăng nhập, danh sách, thêm/sửa/xoá mẫu hoa và upload ảnh.

import { isConfigured, signIn, signOut, getSession, listAllProducts, createProduct, updateProduct, deleteProduct, uploadImage, listMeanings, createMeaning, updateMeaning, deleteMeaning, uploadMeaningImage } from './api.js';
import { validateProduct } from './validate.js';
import { formatVnd } from './format.js';
import { escapeHtml } from './render.js';
import { demoProducts } from './demo-data.js';
import { flowerMeanings } from './meanings.js';

const $ = (id) => document.getElementById(id);
const setupNotice = $('setup-notice');
const loginSection = $('login');
const panel = $('panel');
const formSection = $('form-section');
const meaningFormSection = $('meaning-form-section');

let products = [];
let meanings = [];
let previewUrl = null;
let meaningPreviewUrl = null;
const isDemoMode = sessionStorage.getItem('admin-demo-mode') === '1';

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

function renderMeaningList() {
  const host = $('meaning-list');
  if (!meanings.length) {
    host.innerHTML = '<p class="muted">Chưa có ý nghĩa hoa nào. Bấm “Thêm ý nghĩa hoa” để tạo ý nghĩa đầu tiên.</p>';
    return;
  }
  host.innerHTML = meanings.map((item) => {
    const name = escapeHtml(item.name);
    const image = item.image_url
      ? `<img class="thumb" src="${escapeHtml(item.image_url)}" alt="">`
      : '<span class="thumb">Chưa có ảnh</span>';
    const typeLabel = {
      'hoa-tuoi': 'Hoa tươi',
      'hoa-sap': 'Hoa sáp',
      'hoa-lua': 'Hoa lụa',
    }[item.type] || item.type;
    const meaningPreview = escapeHtml(item.meaning).slice(0, 60) + (item.meaning.length > 60 ? '…' : '');
    return `<article class="admin-row" data-id="${escapeHtml(item.id)}">
      ${image}
      <div class="info"><strong>${name}</strong>
        <small>${escapeHtml(typeLabel)} · ${meaningPreview}</small>
      </div>
      <div class="actions">
        <button type="button" class="btn-edit" data-action="edit-meaning">Sửa</button>
        <button type="button" class="btn-delete" data-action="delete-meaning">Xoá</button>
      </div>
    </article>`;
  }).join('');
}

async function refresh() {
  if (isDemoMode) {
    products = [...demoProducts];
    meanings = [...flowerMeanings.map((m, i) => ({ id: `demo-${i}`, ...m }))];
    renderList();
    renderMeaningList();
    return;
  }
  products = await listAllProducts();
  meanings = await listMeanings();
  renderList();
  renderMeaningList();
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

function setMeaningPreview(url) {
  const img = $('meaning-image-preview');
  if (meaningPreviewUrl && meaningPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(meaningPreviewUrl);
  meaningPreviewUrl = url || null;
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

function openMeaningForm(row = null) {
  clearErrors();
  $('meaning-form-title').textContent = row ? 'Sửa ý nghĩa hoa' : 'Thêm ý nghĩa hoa';
  $('meaning-btn-save').textContent = row ? 'Lưu thay đổi' : 'Lưu ý nghĩa hoa';
  $('meaning-field-id').value = row?.id ?? '';
  $('meaning-field-type').value = row?.type ?? 'hoa-tuoi';
  $('meaning-field-name').value = row?.name ?? '';
  $('meaning-field-meaning').value = row?.meaning ?? '';
  $('meaning-field-image').value = '';
  setMeaningPreview(row?.image_url ?? null);
  meaningFormSection.hidden = false;
  meaningFormSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

async function submitMeaning(event) {
  event.preventDefault();
  clearErrors();
  const type = $('meaning-field-type').value;
  const name = $('meaning-field-name').value.trim();
  const meaning = $('meaning-field-meaning').value.trim();

  const errors = {};
  if (!type) errors.type = 'Vui lòng chọn loại hoa';
  if (!name) errors.name = 'Vui lòng nhập tên loài hoa';
  if (!meaning) errors.meaning = 'Vui lòng nhập ý nghĩa';
  if (Object.keys(errors).length) {
    showErrors(errors);
    return;
  }

  const id = $('meaning-field-id').value;
  const patch = {
    type,
    name,
    meaning,
    image_url: null,
  };

  try {
    const file = $('meaning-field-image').files[0];
    if (file) {
      const uploaded = await uploadMeaningImage(file);
      patch.image_url = uploaded.url;
    } else if (!id && !$('meaning-image-preview').src) {
      showMessage('Bạn hãy chọn ảnh cho ý nghĩa hoa.', true);
      return;
    }

    if (id) await updateMeaning(id, patch);
    else await createMeaning(patch);

    showMessage(id ? 'Đã lưu thay đổi ý nghĩa.' : 'Đã thêm ý nghĩa hoa.');
    meaningFormSection.hidden = true;
    await refresh();
  } catch (error) {
    showMessage(error.message || 'Lưu ý nghĩa không thành công. Thử lại nhé.', true);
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
$('btn-add-meaning').addEventListener('click', () => openMeaningForm());

$('btn-cancel').addEventListener('click', () => {
  formSection.hidden = true;
  clearErrors();
});

$('meaning-btn-cancel').addEventListener('click', () => {
  meaningFormSection.hidden = true;
  clearErrors();
});

$('product-form').addEventListener('submit', submitProduct);
$('meaning-form').addEventListener('submit', submitMeaning);
$('field-price').addEventListener('input', updatePricePreview);
$('field-image').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) setPreview(URL.createObjectURL(file));
});
$('meaning-field-image').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) setMeaningPreview(URL.createObjectURL(file));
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

$('meaning-list').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.closest('.admin-row')?.dataset.id;
  const row = meanings.find((item) => item.id === id);
  if (!row) return;

  if (button.dataset.action === 'edit-meaning') {
    openMeaningForm(row);
    return;
  }
  if (window.confirm(`Xoá ý nghĩa "${row.name}"? Ý nghĩa này sẽ biến mất khỏi cẩm nang.`)) {
    try {
      await deleteMeaning(id);
      showMessage('Đã xoá ý nghĩa hoa.');
      await refresh();
    } catch (error) {
      showMessage(error.message || 'Xoá ý nghĩa không thành công.', true);
    }
  }
});

start();
