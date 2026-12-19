# 📋 Giao việc đợt tới — Dứa Florist (feature/ui-fixes)

## 1. Tình hình đã hoàn thành (đợt vừa qua)

| Mục | Chi tiết |
|-----|----------|
| Trang đăng nhập chọn vai trò | Tạo `login.html` + `js/login.js` + `css/login.css`. Có 2 lựa chọn: **Khách hàng** → `index.html`; **Quản trị viên** → form đăng nhập → `admin.html`. |
| Giao diện pastel + animation | Màu pastel tone hồng kem / xanh salvia, hiệu ứng fade-in / slide-up / pop-in 0.7s, có toast thông báo. |
| Tài khoản quản trị demo | Cấu hình `adminQ` / `34567` trong `js/login.js` cho đăng nhập nhanh khi chưa nối Supabase. |
| Số liên hệ Zalo | Cập nhật `js/config.js` và `js/app.js`: Zalo `0354972671`, điện thoại `035 497 2671` (hiển thị mặc định khi chưa có config thực). |
| Trang quản trị | `admin.html` + `js/admin.js` đã có: danh sách sản phẩm, thêm/sửa/xoá, cập nhật giá, ẩn/hiện, upload ảnh (nén trước khi upload). |
| API Supabase | `js/api.js` đã có `signIn`, `signOut`, `getSession`, `listAllProducts`, `createProduct`, `updateProduct`, `deleteProduct`, `uploadImage`. |
| Tests | Toàn bộ **43 tests** pass (`npm test`). |
| Branch | `feature/ui-fixes`, commit `998d071`, working tree clean. |

---

## 2. Những việc chưa làm / còn thiếu

1. **Tests cho admin logic** — hiện chưa có test nào cho `js/admin.js` (thêm/sửa/xoá sản phẩm, validate, upload ảnh).
2. **Kết nối Supabase thực** — `js/config.js` còn trống `supabaseUrl` và `supabaseAnonKey`. Hiện chạy ở **demo mode** bằng `demoProducts`.
3. **Quản trị danh mục** — hiện chỉ quản trị sản phẩm; chưa có CRUD danh mục (nếu sau này muốn thêm/sửa/xoá danh mục).
4. **Bảo mật trang admin** — hiện chỉ dùng sessionStorage cờ `admin-from-login` để tránh truy cập thẳng `admin.html`. Cần kiểm tra session Supabase thực (`getSession`) trước khi hiển thị panel quản trị.
5. **Reset mật khẩu / Quên mật khẩu** — form đăng nhập admin chưa có nút quên mật khẩu.
6. **Responsive chi tiết hơn** — `login.css` đã có breakpoint 480px, nhưng chưa kiểm tra trên thiết bị thực / tablet.

---

## 3. Hướng đi cho đợt tiếp theo (đề xuất)

### Ưu tiên cao
1. **Viết tests cho `js/admin.js`** (CRUD sản phẩm, validation, upload ảnh).
2. **Kiểm tra kết nối Supabase**: điền `supabaseUrl` / `supabaseAnonKey` vào `js/config.js` (lấy từ Supabase Dashboard), sau đó kiểm tra `signIn`, `listAllProducts`, `createProduct`, `updateProduct`, `deleteProduct`, `uploadImage` chạy thực.
3. **Bảo mật admin.html**: trước khi hiển thị panel quản trị, gọi `getSession()` từ `api.js`; nếu chưa đăng nhập → quay về `login.html`.

### Ưu tiên trung bình
4. **Thêm nút "Quên mật khẩu"** trên form đăng nhập admin.
5. **Tối ưu responsive** cho `login.html` và `admin.html` trên màn hình nhỏ hơn 480px.
6. **Xem xét quản trị danh mục** (nếu yêu cầu thêm).

### Ưu tiên thấp
7. Triển khai nút "Xem trang khách" trên `admin.html` nếu cần chuyển đổi nhanh (hiện đã có liên kết ngược qua `login.html` nếu muốn).

---

## 4. File liên quan cần nắm rõ

| File | Vai trò |
|------|---------|
| `login.html` | Trang vào chọn vai trò (Khách / Quản trị) |
| `js/login.js` | Xử lý chọn vai trò + đăng nhập admin (có demo `adminQ` / `34567`) |
| `css/login.css` | Giao diện pastel + animation cho trang login |
| `admin.html` | Trang quản trị sản phẩm |
| `js/admin.js` | Logic CRUD sản phẩm, upload ảnh, hiển thị danh sách |
| `js/api.js` | Supabase CRUD + auth (`signIn`, `signOut`, `getSession`, `listAllProducts`, `createProduct`, `updateProduct`, `deleteProduct`, `uploadImage`) |
| `js/config.js` | Cấu hình Supabase + Zalo (cần điền key thực) |
| `js/app.js` | Logic trang khách (modal, order form, contact, Zalo) |
| `js/demo-data.js` | 12 mẫu hoa demo (dùng khi chưa nối Supabase) |
| `tests/` | Bộ test hiện có (43 tests) — cần thêm test cho admin |

---

## 5. Cách chạy thử (cho người tiếp nhận)

1. Mở terminal ở thư mục gốc dự án.
2. Chạy tests: `npm test` (hy vọng 43 tests pass).
3. Mở `login.html` trên trình duyệt (nhấn `Ctrl + F5` để làm mới cache).
4. Chọn **Khách hàng** → xem trang khách `index.html`.
5. Chọn **Quản trị viên** → nhập email `adminQ`, mật khẩu `34567` → vào `admin.html` quản lý sản phẩm.
6. Số Zalo hiển thị: `035 497 2671`.

---

## 6. Lưu ý kỹ thuật

- Dự án chạy thuần HTML/JS/CSS, không cần build tool. Mở file HTML trực tiếp trên trình duyệt là được.
- Nếu `config.js` chưa có Supabase key, trang khách và admin sẽ chạy ở **demo mode** bằng `demo-data.js`.
- Animation sử dụng `@keyframes` có thời gian 0.7s để đồng bộ tone với `main.css`.
- Màu nền chính: `--cream: #fff5f7`, `--pink: #f4c2c9`, `--green: #729375`, `--ink: #4a3f3e`.

---

Người giao: [Tên bạn]  
Ngày: 16/12/2026  
Branch: `feature/ui-fixes`
