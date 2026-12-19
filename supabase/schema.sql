-- ============================================================
-- SCHEMA: Bảng ý nghĩa hoa (cẩm nang) + RLS policies
-- Chạy 1 lần tại Supabase Dashboard > SQL Editor > Run.
-- Nếu đã chạy trước và bị lỗi, hãy chạy lại (drop table sẽ xóa sạch).
-- ============================================================

-- 1. Xóa bảng meanings cũ (n tồn tại) kèm ràng buộc
drop table if exists public.meanings cascade;

-- 2. Tạo bảng meanings mới
create table if not exists public.meanings (
  id          uuid primary key default gen_random_uuid(),
  type        text not null,
  name        text not null,
  image_url   text,
  meaning     text not null,
  created_at  timestamptz not null default now()
);

-- 3. Bật Row Level Security
alter table public.meanings enable row level security;

-- 4. Policy: Khách (anon + authenticated) đều được SELECT (đọc)
--    Lệnh này là gốc rễ giải quyết 403 cho phép truy cập API meanings
create policy "Meanings select all" on public.meanings for select using (true);

-- 5. Policy: Chỉ authenticated (đã login Supabase) mới được INSERT/SAVE
create policy "Meanings insert authenticated" on public.meanings for insert with check (auth.role() = 'authenticated');

-- 6. Policy: Chỉ authenticated được UPDATE (sửa)
create policy "Meanings update authenticated" on public.meanings for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- 7. Policy: Chỉ authenticated được DELETE (xoá)
create policy "Meanings delete authenticated" on public.meanings for delete using (auth.role() = 'authenticated');

-- 8. Seed 12 ý nghĩa hoa từ dữ liệu cẩm nang (chỉ chèn nếu bảng trống)
insert into public.meanings (type, name, image_url, meaning)
select * from (values
  ('hoa-tuoi', 'Hoa Hồng Đỏ', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80', 'Biểu tượng của tình yêu nồng cháy, sự lãng mạn và niềm đam mê mãnh liệt.'),
  ('hoa-tuoi', 'Hoa Hồng Trắng', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=400&q=80', 'Đại diện cho sự thuần khiết, thanh cao, một tình yêu chân thành và không vụ lợi.'),
  ('hoa-tuoi', 'Hoa Hướng Dương', 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=400&q=80', 'Luôn hướng về mặt trời, biểu trưng cho lòng trung thành, sự kiên định và niềm hy vọng.'),
  ('hoa-tuoi', 'Hoa Cẩm Chướng', 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=400&q=80', 'Thể hiện sự ái mộ, lòng biết ơn và tình mẫu tử thiêng liêng.'),
  ('hoa-tuoi', 'Hoa Tulip', 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=400&q=80', 'Mỗi màu sắc mang ý nghĩa riêng, nhưng nhìn chung là lời khẳng định về một tình yêu hoàn hảo.'),
  ('hoa-tuoi', 'Hoa Cúc Tường Vi', 'https://images.unsplash.com/photo-1508615039623-a25605d2b022?auto=format&fit=crop&w=400&q=80', 'Sự giản dị, lòng trung thủy và sự gắn kết bền chặt trong tình bạn.'),
  ('hoa-tuoi', 'Hoa Lan', 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80', 'Vẻ đẹp quý phái, sự sang trọng và lời chúc thịnh vượng, thành công.'),
  ('hoa-tuoi', 'Hoa Oải Hương (Lavender)', 'https://images.unsplash.com/photo-1528183429752-a97d0bf99b5a?auto=format&fit=crop&w=400&q=80', 'Sự nhẹ nhàng, tinh tế và lời chúc bình an, thư thái trong tâm hồn.'),
  ('hoa-sap', 'Hoa Sáp Hồng', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=400&q=80', 'Vẻ đẹp du dương, không phai nhòa theo thời gian, biểu tượng tình yêu lâu dài.'),
  ('hoa-sap', 'Hoa Sáp Trắng', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80', 'Sự trong sạch, bình yên và chúc thuần khiết.'),
  ('hoa-lua', 'Hoa Lụa Cầu Vòng', 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=400&q=80', 'Tinh tế, khôn ngoan và những lời chúc đẹp cho người yêu.'),
  ('hoa-lua', 'Hoa Lụa Lan', 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80', 'Sự cao quý, sang trọng và thành công trong công việc.')
) as seed(type, name, image_url, meaning)
where not exists (select 1 from public.meanings);