# Thiết kế: Dứa Florist — trang khách xem + trang quản trị tự thêm mẫu hoa

- Ngày: 2026-12-16
- Trạng thái: **đã duyệt** — chủ dự án yêu cầu trang chạy được trên máy trước, chưa deploy
- Thay thế: trang tĩnh hiện tại (`index.html` + `main.css`, chưa có JS)

## 1. Mục đích và lý do

Tiệm hoa của chị Phan Thị Như Quỳnh (Hoa sáp, hoa tươi, hoa lụa thủ công theo yêu cầu) cần
một trang để **khách xem mẫu hoa**. Chủ tiệm **không biết code** và muốn **tự thêm ảnh và mẫu
hoa mới với tư cách quản trị viên**, không phải nhờ ai sửa file mỗi lần có mẫu mới.

Hiện tại trang là 2 file tĩnh: một màn chào có nút "Tiếp Tục" không có tác dụng, và 4 mẫu hoa
dùng chung ảnh lấy trực tiếp từ Facebook CDN. Ảnh đó đã trả về `403 Forbidden` khi tải và sẽ
hết hạn — tức là ảnh sản phẩm chắc chắn sẽ vỡ. Đây là lý do gốc khiến phải làm lại phần dữ
liệu và ảnh, chứ không chỉ sửa CSS.

## 2. Mục tiêu

- Khách mở link trên điện thoại (chủ yếu từ Facebook/Zalo) là thấy mẫu hoa ngay, không phải
  bấm qua màn chào.
- Chủ tiệm đăng nhập bằng email + mật khẩu, thêm một mẫu hoa mới kèm ảnh trong dưới 1 phút.
- Ảnh nằm trong kho của tiệm, không phụ thuộc link Facebook, không hết hạn.
- Thêm mẫu xong là **mọi khách đều thấy**, không cần tải file lên host thủ công.
- Trang chạy được trên hosting tĩnh (GitHub Pages / Netlify / hosting 28TECH), không cần
  bước build, không cần cài npm để chạy.

## 3. Không phải mục tiêu (non-goals)

- Giỏ hàng, thanh toán, quản lý đơn hàng.
- Nhiều tài khoản quản trị, phân quyền, nhật ký thao tác.
- Nhiều ảnh cho một mẫu, album, video.
- Tìm kiếm, đa ngôn ngữ, blog, trang khuyến mãi.
- Tối ưu SEO nâng cao (schema.org, sitemap) — chỉ đặt thẻ meta cơ bản.

## 4. Anti-goals — những cách thất bại dù trang "chạy được"

- Khách mở link thấy ảnh vỡ hoặc khung trống.
- Quản trị thêm mẫu nhưng khách không thấy (dữ liệu chỉ nằm trên máy quản trị).
- Người lạ xoá/sửa được dữ liệu sản phẩm.
- Lỗi JavaScript làm trang trắng, khách không biết bấm vào đâu.
- Mỗi lần thêm mẫu hoa phải nhờ người biết code.
- Ảnh gốc 5–10MB từ điện thoại làm trang tải hàng chục giây trên 3G.

## 5. Ràng buộc

- **Thuần HTML/CSS/JavaScript**, không framework, không bước build, không bundler. Thư viện
  Supabase nạp bằng ESM từ CDN.
- **Không có máy chủ riêng.** Toàn bộ dữ liệu và ảnh nằm ở Supabase (free tier).
- Supabase free: 500MB database, 1GB storage, 5GB băng thông/tháng. **Project free bị tạm
  dừng sau 7 ngày không có truy cập** — phải có cách xử lý (xem mục 10).
- Ảnh Facebook CDN không tải được từ môi trường phát triển (403) → ảnh phải do quản trị
  viên upload từ điện thoại/máy tính của chủ tiệm.
- **Không hỗ trợ mở bằng `file://`.** `import` ESM từ CDN bị chặn khi origin là `null`, nên
  trang chỉ chạy qua host thật hoặc local server (`npx serve`, Live Server). `SETUP.md` phải
  nói rõ điều này.
- Trang phải dùng được ở màn hình 360px và vẫn đẹp ở 1440px.
- Ngôn ngữ nội dung: tiếng Việt. Toàn bộ chữ trong code (thông báo lỗi, nút) cũng tiếng Việt.

