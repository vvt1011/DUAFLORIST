# Dứa Florist — Trang khách xem + Quản trị Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng trang trưng bày hoa chạy được trên máy chủ tiệm (local server), có trang quản trị cho phép tự thêm mẫu hoa kèm ảnh qua Supabase.

**Architecture:** Site tĩnh, không bước build. Ba lớp: hàm thuần (định dạng, lọc, kiểm tra, render chuỗi HTML) có test bằng `node --test`; lớp mỏng gọi Supabase (`js/api.js`, nạp bằng `import()` động) và nén ảnh (`js/image.js`); lớp gắn DOM (`js/app.js`, `js/admin.js`). Khi `config.supabaseUrl` trống, trang chạy ở chế độ dữ liệu mẫu nên xem được ngay mà chưa cần tạo Supabase.

**Tech Stack:** HTML, CSS thuần, ES modules, `@supabase/supabase-js` v2 nạp qua ESM CDN, `node --test` để test.

**Spec:** `docs/2026-12-16-duaflorist-quan-tri-design.md`

## Global Constraints

- Thuần HTML/CSS/JS; không framework, không bundler, không bước build, không `node_modules`.
- Không hỗ trợ `file://`; mọi kiểm tra chạy qua local server.
- Toàn bộ chữ hiển thị cho người dùng bằng tiếng Việt.
- Giá lưu số nguyên VND, hiển thị dạng `350.000₫`.
- Không đưa `service_role` key vào bất kỳ file nào; anon key nằm trong `js/config.js`.
- Icon là SVG inline, không dùng Font Awesome; font hệ thống.
- Trang khách phải dùng được ở 360px và 1440px.
- Mỗi task kết thúc bằng commit.

## Review Focus

1. Giá `null`/`0`/chuỗi trong dữ liệu → card phải không bao giờ hiện `NaN₫` hay `undefined₫`.
2. Tên mẫu toàn khoảng trắng hoặc rất dài → không tạo được mẫu tên rỗng, không vỡ layout.
3. `image_url` null hoặc ảnh tải lỗi → khung chờ có biểu tượng, không phải icon vỡ.
4. Số Zalo trống hoặc có khoảng trắng/dấu chấm → nút không mở link rỗng.
5. Supabase lỗi hoặc mất mạng → câu tiếng Việt + nút "Thử lại", không phải trang trắng.

---

### Task 1: Nền dự án (git, test runner, config, dữ liệu mẫu)

**Files:**
- Create: `.gitignore`, `package.json`, `js/config.js`, `js/demo-data.js`, `tests/demo-data.test.js`

**Interfaces:**
- Produces: `export const config` với các khoá `supabaseUrl`, `supabaseAnonKey`, `zalo`, `phone`, `address`, `hours`, `facebookUrl` (đều `string`, khoá Supabase để `''`); `export const demoProducts` là mảng 4 object `{ id, name, category, price, old_price, image_url, is_visible, created_at }`.

- [ ] **Step 1: Khởi tạo git và test runner**

```bash
git init
```
Tạo `package.json`: `{"name":"duaflorist","private":true,"type":"module","scripts":{"test":"node --test"}}`
Tạo `.gitignore` với `node_modules/` và `.DS_Store`.

- [ ] **Step 2: Viết test cho dữ liệu mẫu**

`tests/demo-data.test.js`: import `demoProducts`; assert độ dài 4; mọi phần tử có `name` không rỗng, `price` là số nguyên ≥ 0, `category` không rỗng, `image_url === null`, `is_visible === true`.

- [ ] **Step 3: Chạy test để thấy nó fail**

Run: `npm test`
Expected: FAIL — không tìm thấy module `js/demo-data.js`.

- [ ] **Step 4: Viết `js/demo-data.js`**

4 mẫu, tên đúng như trang cũ: "Hoa hồng trắng sáp kèm quà tặng", "Hoa hồng lụa kèm quà tặng", "Hoa hồng lụa trắng kèm quà tặng", "Hoa hồng sáp tím mộng mơ kèm quà tặng"; `price: 350000`, `old_price: 400000`; danh mục "Hoa sáp" cho mẫu 1 và 4, "Hoa lụa" cho mẫu 2 và 3.

