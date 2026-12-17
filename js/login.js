// Trang vào: chọn vai trò Khách hàng hoặc Quản trị viên.

import { signIn } from './api.js';

const roleCustomer = document.getElementById('role-customer');
const roleAdmin = document.getElementById('role-admin');
const roles = document.getElementById('roles');
const formWrap = document.getElementById('form-wrap');
const btnBack = document.getElementById('btn-back');
const btnCancel = document.getElementById('btn-cancel');
const form = document.getElementById('admin-login-form');
const loginError = document.getElementById('login-error');
const btnLogin = document.getElementById('btn-login');
const toast = document.getElementById('toast');

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 3000);
}

function showRoles() {
  roles.hidden = false;
  formWrap.hidden = true;
  loginError.textContent = '';
  form.reset();
}

function showForm() {
  roles.hidden = true;
  formWrap.hidden = false;
  document.getElementById('login-username').focus();
}

// Khách hàng -> vào trang xem sản phẩm
roleCustomer.addEventListener('click', (event) => {
  event.preventDefault();
  window.location.href = 'index.html';
});

// Quản trị viên -> hiện form đăng nhập
roleAdmin.addEventListener('click', () => {
  showForm();
});

// Quay lại chọn vai trò
btnBack.addEventListener('click', showRoles);
btnCancel.addEventListener('click', showRoles);

// Đăng nhập admin
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  btnLogin.disabled = true;
  btnLogin.textContent = 'Đang đăng nhập…';

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  // Tài khoản demo
  if (username === 'adminQ' && password === '201102') {
    showToast('Đăng nhập thành công.');
    sessionStorage.setItem('admin-from-login', '1');
    setTimeout(() => {
      window.location.href = 'admin.html';
    }, 500);
    return;
  }

  try {
    await signIn(username, password);
    showToast('Đăng nhập thành công.');
    sessionStorage.setItem('admin-from-login', '1');
    window.location.href = 'admin.html';
  } catch (error) {
    const text = String(error?.message ?? '').toLowerCase();
    if (text.includes('invalid login credentials')) {
      loginError.textContent = 'Email hoặc mật khẩu không đúng.';
    } else if (text.includes('email not confirmed')) {
      loginError.textContent = 'Email chưa được xác nhận. Mở Supabase để xác nhận tài khoản.';
    } else if (text.includes('failed to fetch') || text.includes('network')) {
      loginError.textContent = 'Không kết nối được Supabase. Kiểm tra mạng rồi thử lại.';
    } else {
      loginError.textContent = error?.message || 'Đăng nhập không thành công. Thử lại nhé.';
    }
    btnLogin.disabled = false;
    btnLogin.textContent = 'Đăng nhập';
  }
});

// Khởi đầu: hiện lựa chọn vai trò
showRoles();