## 6. Các hướng đã cân nhắc

| Hướng | Cách làm | Đánh đổi | Kết quả |
|---|---|---|---|
| 1. Quản trị lưu trong trình duyệt | `localStorage` | Đơn giản nhất, nhưng chỉ máy quản trị thấy thay đổi; khách không thấy; ảnh base64 làm đầy 5–10MB rất nhanh | Loại |
| 2. Quản trị rồi xuất file | Nút "Xuất `products.js`", tải file lên host | Không cần tài khoản, thuần 3 ngôn ngữ, nhưng mỗi lần thêm hoa phải làm thêm bước tải file lên; dễ quên nên khách thấy dữ liệu cũ | Loại |
| 3. Quản trị + lưu online | Supabase (Postgres + Storage + Auth) | Cần tạo tài khoản dịch vụ, dán khoá API, phụ thuộc dịch vụ ngoài, gói free có giới hạn | **Chọn** |

Chủ dự án chọn hướng 3 vì muốn thêm mẫu từ bất kỳ đâu và khách thấy ngay.

**Trong hướng 3, chọn Supabase thay vì Firebase:**
- Một chỗ cho cả 3 thứ cần: bảng dữ liệu (Postgres), kho ảnh (Storage), đăng nhập (Auth).
- Client JS nạp được bằng một dòng `import` từ CDN — không cần build, đúng ràng buộc.
- Phân quyền viết bằng SQL dán một lần vào SQL Editor, đọc lại được, dễ kiểm tra.
- Firebase cần cấu hình riêng cho Firestore + Storage rules, cú pháp rules riêng, và việc
  upload ảnh từ trình duyệt dễ vướng CORS hơn với người mới.

## 7. Thiết kế

### 7.1 Cấu trúc file

```
DuaFlorist/
  index.html            trang khách xem
  admin.html            trang quản trị (đăng nhập + CRUD)
  css/
    main.css            style trang khách
    admin.css           style trang quản trị
  js/
    config.js           SUPABASE_URL, SUPABASE_ANON_KEY, thông tin liên hệ, cấu hình ảnh
    demo-data.js        4 mẫu hoa mẫu, chỉ dùng khi chưa điền khoá Supabase
    format.js           định dạng giá, link Zalo, chuỗi hiển thị (hàm thuần)
    products.js         lọc theo danh mục, danh sách danh mục, sắp xếp (hàm thuần)
    validate.js         kiểm tra dữ liệu form thêm/sửa mẫu (hàm thuần)
    api.js              bọc Supabase: tải sản phẩm, đăng nhập, CRUD, upload
    image.js            nén ảnh bằng canvas trước khi upload
    app.js              render trang khách
    admin.js            đăng nhập, danh sách, thêm/sửa/xoá, upload ảnh
  tests/
    format.test.js      node --test
    products.test.js
    validate.test.js
  package.json          chỉ để chạy test: { "type": "module", "scripts": { "test": "node --test" } }
  supabase/
    schema.sql          tạo bảng, RLS, bucket, policy — dán vào SQL Editor một lần
  SETUP.md              hướng dẫn từng bước tạo Supabase, chạy schema, tạo tài khoản admin
  docs/
    2026-12-16-duaflorist-quan-tri-design.md
```

Không có `node_modules`. Có một `package.json` tối giản chỉ để chạy test bằng `node --test`
(không phụ thuộc gói nào, không phải bước build). Dự án chưa phải git repo; sẽ khởi tạo `git`
và commit lần đầu trước khi sửa code (để có đường lùi).

### 7.2 Dữ liệu

Bảng `products`:

```sql
create table public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,                    -- "Hoa hồng trắng sáp kèm quà tặng"
  category    text not null default 'Hoa sáp',  -- Hoa sáp / Hoa lụa / Hoa tươi
  price       integer not null check (price >= 0),      -- VND, không có phần lẻ
  old_price   integer check (old_price is null or old_price >= 0),
  description text,
  image_url   text,                             -- URL công khai trong Storage
  image_path  text,                             -- đường dẫn trong bucket, để xoá ảnh cũ
  is_visible  boolean not null default true,    -- tắt = ẩn khỏi trang khách
  created_at  timestamptz not null default now()
);
```