- [ ] **Step 5: Viết `js/config.js`**

`export const config = { supabaseUrl: '', supabaseAnonKey: '', zalo: '', phone: '', address: '', hours: '', facebookUrl: '' }` kèm chú thích tiếng Việt cho từng khoá.

- [ ] **Step 6: Chạy test, phải pass**

Run: `npm test` — Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add package.json .gitignore js/config.js js/demo-data.js tests/demo-data.test.js
git commit -m "add project scaffold, config and demo product data"
```

---

### Task 2: Định dạng giá và link Zalo

**Files:**
- Create: `js/format.js`, `tests/format.test.js`

**Interfaces:**
- Produces: `formatVnd(value) -> string`, `zaloUrl(phone) -> string`, `orderMessage(name) -> string`.

- [ ] **Step 1: Viết test fail**

`tests/format.test.js`:
- `formatVnd(350000) === '350.000₫'`
- `formatVnd(0) === '0₫'`
- `formatVnd(1234567) === '1.234.567₫'`
- `formatVnd(null) === ''`, `formatVnd(NaN) === ''`, `formatVnd('abc') === ''`
- `zaloUrl('0912 345 678') === 'https://zalo.me/0912345678'`
- `zaloUrl('0912.345.678') === 'https://zalo.me/0912345678'`
- `zaloUrl('') === ''`, `zaloUrl('123') === ''`
- `orderMessage('Hoa hồng') === 'Mình muốn đặt mẫu: Hoa hồng'`

- [ ] **Step 2: Chạy test, thấy fail**

Run: `node --test tests/format.test.js` — Expected: FAIL, module không tồn tại.

- [ ] **Step 3: Viết `js/format.js`**

`formatVnd` chèn dấu chấm phân cách nghìn bằng `toLocaleString('vi-VN')` trên số nguyên; trả `''` khi giá trị không phải số hữu hạn. `zaloUrl` bỏ mọi ký tự không phải số, trả `''` nếu còn dưới 8 chữ số.

- [ ] **Step 4: Chạy test, phải pass**

Run: `node --test tests/format.test.js` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/format.js tests/format.test.js
git commit -m "add price and zalo link formatting"
```

---

### Task 3: Lọc theo danh mục

**Files:**
- Create: `js/products.js`, `tests/products.test.js`

**Interfaces:**
- Produces: `ALL = 'Tất cả'`, `visibleProducts(list)`, `categoriesOf(list)`, `filterProducts(list, category)`.

- [ ] **Step 1: Viết test fail**

`tests/products.test.js`:
- `visibleProducts([{is_visible:true},{is_visible:false},{}])` trả 2 phần tử (dòng thiếu `is_visible` coi như hiện).
- `categoriesOf([...])` với danh mục `['Hoa sáp','Hoa lụa','Hoa sáp']` trả `['Hoa sáp','Hoa lụa']`, bỏ danh mục rỗng.
- `filterProducts(list, ALL)` trả đủ số phần tử; `filterProducts(list, 'Hoa lụa')` chỉ trả mẫu Hoa lụa.

- [ ] **Step 2: Chạy test, thấy fail**

Run: `node --test tests/products.test.js` — Expected: FAIL.

- [ ] **Step 3: Viết `js/products.js`**

Giữ nguyên thứ tự xuất hiện khi gom danh mục; so sánh danh mục sau `trim()`.

- [ ] **Step 4: Chạy test, phải pass**

