// Cấu hình Chung. Điền khoá Supabase và thông tin tiệm vào đây.
// Chưa điền khoá -> trang chạy ở chế độ xem dữ liệu mẫu (xem SETUP.md).

export const config = {
  // Project URL trong Supabase: https://xxxx.supabase.co
  supabaseUrl: 'https://jmkabdjnirhuqlevidgk.supabase.co',
  // anon key (public). TUYỆT ĐỐI không dán service_role key vào đây.
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impta2FiZGpuaXJodXFsZXZpZGdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MTcxNjksImV4cCI6MjExMzA5MzE2OX0.tVaCYWrJUWotNm-1nsUWFrksDH1dLMJk7vDAPUe7ZhM',

  // Số Zalo để khách nhắn (chỉ cần số, có thể có khoảng trắng).
  zalo: '0354972671',
  // Số điện thoại hiển thị ở phần liên hệ.
  phone: '035 497 2671',
  // Địa chỉ tiệm.
  address: '61/17 KDC Mỹ Động ,Xóm Trại,P.Nguyễn Đại Năng,TP.Hải Phòng',
  // Giờ mở cửa, ví dụ '08:00 - 20:00, nghỉ Chủ nhật'.
  hours: '',
  // Link trang Facebook của tiệm (nếu có).
  facebookUrl: '',
};
