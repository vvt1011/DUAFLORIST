// Trang quản lý Banner (Dải băng chuyển động)
import { isConfigured, signIn, signOut, getSession, listBanners, createBanner, updateBanner, deleteBanner, uploadBannerImage } from './api.js';
import { escapeHtml } from './render.js';

const $ = (id) => document.getElementById(id);
const setupNotice = $('setup-notice');
const loginSection = $('login');
const panel = $('panel');
const formSection = $('form-section');

let banners = [];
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
  const n = $('error-title');
  if (n) n.textContent = '';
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

function renderBannerList() {
  const host = $('admin-list');
  if (!host) return;
  if (!banners.length) {
    host.innerHTML = '<p class="muted">Chưa có banner nào. Bấm “Thêm banner” để tạo banner đầu tiên.</p>';
    return;
  }
  host.innerHTML = banners.map((item) => {
    const title = escapeHtml(item.title || 'Không có tiêu đề');
    const image = item.image_url
      ? `<img class="thumb" src="${escapeHtml(item.image_url)}" alt="">`
      : '<span class="thumb">Chưa có ảnh</span>';
    return `<article class="admin-row ${item.is_active ? '' : 'is-hidden'}" data-id="${escapeHtml(item.id)}">
      ${image}
      <div class="info"><strong>${title}</strong>
        <small>Thứ tự: ${item.order_index ?? 0} · ${item.is_active ? 'Đang hiện' : 'Đang ẩn'}</small>
      </div>
      <div class="actions">
        <button type="button" class="btn-edit" data-action="edit">Sửa</button>
        <button type="button" class="btn-delete" data-action="delete">Xoá</button>
      </div>
    </article>`;
  }).join('');
}

async function refresh() {
  banners = await listBanners();
  renderBannerList();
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
  $('form-title').textContent = row ? 'Sửa banner' : 'Thêm banner';
  $('btn-save').textContent = row ? 'Lưu thay đổi' : 'Lưu banner';
  $('field-id').value = row?.id ?? '';
  $('field-title').value = row?.title ?? '';
  $('field-order').value = row?.order_index ?? (banners.length + 1);
  $('field-active').checked = row ? row.is_active !== false : true;
  $('field-image').value = '';
  setPreview(row?.image_url ?? null);
  formSection.hidden = false;
  formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function submitBanner(event) {
  event.preventDefault();
  clearErrors();
  const title = $('field-title').value.trim();
  const order_index = Number($('field-order').value) || 1;
  const is_active = $('field-active').checked;

  const id = $('field-id').value;
  const patch = {
    title,
    order_index,
    is_active,
  };

  try {
    const file = $('field-image').files[0];
    if (file) {
      const uploaded = await uploadBannerImage(file);
      patch.image_url = uploaded.url;
    } else if (!id && !$('image-preview').src) {
      showMessage('Bạn hãy chọn ảnh cho banner.', true);
      return;
    }

    if (id) await updateBanner(id, patch);
    else await createBanner(patch);

    showMessage(id ? 'Đã lưu thay đổi banner.' : 'Đã thêm banner.');
    formSection.hidden = true;
    await refresh();
  } catch (error) {
    showMessage(error.message || 'Lưu banner không thành công.', true);
  }
}

async function start() {
  if (isDemoMode) {
    setView('panel');
    banners = await listBanners();
    renderBannerList();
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

const bannerForm = $('banner-form');
if (bannerForm) bannerForm.addEventListener('submit', submitBanner);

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
    const row = banners.find((item) => item.id === id);
    if (!row) return;

    if (button.dataset.action === 'edit') {
      openForm(row);
      return;
    }
    if (window.confirm(`Xoá banner "${row.title || 'Không tiêu đề'}"?`)) {
      try {
        await deleteBanner(id);
        showMessage('Đã xoá banner.');
        await refresh();
      } catch (error) {
        showMessage(error.message || 'Xoá banner không thành công.', true);
      }
    }
  });
}

start();