Run: `node --test tests/products.test.js` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/products.js tests/products.test.js
git commit -m "add category filtering helpers"
```

---

### Task 4: Kiểm tra dữ liệu form

**Files:**
- Create: `js/validate.js`, `tests/validate.test.js`

**Interfaces:**
- Produces: `validateProduct({ name, price, old_price }) -> { ok: boolean, errors: { name?: string, price?: string, oldPrice?: string } }`.

- [ ] **Step 1: Viết test fail**

`tests/validate.test.js`:
- `name: '   '` → `ok === false`, có `errors.name`.
- `{ name: 'Hoa', price: '350000' }` → `ok === true`.
- `price: '350.000'` → lỗi `errors.price`.
- `price: '-5'` → lỗi `errors.price`; `price: ''` → lỗi.
- `old_price: '400000'` với `price: '350000'` → `ok === true`.
- `old_price: '300000'` với `price: '350000'` → lỗi `errors.oldPrice`.
- `old_price: ''` → không có `errors.oldPrice`.
- `{ name: 'Hoa', price: 350000 }` (số, không phải chuỗi) → `ok === true`.

- [ ] **Step 2: Chạy test, thấy fail**

Run: `node --test tests/validate.test.js` — Expected: FAIL.

- [ ] **Step 3: Viết `js/validate.js`**

Dùng `Number(value)` và `Number.isInteger`; giá cũ phải lớn hơn giá bán khi được điền. Thông báo lỗi tiếng Việt: `'Vui lòng nhập tên mẫu hoa'`, `'Giá phải là số nguyên từ 0 trở lên'`, `'Giá cũ phải lớn hơn giá bán'`.

- [ ] **Step 4: Chạy test, phải pass**

Run: `node --test tests/validate.test.js` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/validate.js tests/validate.test.js
git commit -m "add product form validation"
```

---

### Task 5: Render HTML của một mẫu hoa

**Files:**
- Create: `js/render.js`, `tests/render.test.js`

**Interfaces:**
- Consumes: `formatVnd`, `zaloUrl` từ `js/format.js`.
- Produces: `escapeHtml(text) -> string`, `renderCard(product, options) -> string`, `renderSkeleton(count) -> string`, `renderEmptyState() -> string`, `renderErrorState(message) -> string`, `renderBanner(text) -> string`.

- [ ] **Step 1: Viết test fail**

`tests/render.test.js`:
- `renderCard({name:'Hoa hồng', price:350000, old_price:400000, category:'Hoa sáp', image_url:null})` chứa `Hoa hồng`, chứa `350.000₫`, chứa `400.000₫`, chứa `Hoa sáp`, chứa `data-placeholder="true"`.
- Cùng card nhưng `price: null` → không chứa `NaN`, không chứa `undefined`.
- `renderCard({name:'<b>x</b>', price:1, category:'Hoa sáp'})` không chứa `<b>x</b>` (đã escape) mà chứa `&lt;b&gt;`.
- `renderErrorState('Lỗi mạng')` chứa `Lỗi mạng` và chứa `Thử lại`.
- `renderEmptyState()` chứa `Chưa có mẫu hoa`.
- `renderBanner('Đang xem dữ liệu mẫu')` chứa chuỗi đó và có `role="status"`.

- [ ] **Step 2: Chạy test, thấy fail**

Run: `node --test tests/render.test.js` — Expected: FAIL.

- [ ] **Step 3: Viết `js/render.js`**

Trả chuỗi HTML; ảnh thiếu thì render `<div class="card-media" data-placeholder="true">` chứa SVG bông hoa; mọi giá trị chèn vào đều qua `escapeHtml`.

- [ ] **Step 4: Chạy test, phải pass**

