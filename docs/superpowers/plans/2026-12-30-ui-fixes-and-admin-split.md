# Tách trang Quản trị & Di chuyển Dải băng chuyển động (Banner) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Di chuyển khung dải băng chuyển động (banner) xuống phía dưới cẩm nang / ý nghĩa loài hoa trên trang khách, và tách trang quản trị chung thành các trang quản lý riêng biệt từng phần (Sản phẩm, Ý nghĩa hoa, Banner).

**Architecture:** 
- Trang khách (`index.html` & `js/app.js`): Thay đổi vị trí hiển thị của banner ribbon xuống sidebar bên dưới phần cẩm nang.
- Trang quản trị: Tách thành các file HTML riêng hoặc các tab/trang độc lập:
  - `admin-products.html` (Quản lý mẫu hoa)
  - `admin-meanings.html` (Quản lý ý nghĩa hoa)
  - `admin-banners.html` (Quản lý banner)
  - Hoặc một trang tổng hợp có phân chia section/tab rõ ràng, nhưng yêu cầu của người dùng là "phân sang từng trang riêng". Do đó chúng ta sẽ tạo các trang HTML riêng biệt (hoặc điều hướng qua lại từ trang đăng nhập/chính).

**Tech Stack:** HTML5, CSS3, JavaScript Modules (Vanilla JS), Supabase.

**Spec:** User request: "để khung phần dải băng chuyền xuống phía dưới cẩm nang và phần quản trị mỗi loại sẽ đc phân sang từng trang riêng"

## Global Constraints
- Giữ nguyên cấu trúc phong cách thiết kế pastel nhẹ nhàng hiện có (`css/main.css`).
- Tận dụng logic API hiện tại trong `js/api.js`.

---

## Task 1: Di chuyển dải băng chuyển động (Banner) xuống dưới cẩm nang trên trang khách

**Files:**
- Modify: `index.html`
- Modify: `js/app.js`

- [ ] **Step 1: Cập nhật `index.html` để di chuyển `#banner-ribbon` vào sidebar (phía dưới cẩm nang hoa)**
- [ ] **Step 2: Cập nhật `js/app.js` để render banner vào vị trí mới đúng cách**
- [ ] **Step 3: Kiểm tra giao diện trang khách**

## Task 2: Tách trang quản trị thành các trang riêng biệt cho từng loại

**Files:**
- Create: `admin-products.html`
- Create: `admin-meanings.html`
- Create: `admin-banners.html`
- Create: `js/admin-products.js`
- Create: `js/admin-meanings.js`
- Create: `js/admin-banners.js`
- Modify: `admin.html` (hoặc chuyển hướng thành trang chọn danh mục quản lý)

- [ ] **Step 1: Tạo trang quản lý Sản phẩm (`admin-products.html` và `js/admin-products.js`)**
- [ ] **Step 2: Tạo trang quản lý Ý nghĩa hoa (`admin-meanings.html` và `js/admin-meanings.js`)**
- [ ] **Step 3: Tạo trang quản lý Banner (`admin-banners.html` và `js/admin-banners.js`)**
- [ ] **Step 4: Cập nhật `admin.html` thành trang tổng quan điều hướng (Dashboard Index) tới các trang quản lý riêng lẻ**
