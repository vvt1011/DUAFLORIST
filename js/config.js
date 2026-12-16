// Cấu hình Chung. Điền khoá Supabase và thông tin tiệm vào đây.
// Chưa điền khoá -> trang chạy ở chế độ xem dữ liệu mẫu (xem SETUP.md).

export const config = {
  // Project URL trong Supabase: https://xxxx.supabase.co
  supabaseUrl: '',
  // anon key (public). TUYỆT ĐỐI không dán service_role key vào đây.
  supabaseAnonKey: '',

  // Số Zalo để khách nhắn (chỉ cần số, có thể có khoảng trắng).
  zalo: '',
  // Số điện thoại hiển thị ở phần liên hệ.
  phone: '',
  // Địa chỉ tiệm.
  address: '',
  // Giờ mở cửa, ví dụ '08:00 - 20:00, nghỉ Chủ nhật'.
  hours: '',
  // Link trang Facebook của tiệm (nếu có).
  facebookUrl: '',
};
