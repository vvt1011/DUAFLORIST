-- ============================================================
-- SCHEMA: Bảng Banner (Dải băng chuyển động)
-- ============================================================

-- 1. Tạo bảng banners
create table if not exists public.banners (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  title       text,
  order_index integer default 0,
  is_active   boolean default true,
  created_at  timestamptz not null default now()
);

-- 2. Bật RLS
alter table public.banners enable row level security;

-- 3. Policy
create policy "Banners select all" on public.banners for select using (true);
create policy "Banners insert authenticated" on public.banners for insert with check (auth.role() = 'authenticated');
create policy "Banners update authenticated" on public.banners for update using (auth.role() = 'authenticated');
create policy "Banners delete authenticated" on public.banners for delete using (auth.role() = 'authenticated');

-- 4. Seed dữ liệu mẫu
insert into public.banners (image_url, title, order_index)
values 
  ('https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1200&q=80', 'Chào mừng đến với DuaFlorist', 1),
  ('https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=1200&q=80', 'Hoa tươi mỗi ngày', 2),
  ('https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=1200&q=80', 'Quà tặng ý nghĩa', 3);
