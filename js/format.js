// Các hàm định dạng dùng chung cho trang khách và trang quản trị.

export function formatVnd(value) {
  if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) return '';
  return `${value.toLocaleString('vi-VN')}₫`;
}

export function zaloUrl(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  return `https://zalo.me/${digits}`;
}

export function orderMessage(name) {
  return `Mình muốn đặt mẫu: ${String(name ?? '').trim()}`;
}