Phân quyền (RLS bật):
- `select` cho mọi người, **chỉ** dòng `is_visible = true`.
- `insert` / `update` / `delete` chỉ cho người đã đăng nhập (`auth.role() = 'authenticated'`).

> Điều kiện đi kèm, bắt buộc: **tắt "Allow new users to sign up" trong Supabase Auth.** Nếu để
> mở, bất kỳ ai gọi `auth.signUp` bằng anon key công khai cũng thành `authenticated` và xoá
> được sản phẩm — đúng vào anti-goal ở mục 4. Việc này là một bước trong `SETUP.md` và có một
> mục kiểm tra riêng ở mục 9.

Seed: `schema.sql` chèn sẵn 4 mẫu đang có trên trang cũ (tên như hiện tại, giá 350.000₫, giá cũ
400.000₫, danh mục suy ra từ tên) với `image_url = null`. Giá này là **giá tạm** lấy từ trang
cũ; chủ tiệm sửa lại trong trang quản trị. Nhờ vậy trang có nội dung ngay khi bàn giao, và
trạng thái "chưa có ảnh" cũng được nhìn thấy thật.

Storage: bucket `products`, đọc công khai, ghi/xoá chỉ người đã đăng nhập.
Giới hạn dung lượng mỗi file 5MB ở phía bucket, và phía client nén trước khi upload.

Không có bảng `settings`; thông tin liên hệ (Zalo, điện thoại, địa chỉ, giờ mở cửa) để trong
`js/config.js` — sửa một lần, ít thay đổi.

### 7.3 Trang khách (`index.html`)

Luồng: mở trang → hiện khung xương (skeleton) → tải sản phẩm → render lưới.

Các khối:
1. **Đầu trang**: nền là gradient + hoạ tiết CSS (không dùng ảnh — dự án không có ảnh dùng
   được, toàn bộ ảnh cũ là link Facebook đã 403, và thêm một file ảnh nặng chỉ làm chậm trang
   đầu), tên "Dứa Florist", một câu mô tả ("Hoa sáp & hoa lụa thủ công theo yêu cầu"), 2 nút:
   "Xem mẫu hoa" (cuộn xuống) và "Nhắn Zalo" (`https://zalo.me/<số>`).
2. **Lọc danh mục**: hiện các chip "Tất cả / Hoa sáp / Hoa lụa / Hoa tươi" dựa trên danh mục
   thực có trong dữ liệu. Nếu chỉ có 1 danh mục thì ẩn cả hàng chip.
3. **Mẫu hoa**: lưới card. Mỗi card: ảnh (tỉ lệ 4:5, `lazy`, `aspect-ratio` để không nhảy
   trang khi ảnh chưa tải), tên, giá `350.000₫` (kèm `old_price` gạch ngang nếu có), nhãn
   danh mục, nút **"Nhắn Zalo để đặt"**: chép sẵn câu "Mình muốn đặt mẫu: <tên>" vào clipboard,
   hiện dòng nhắc "Đã chép tên mẫu — dán vào chat nhé", rồi mở `https://zalo.me/<số>`. (Link
   `zalo.me` không nhận sẵn nội dung tin nhắn, nên phải chép qua clipboard.)
   2 cột ở màn hình < 640px, 3 cột < 1024px, 4 cột trên nữa.
4. **Liên hệ**: Zalo, điện thoại, địa chỉ, giờ mở cửa, link Facebook.
5. **Chân trang**: "Made by Phan Thị Như Quỳnh".

Trạng thái phải xử lý: đang tải (skeleton), không có mẫu nào (thông báo + nút Zalo), lỗi
mạng/dịch vụ (thông báo tiếng Việt + nút "Thử lại"), ảnh lỗi (nền màu + biểu tượng hoa).

Bấm vào ảnh/tên mở một khung xem nhanh (ảnh lớn + mô tả đầy đủ + nút Zalo) — dùng `<dialog>`
của trình duyệt, không cần thư viện.

### 7.4 Trang quản trị (`admin.html`)