Run: `node --test tests/render.test.js` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/render.js tests/render.test.js
git commit -m "add html renderers for product cards and states"
```

---

### Task 6: Trang khách chạy ở chế độ dữ liệu mẫu

**Files:**
- Modify: `index.html` (thay toàn bộ nội dung cũ)
- Modify: `css/main.css` (thay toàn bộ nội dung cũ)
- Create: `js/app.js`

**Interfaces:**
- Consumes: `config`, `demoProducts`, `visibleProducts`, `categoriesOf`, `filterProducts`, `ALL`, các hàm render ở Task 5.
- Produces: `js/app.js` xuất `initApp()`; trang chạy được khi `config.supabaseUrl === ''`.

- [ ] **Step 1: Viết `index.html`**

Cấu trúc: `<header class="hero">` (tên tiệm, mô tả, 2 nút), `<div id="banner">`, `<nav id="filters">`, `<main><div id="grid" class="grid">`, `<section class="contact">`, `<footer>`. Chỉ nạp `<script type="module" src="js/app.js">`, icon SVG inline.

- [ ] **Step 2: Viết `js/app.js`**

Đọc `config`; nếu `supabaseUrl` trống → dựng banner "Đang xem dữ liệu mẫu — chưa nối Supabase", lấy `demoProducts`, render lưới + chip lọc, gắn sự kiện lọc và nút Zalo (dùng `navigator.clipboard.writeText(orderMessage(name))` rồi mở `zaloUrl(config.zalo)`; nếu `zaloUrl` trả `''` thì ẩn nút).

- [ ] **Step 3: Viết `css/main.css`**

Lưới `grid-template-columns: repeat(auto-fill, minmax(160px, 1fr))`, tối thiểu 2 cột ở 360px; ảnh `aspect-ratio: 4 / 5`; tông kem `#fdf8f4`, hồng phấn `#e8b4b8`, xanh lá `#5f7a61`; tiêu đề serif.

- [ ] **Step 4: Chạy local server và kiểm tra**

Run: `npx --yes serve . -l 4173` (một terminal riêng), rồi `curl http://127.0.0.1:4173/`
Expected: HTML có `Dứa Florist`. Mở `http://127.0.0.1:4173/` trên trình duyệt: thấy banner vàng, 4 mẫu, 4 khung ảnh chờ, 2 chip lọc hoạt động, không tràn ngang ở 360px.

- [ ] **Step 5: Commit**

```bash
git add index.html css/main.css js/app.js
git commit -m "build customer page with demo data rendering"
```

---

### Task 7: Lớp Supabase và nén ảnh

**Files:**
- Create: `js/api.js`, `js/image.js`

**Interfaces:**
- Produces: `isConfigured() -> boolean`; `listProducts() -> Promise<Array>`; `signIn(email, password)`; `signOut()`; `getSession()`; `listAllProducts()`; `createProduct(data)`; `updateProduct(id, patch)`; `deleteProduct(row)`; `uploadImage(file) -> Promise<{url, path}>`; `compressImage(file, options) -> Promise<{blob, width, height}>`.

- [ ] **Step 1: Viết `js/api.js`**

Nạp thư viện bằng `const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')` chỉ khi đã cấu hình. `deleteProduct` xoá file trong bucket `products` trước (bỏ qua lỗi xoá file nhưng vẫn xoá dòng dữ liệu), rồi xoá dòng.

- [ ] **Step 2: Viết `js/image.js`**

`compressImage` dùng `createImageBitmap`; vẽ lên canvas cạnh dài `maxSide` (mặc định 1280); xuất `image/webp` quality 0.82, nếu `canvas.toBlob` trả null thì thử `image/jpeg`. Ném `Error('Trình duyệt không đọc được ảnh này. Bạn thử đổi sang ảnh JPG hoặc chụp lại nhé.')` khi giải mã thất bại.

- [ ] **Step 3: Kiểm tra cú pháp**

Run: `node --check js/api.js` — Expected: không lỗi. (Lưu ý: `node --check` không chạy được file có `import` động ở top-level; nếu báo lỗi cú pháp do đó, dùng `node --input-type=module -e "import('./js/api.js')"` và chấp nhận lỗi "Cannot find package" là đạt.)

- [ ] **Step 4: Commit**

```bash
git add js/api.js js/image.js
git commit -m "add supabase wrapper and client-side image compression"
```

---

### Task 8: Trang quản trị

**Files:**
- Create: `admin.html`, `css/admin.css`, `js/admin.js`

**Interfaces:**
- Consumes: toàn bộ `js/api.js`, `js/validate.js`, `js/format.js`, `js/render.js`.
- Produces: trang quản trị; khi chưa cấu hình Supabase hiện khung hướng dẫn trỏ `SETUP.md`.

