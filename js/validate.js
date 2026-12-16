// Kiểm tra dữ liệu form thêm/sửa mẫu hoa.

const PRICE_ERROR = 'Giá phải là số nguyên từ 0 trở lên';

function toPrice(value) {
  if (value === '' || value === null || value === undefined) return null;
  // Chuỗi phải là chữ số nguyên: Number('350.000') trong JS trả 350, nên chặn riêng.
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) return null;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) return null;
  return number;
}

export function validateProduct(input) {
  const errors = {};
  const data = input ?? {};
  const name = String(data.name ?? '').trim();
  if (!name) errors.name = 'Vui lòng nhập tên mẫu hoa';

  const price = toPrice(data.price);
  if (price === null) errors.price = PRICE_ERROR;

  if (data.old_price !== '' && data.old_price !== null && data.old_price !== undefined) {
    const oldPrice = toPrice(data.old_price);
    if (oldPrice === null || oldPrice <= price) {
      errors.oldPrice = 'Giá cũ phải lớn hơn giá bán';
    }
  }

  return { ok: Object.keys(errors).length === 0, errors };
}
