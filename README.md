# Dứa Florist — Tiệm Hoa Của Dứa

Web trưng bày mẫu hoa sáp, hoa lụa và hoa tươi thủ công theo yêu cầu.  
Giao diện tone pastel nhẹ nhàng, hỗ trợ lọc danh mục, xem chi tiết mẫu qua modal popup và nhắn Zalo đặt hàng.

## Cấu trúc thư mục

```
.
├── index.html              # Trang chủ (mở trực tiếp trên trình duyệt)
├── css/
│   └── main.css            # Giao diện (màu pastel, animation 0.7s, modal)
├── js/
│   ├── app.js              # Xử lý DOM, mở/đóng modal, lọc sản phẩm
│   ├── render.js           # Tạo HTML card + modal (có escapeHtml chống XSS)
│   ├── demo-data.js        # 12 mẫu hoa mẫu (dùng khi chưa nối Supabase)
│   ├── config.js           # Cấu hình Zalo, Supabase (để trống = chạy demo)
│   ├── format.js           # formatVnd, zaloUrl, orderMessage
│   ├── products.js         # Lọc sản phẩm, gom danh mục
│   ├── api.js              # Gọi Supabase (khi đã cấu hình)
│   └── image.js            # Nén ảnh trước khi upload
├── tests/
│   ├── demo-data.test.js
│   ├── render.test.js
│   ├── format.test.js
│   ├── products.test.js
│   └── validate.test.js
├── docs/superpowers/plans/
│   └── 2026-12-16-pastel-animations.md
└── package.json
```

## Cách chạy

### 1. Mở trực tiếp trên trình duyệt (khuyên dùng)
Nhấn đúp vào file **`index.html`** để mở trang web.

Sau khi sửa CSS, hãy nhấn **`Ctrl + F5`** (Windows) hoặc **`Cmd + Shift + R`** (Mac) để load lại giao diện mới (bypass cache).

### 2. Chạy tests (TDD)
```bash
npm test
```

### 3. Chạy dev server
```bash
npm start
```

## Cấu hình (`js/config.js`)

Mở file `js/config.js` và điền thông tin tiệm:

```js
export const config = {
  supabaseUrl: 'https://xxxx.supabase.co',
  supabaseAnonKey: 'public-anon-key',
  zalo: '090xxxxxxx',          // Số Zalo (chỉ số, có thể có khoảng trắng)
  phone: '',                   // Điện thoại hiển thị phần liên hệ
  address: '',                 // Địa chỉ tiệm
  hours: '08:00 - 20:00',      // Giờ mở cửa
  facebookUrl: '',             // Link Facebook (nếu có)
};
```

- Nếu để trống Supabase key → trang chạy ở chế độ **xem dữ liệu mẫu** (`demo-data.js`).
- Không bao giờ dán `service_role key` vào `supabaseAnonKey`.

## Tính năng chính

- ✅ Màu pastel nữ tính, nhẹ nhàng (hồng pastel, xanh salvia)
- ✅ Animation fade-in/slide-up 0.7s
- ✅ Lọc theo danh mục: Hoa sáp, Hoa lụa, Hoa tươi
- ✅ Xem chi tiết mẫu (Modal): ảnh, mô tả, chất liệu, dịp tặng, giá
- ✅ Nút "Nhắn Zalo để đặt" — chép tên mẫu vào clipboard + mở Zalo
- ✅ Đóng modal qua nút ×, phím ESC, hoặc click ngoài khung
- ✅ Placeholder hình ảnh khi chưa có ảnh
- ✅ Escape HTML toàn bộ nội dung động (chống XSS)

## Tests

Tất cả tests viết theo quy trình **TDD** (viết test trước, sau mới code).  
Hiện có **37 tests**, toàn bộ pass:

```bash
npm test
```

## Bảo mật & lưu ý

- Tất cả nội dung động chèn HTML đều qua `escapeHtml()` — phòng chống XSS.
- `zaloUrl()` chỉ chấp nhận chữ số, scheme cố định `https://zalo.me/`.
- `window.open(..., '_blank', 'noopener')` đã có `noopener`.
- `config.js` không chứa API key hoặc thông tin nhạy cảm khi chưa điền.

---

Liên hệ phát triển: Tiệm Hoa Của Dứa