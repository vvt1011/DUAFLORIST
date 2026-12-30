// Trang quản lý Ý nghĩa hoa (Cẩm nang)
import { isConfigured, signIn, signOut, getSession, listMeanings, createMeaning, updateMeaning, deleteMeaning, uploadMeaningImage } from './api.js';
import { escapeHtml } from './render.js';
import { flowerMeanings } from './meanings.js';

const $ = (id) => document.getElementById(id);
const setupNotice = $('setup-notice');
const loginSection = $('login');
const panel = $('panel');
const meaningFormSection = $('meaning-form-section');

let meanings = [];
let meaningPreviewUrl = null;
const isDemoMode = sessionStorage.getItem('admin-demo-mode') === '1';

function showMessage(text, isError = false) {
  const node = $('admin-message');
  if (node) {
    node.textContent = text;
    node.style.color = isError ? '#b42318' : '';
  }
}

function clearErrors() {
  for (const id of ['error-meaning-type', 'error-meaning-name', 'error-meaning-meaning']) {
    const n = $(id);
    if (n) n.textContent = '';
  }
}

function showErrors(errors) {
  clearErrors();
  for (const [key, value] of Object.entries(errors)) {
    const node = $(`error-meaning-${key}`);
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

function renderMeaningList() {
  const host = $('meaning-list');
  if (!host) return;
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
    const meaningPreview = escapeHtml(item.meaning || '').slice(0, 60) + ((item.meaning || '').length > 60 ? '…' : '');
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
    meanings = [...flowerMeanings.map((m, i) => ({ id: `demo-${i}`, ...m }))];
    renderMeaningList();
    return;
  }
  meanings = await listMeanings();
  renderMeaningList();
}

function setMeaningPreview(url) {
  const img = $('meaning-image-preview');
  if (!img) return;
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
    showMessage(error.message || 'Lưu ý nghĩa không thành công.', true);
  }
}

async function start() {
  if (isDemoMode) {
    setView('panel');
    meanings = [...flowerMeanings.map((m, i) => ({ id: `demo-${i}`, ...m }))];
    renderMeaningList();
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

const btnAddMeaning = $('btn-add-meaning');
if (btnAddMeaning) btnAddMeaning.addEventListener('click', () => openMeaningForm());

const meaningBtnCancel = $('meaning-btn-cancel');
if (meaningBtnCancel) meaningBtnCancel.addEventListener('click', () => {
  meaningFormSection.hidden = true;
  clearErrors();
});

const meaningForm = $('meaning-form');
if (meaningForm) meaningForm.addEventListener('submit', submitMeaning);

const meaningFieldImage = $('meaning-field-image');
if (meaningFieldImage) meaningFieldImage.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) setMeaningPreview(URL.createObjectURL(file));
});

const meaningList = $('meaning-list');
if (meaningList) {
  meaningList.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = button.closest('.admin-row')?.dataset.id;
    const row = meanings.find((item) => item.id === id);
    if (!row) return;

    if (button.dataset.action === 'edit-meaning') {
      openMeaningForm(row);
      return;
    }
    if (window.confirm(`Xoá ý nghĩa "${row.name}"?`)) {
      try {
        await deleteMeaning(id);
        showMessage('Đã xoá ý nghĩa hoa.');
        await refresh();
      } catch (error) {
        showMessage(error.message || 'Xoá ý nghĩa không thành công.', true);
      }
    }
  });
}

start();
