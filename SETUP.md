# Cài đặt Dứa Florist

## Chạy trên máy trước (chưa cần Supabase)

1. Mở terminal tại thư mục dự án.
2. Chạy `npm start`.
3. Mở trình duyệt tại **http://localhost:4173**.

Trang khách hiện 4 mẫu hoa mẫu và dải vàng "Đang xem dữ liệu mẫu — chưa nối Supabase".
Trang quản trị tại **http://localhost:4173/admin.html** hiện khung hướng dẫn.

> Không mở bằng cách double-click vào `index.html` (`file://`) — trình duyệt chặn nạp module
> từ CDN. Luôn dùng `npm start` hoặc một local server khác.

## Nối Supabase để tự thêm mẫu hoa

### Bước 1 — Tạo project

1. Vào https://supabase.com và đăng nhập (gói Free là đủ).
2. Chọn **New project**, đặt tên `duaflorist`, chọn region gần Việt Nam (Singapore), đặt mật
   khẩu database rồi bấm **Create new project**. Đợi khoảng 1–2 phút.

### Bước 2 — Chạy SQL

1. Trong Supabase, vào **SQL Editor** (biểu tượng dấu `>` ở thanh bên trái).
2. Chọn **New query**, mở file `supabase/schema.sql` trong dự án, copy toàn bộ nội dung và dán vào.
3. Bấm **Run**. Kết quả hiện `Success. No rows returned` là được.
4. Vào **Table Editor** → bảng `products` sẽ có 4 dòng mẫu hoa.

### Bước 3 — Kiểm tra kho ảnh

1. Vào **Storage**. Phải có bucket tên `products` và có nhãn **Public**.
2. Nếu chưa có, bấm **New bucket**, tên `products`, bật **Public bucket**, tạo.

### Bước 4 — Tạo tài khoản quản trị

1. Vào **Authentication → Providers → Email**.
2. **Tắt "Allow new users to sign up"** — nếu không, người lạ có thể tự đăng ký và xoá
   sản phẩm của bạn. Bấm Save.
3. Vào **Authentication → Users → Add user → Create new user**.
4. Điền email của bạn và mật khẩu ít nhất 12 ký tự. Bật **Auto Confirm User** rồi Create.
5. (Nếu dùng bản yêu cầu xác nhận email) mở email và bấm xác nhận trước khi đăng nhập.

### Bước 5 — Điền khoá vào trang

1. Trong Supabase vào **Project Settings → API**.
2. Copy **Project URL** và **anon public** key (không lấy `service_role`).
3. Mở `js/config.js`, dán vào:

```js
supabaseUrl: 'https://xxxx.supabase.co',
supabaseAnonKey: 'eyJ...',
```

4. Điền luôn các dòng `zalo`, `phone`, `address`, `hours`, `facebookUrl` bằng thông tin thật
   của tiệm (có thể để trống tạm, trang vẫn chạy).

### Bước 6 — Dùng trang quản trị

1. Chạy `npm start`, mở **http://localhost:4173/admin.html**.
2. Đăng nhập bằng email/mật khẩu vừa tạo.
3. Bấm **+ Thêm mẫu hoa**, điền tên, giá, danh mục, chọn ảnh rồi **Lưu**.
4. Mở lại **http://localhost:4173/** — mẫu mới xuất hiện, dải vàng biến mất.

Nút "Nhắn Zalo để đặt" sẽ chép sẵn câu "Mình muốn đặt mẫu: <tên>" vào clipboard rồi mở Zalo.
Bạn dán vào khung chat là xong.

## Chú ý quan trọng

- **Gói Free tạm dừng project sau 7 ngày không có truy cập.** Khi trang báo lỗi, vào Supabase
  bấm **Restore project**, hoặc mở trang mỗi vài ngày. Khi ổn định thì nâng gói.
- **Không dán `service_role` key vào code.** Khoá anon là khoá công khai; thứ bảo vệ dữ liệu
  là các policy trong `supabase/schema.sql`.
- Ảnh tự nén xuống cạnh dài 1280px, WebP (hoặc JPEG nếu trình duyệt không hỗ trợ) trước khi
  upload. Giới hạn 5MB/ảnh.
- iPhone chụp HEIC: mở bằng Safari thì upload được. Nếu dùng Chrome trên Android/máy tính mà
  báo "không đọc được ảnh", đổi ảnh sang JPG rồi thử lại.
- Muốn ẩn mẫu mà không xoá: mở trang quản trị, bỏ tick **Hiện trên trang khách**.
- Giá 350.000₫/400.000₫ của 4 mẫu đầu là giá cũ từ trang thiết kế — nhớ sửa lại cho đúng.

## Đổi hướng dẫn này khi deploy sau này

Chưa cần làm ngay. Khi có host tĩnh (GitHub Pages / Netlify), chỉ cần tải toàn bộ thư mục lên,
không có bước build. Nếu dùng GitHub Pages, có thể thêm workflow chạy mỗi 3 ngày gọi thử
Supabase để project không bị tạm dừng.