1. **Đăng nhập**: email + mật khẩu qua Supabase Auth. Không có nút đăng ký; tài khoản do
   chủ tiệm tạo tay trong Supabase (hướng dẫn trong `SETUP.md`). Sai mật khẩu → thông báo
   tiếng Việt, không nói rõ email có tồn tại hay không.
2. **Danh sách**: bảng các mẫu hiện có (ảnh nhỏ, tên, giá, danh mục, ẩn/hiện), nút Sửa / Xoá,
   nút "Thêm mẫu hoa", nút "Đăng xuất".
3. **Form thêm/sửa**: tên (bắt buộc), danh mục (chọn trong 3 + cho nhập mới), giá (bắt buộc,
   số nguyên VND, hiện kèm định dạng "350.000₫" ngay khi gõ), giá cũ (không bắt buộc), mô tả,
   ảnh (bắt buộc khi thêm mới), công tắc "Hiện trên trang khách".
4. **Upload ảnh**: chọn từ điện thoại/máy tính → nén ở client bằng canvas về cạnh dài 1280px,
   WebP chất lượng 0.82 (fallback JPEG nếu trình duyệt không hỗ trợ) → upload lên bucket →
   lưu URL. Hiện thanh tiến trình và ảnh xem trước. Ảnh gốc 5–10MB thường còn 150–400KB.
   Ảnh HEIC của iPhone đọc được trên Safari (đường chính); nếu trình duyệt không giải mã được
   ảnh đã chọn (HEIC trên Chrome Android/máy tính) thì báo lỗi tiếng Việt rõ ràng, chỉ cách
   chuyển sang JPEG, và không upload file hỏng.
5. **Xoá**: hỏi xác nhận, xoá cả dòng dữ liệu và file ảnh trong Storage. Nếu xoá ảnh lỗi thì
   vẫn xoá dòng dữ liệu và báo lại.
6. **Ẩn thay vì xoá**: khuyến khích dùng công tắc "Hiện" — dữ liệu giữ lại được.

Phiên đăng nhập được Supabase giữ trong localStorage; mở lại `admin.html` không phải đăng nhập
lại. Có nút Đăng xuất.

### 7.5 Bảo mật

- `SUPABASE_ANON_KEY` nằm trong code công khai là **bình thường và đúng thiết kế**; thứ bảo vệ
  dữ liệu là RLS. Tuyệt đối không đưa `service_role` key vào bất kỳ file nào.
- RLS phải được kiểm tra bằng tay: dùng `curl` hoặc tab ẩn danh gọi REST API với anon key,
  thử `insert`/`delete` → phải bị từ chối.
- Chỉ 1 tài khoản admin, mật khẩu ≥ 12 ký tự, bật xác nhận email ở Supabase.
- **Tắt "Allow new users to sign up"** trong Supabase Auth (xem ghi chú ở mục 7.2). Kiểm tra
  bằng cách gọi `auth.signUp` với anon key: phải bị từ chối.
- Không có chức năng đăng ký, quên mật khẩu trên UI (nếu quên thì đặt lại trong Supabase).

### 7.6 Hiệu năng

- Ảnh: nén trước khi upload, `width`/`height` hoặc `aspect-ratio` để tránh nhảy layout,
  `loading="lazy"` cho mọi ảnh trừ ảnh đầu trang.
- Chỉ một request Supabase cho trang khách (`select` các cột cần, `order by created_at desc`).
- Không nạp Font Awesome; icon là SVG inline trong HTML.
- Font: dùng font hệ thống (`system-ui, "Segoe UI", sans-serif`) để không phải tải font ngoài.

### 7.7 Chế độ xem mẫu (khi chưa nối Supabase)

Vì trang chưa deploy và chưa chắc đã có project Supabase ngay, `js/config.js` xuất phát với
`SUPABASE_URL` và `SUPABASE_ANON_KEY` để trống. Khi trống:

- **Trang khách** render 4 mẫu trong `js/demo-data.js` (kèm khung ảnh chờ) và hiện một dải
  thông báo màu vàng ở đầu trang: "Đang xem dữ liệu mẫu — chưa nối Supabase". Xem được ngay
  cách trình bày, kích thước ảnh, bố cục trên điện thoại mà không cần tạo tài khoản nào.