- [ ] **Step 1: Viết `admin.html`**

Ba khối ẩn/hiện bằng thuộc tính `hidden`: `#setup-notice` (chưa cấu hình), `#login` (email, mật khẩu, nút Đăng nhập), `#panel` (nút Thêm mẫu hoa, Đăng xuất, bảng danh sách, form thêm/sửa).

- [ ] **Step 2: Viết `js/admin.js`**

Luồng: `isConfigured()` → nếu không, hiện `#setup-notice`. Nếu có: `getSession()` → có phiên thì vào `#panel`, không thì `#login`. Form dùng `validateProduct` chặn submit và hiện lỗi dưới từng ô. Upload: `compressImage` → `uploadImage` → lưu URL. Xoá: `confirm('Xoá mẫu hoa này?')`.

- [ ] **Step 3: Kiểm tra trang tải được**

Run: `curl http://127.0.0.1:4173/admin.html` với server ở Task 6.
Expected: HTML có `Quản trị` và `id="setup-notice"`. Mở trình duyệt: thấy khung hướng dẫn, không có form đăng nhập.

- [ ] **Step 4: Commit**

```bash
git add admin.html css/admin.css js/admin.js
git commit -m "add admin page with login, crud form and image upload"
```

---

### Task 9: Schema Supabase và hướng dẫn cài đặt

**Files:**
- Create: `supabase/schema.sql`, `SETUP.md`

- [ ] **Step 1: Viết `supabase/schema.sql`**

Đúng như spec mục 7.2: bảng `products` + chú thích cột; bật RLS; policy select công khai chỉ dòng `is_visible`; policy insert/update/delete cho `authenticated`; tạo bucket `products` (public) nếu chưa có; policy storage cho authenticated; 4 dòng seed với `image_url = null`.

- [ ] **Step 2: Viết `SETUP.md`**

Các bước, mỗi bước có ảnh chụp màn hình bằng lời: tạo project Supabase → SQL Editor dán `schema.sql` → Storage kiểm tra bucket `products` → Authentication tạo user admin (**tắt "Allow new users to sign up"**) → lấy Project URL + anon key dán vào `js/config.js` → điền Zalo/điện thoại/địa chỉ → mở `admin.html` thêm mẫu → cảnh báo project free tự tạm dừng sau 7 ngày và cách mở lại → ghi chú không dùng `file://`.

- [ ] **Step 3: Kiểm tra SQL không có lỗi cú pháp rõ ràng**

Đọc lại `schema.sql`: mọi `create policy` nằm trong `alter table ... enable row level security`, tên policy duy nhất, không dùng `auth.role()` ở vị trí `with check` sai.

- [ ] **Step 4: Commit**

```bash
git add supabase/schema.sql SETUP.md
git commit -m "add supabase schema and vietnamese setup guide"
```

---

### Task 10: Chạy toàn bộ và nghiệm thu

- [ ] **Step 1: Chạy test**

Run: `npm test` — Expected: PASS toàn bộ, 0 fail.

- [ ] **Step 2: Chạy server và kiểm tra bằng curl**

Run: `npx --yes serve . -l 4173`
`curl -s http://127.0.0.1:4173/ | grep -c "Dứa Florist"` → ≥ 1
`curl -s http://127.0.0.1:4173/admin.html | grep -c "setup-notice"` → ≥ 1
`curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4173/js/app.js` → `200`

- [ ] **Step 3: Kiểm tra bằng mắt trên trình duyệt**

Mở `http://127.0.0.1:4173/`: banner vàng, 4 mẫu, khung ảnh chờ, chip lọc đổi được, thu nhỏ cửa sổ còn 360px không tràn ngang, bấm "Xem mẫu hoa" cuộn xuống, nút Zalo ẩn khi `config.zalo` trống.

- [ ] **Step 4: Cập nhật tài liệu thiết kế**

Ghi vào spec mục 9 kết quả thật của từng mục checklist (đã kiểm / chưa kiểm được vì chưa có Supabase).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "verify customer page and admin page on local server"
```
