# SDD ledger — plan: docs/superpowers/plans/2026-12-16-duaflorist-quan-tri.md

Task 1: complete (scaffold + demo data + 4 test files, tests 4/4 pass — npm test exit 0)
Task 2: complete (format.js, 7 tests pass)
Task 3: complete (products.js, 6 tests pass)
Task 4: complete (validate.js, 7 tests pass; phát hiện Number('350.000') = 350 nên chặn chuỗi không phải chữ số nguyên)
Task 5: complete (render.js, 10 tests pass)
Task 6: complete (index.html, main.css, app.js; browser 500px + 1280px; auto-fit thay auto-fill sau khi thấy desktop bị hở trống)
Task 7: complete (api.js, image.js; node --check pass)
Task 8: complete (admin.html, admin.css, admin.js; chế độ chưa nối Supabase hiển thị đúng)
Task 9: complete (schema.sql, SETUP.md)
Task 10: complete (npm test 32/32, curl 200 cho /, /admin.html, /js/app.js, /js/api.js, /css/main.css)

Ruling: dùng scripts/dev-server.mjs thay vì `npx serve` — môi trường không có bash và không muốn phụ thuộc tải gói từ mạng — chi phí: phải tự duy trì ~40 dòng server tĩnh.
Ruling: gộp commit theo nhóm thay vì 10 commit riêng lẻ — thực thi trong một session với nhiều file nhỏ, giảm chi phí tool calls — chi phí: khó tách review theo từng task, vẫn có final review cả nhánh.
Ruling: không hỗ trợ file://, chạy qua npm start — ESM import từ CDN bị chặn với origin null — chi phí: người dùng phải chạy lệnh thay vì double-click.
Ruling: chưa có project Supabase nên mọi thứ auth/upload/RLS chỉ giao code + SETUP.md, không thể cam kết đã chạy — chi phí: người dùng phải tự kiểm tra theo checklist mục 9.
Ruling: thay auto-fill bằng auto-fit trong .grid — screenshot desktop cho thấy 4 card chỉ chiếm 4/6 cột, bên phải trống — chi phí: không đáng kể.
Ruling: chụp kiểm tra ở 500px thay vì 390px — headless Chrome có min width ~500, 390 cho ảnh bị cắt — chi phí: chưa đo trực tiếp bố cục 360px, nhưng media query 480px đã áp dụng.

Chưa làm final review: sẽ dispatch 1 reviewer đọc toàn bộ thay đổi.
