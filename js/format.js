// Các hàm định dạng dùng chung cho trang khách và trang quản trị.

export function formatVnd(value) {
  if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) return '';
  return `${value.toLocaleString('vi-VN')}₫`;
}

export function zaloUrl(phone, message = '') {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  const base = `https://zalo.me/${digits}`;
  const text = String(message ?? '').trim();
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function orderMessage(name) {
  return `Mình muốn đặt mẫu: ${String(name ?? '').trim()}`;
}