- **Trang quản trị** không hiện form đăng nhập mà hiện một khung hướng dẫn ngắn trỏ tới
  `SETUP.md`.

Điền khoá vào `config.js` là hai trang tự chuyển sang dữ liệu thật, dải thông báo biến mất.
Chế độ này không được dùng ở bản chạy thật: dải thông báo vàng là dấu hiệu để không ai nhầm.

### 7.8 Các quyết định của người thiết kế (chủ dự án xem lại khi đọc)

1. Supabase thay vì Firebase (lý do ở mục 6).
2. Email + mật khẩu, một tài khoản, không có trang đăng ký.
3. Không có bước build; thư viện Supabase nạp qua ESM CDN.
4. Bỏ màn chào "Tiếp Tục", vào thẳng nội dung.
5. Bỏ nút giỏ hàng; thay bằng nút "Nhắn Zalo để đặt" (kèm tên mẫu trong tin nhắn).
6. Một ảnh cho mỗi mẫu hoa.
7. Giá lưu bằng số nguyên VND, hiển thị có dấu chấm và `₫`.
8. Danh mục là chữ tự do, mặc định gợi ý 3 giá trị; hàng lọc tự sinh từ dữ liệu.
9. Sắp xếp mới nhất lên đầu; chưa có kéo thả sắp xếp.
10. Thông tin liên hệ để trong `js/config.js`, không có trong trang quản trị.
11. Ảnh nền đầu trang là file tĩnh trong `images/`, chủ tiệm thay bằng cách thay file.
12. Sẽ khởi tạo git trước khi sửa, để quay lại được bản cũ.
13. Chưa deploy: chạy local bằng local server, có chế độ xem mẫu (mục 7.7) để duyệt được
    giao diện trước khi tạo Supabase.
14. Không làm cơ chế chống Supabase tự tạm dừng; chỉ ghi cảnh báo trong `SETUP.md` (vì chưa
    có nơi host để gắn lịch chạy định kỳ).

### 7.8 Phần để người thiết kế tự quyết khi làm

- Tên class CSS, cấu trúc hàm JS, cách chia module.
- Màu sắc và typography cụ thể (tông kem – hồng phấn – xanh lá nhạt, chữ tiêu đề serif).
- Cách hiển thị skeleton và hiệu ứng chuyển cảnh.
- Nội dung câu chữ cụ thể của thông báo lỗi, mô tả mặc định.

## 8. Việc chủ dự án phải làm (không thể làm thay)

1. Tạo tài khoản Supabase (miễn phí) và một project — tôi viết hướng dẫn từng bước.
2. Dán `supabase/schema.sql` vào SQL Editor một lần.
3. Tạo tài khoản admin (email + mật khẩu) trong Supabase.
4. Dán `SUPABASE_URL` và `SUPABASE_ANON_KEY` vào `js/config.js`.
5. Điền số Zalo, số điện thoại, địa chỉ, giờ mở cửa thật vào `js/config.js`.
6. Tải ảnh gốc các mẫu hoa từ điện thoại/Facebook về, rồi upload qua trang quản trị.
7. Chưa cần chọn nơi đặt trang. Khi chạy thử, mở bằng local server (không dùng `file://`).
   Deploy là bước riêng, làm sau khi trang đã chạy đúng ở máy.

## 9. Nghiệm thu

- [ ] Chưa điền khoá Supabase: trang khách hiện 4 mẫu và dải thông báo vàng; `admin.html` hiện
  khung hướng dẫn thay vì form đăng nhập.
- [ ] Mở bằng `file://`: thấy hướng dẫn phải dùng local server (không im lặng trắng trang).
- [ ] Mở trang khách trên điện thoại 360px: không tràn ngang, đọc được, ảnh đúng tỉ lệ.
- [ ] Chưa đăng nhập, mở `admin.html`: chỉ thấy form đăng nhập.
- [ ] Đăng nhập sai: thông báo tiếng Việt, không lộ thông tin.
- [ ] Thêm mẫu có ảnh 8MB: upload thành công, ảnh lưu < 500KB, khách thấy sau khi tải lại.
- [ ] Tắt "Hiện": khách không thấy mẫu đó nữa.
- [ ] Xoá mẫu: dòng dữ liệu và file ảnh đều mất.
- [ ] Gọi REST API bằng anon key, thử `insert`: bị từ chối 401/403.
- [ ] Gọi `auth.signUp` bằng anon key sau khi tắt đăng ký: bị từ chối.
- [ ] Mẫu chưa có ảnh: hiện khung ảnh chờ, không phải ô vỡ.
- [ ] Ngắt mạng khi mở trang khách: có thông báo và nút "Thử lại", không phải trang trắng.
- [ ] Danh sách trống: có thông báo và nút Zalo, không phải khoảng trắng.
- [ ] Giá hiển thị đúng định dạng `350.000₫`, giá cũ gạch ngang.

## 10. Rủi ro và cách xử lý

| Rủi ro | Ảnh hưởng | Cách xử lý |
|---|---|---|
| Supabase free tạm dừng project sau 7 ngày không truy cập | Trang khách báo lỗi | Ghi rõ trong `SETUP.md`; thêm script kiểm tra định kỳ hoặc nhắc chủ tiệm mở trang mỗi tuần; cân nhắc gói trả phí khi ổn định |
| Hết 1GB storage | Không upload được ảnh mới | Nén client; giới hạn 5MB/file; xoá ảnh mẫu đã bỏ |
| Cấu hình RLS sai | Người lạ sửa/xoá dữ liệu | Kiểm tra bằng anon key trước khi bàn giao; để policy trong `schema.sql` có thể chạy lại |
| Ảnh gốc chỉ có trên Facebook | Không có ảnh để upload | Chủ tiệm tải từ điện thoại; trang vẫn chạy với khung ảnh chờ |
| Chủ tiệm quên mật khẩu | Không vào được quản trị | Hướng dẫn đặt lại mật khẩu trong Supabase |
| Mất `js/config.js` khi đổi máy | Phải cấu hình lại | Ghi các khoá này vào `SETUP.md` (không phải khoá bí mật) |

## 11. Ngoài phạm vi, làm sau nếu cần

Giỏ hàng và đặt hàng online; nhiều ảnh cho một mẫu; form "đặt hoa theo yêu cầu"; kéo thả sắp
xếp; tìm kiếm; đếm lượt xem; đa ngôn ngữ; SEO nâng cao; thông báo Zalo tự động.

## 12. Kết quả kiểm tra trên máy (2026-12-16)

- `npm test`: 32/32 pass (giá, link Zalo, lọc danh mục, validate form, render HTML, dữ liệu mẫu).
- `node --check` cho 11 file JS/mjs: không lỗi cú pháp.
- `npm start` → `http://localhost:4173/`: trả 200; các file CSS/JS trả 200.
- Chrome headless chụp màn hình ở 500px và 1280px: banner vàng, 4 khung ảnh chờ, 3 chip lọc,
  lưới 4 cột trên máy tính, không tràn ngang.
- Điều khiển trình duyệt thật qua CDP ở 360px: 2 cột (158px + 158px), `scrollWidth -
  clientWidth = 0` (không tràn ngang), banner tự xuống dòng, tiêu đề vừa khung 328px.
- CDP ở 1280px: bấm chip "Hoa sáp" còn đúng 2 mẫu, bấm "Tất cả" lại thành 4; 4 nút Zalo;
  banner đúng nội dung; không tràn ngang.
- `admin.html`: hiện đúng khung "Chưa nối Supabase", không hiện form đăng nhập.
- **Chưa kiểm chứng được** (cần project Supabase thật): đăng nhập, RLS, upload/nén ảnh, xoá
  kèm file ảnh, trạng thái lỗi mạng khi đã nối Supabase. Mục 9 và 10 vẫn là checklist hướng
  dẫn trong `SETUP.md`, chưa phải kết quả đã chạy.

Ghi chú: headless Chrome có chiều rộng tối thiểu 500px nên chụp ảnh ở 390px bị cắt; đã dùng
CDP `Emulation.setDeviceMetricsOverride` để kiểm tra đúng 360px thay vì chỉ dựa vào media query.
