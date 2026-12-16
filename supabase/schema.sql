-- Dán toàn bộ nội dung này vào Supabase Dashboard > SQL Editor > New query > Run.
-- Chạy một lần. Chạy lại cũng được (các policy được tạo lại, dữ liệu seed không nhân đôi).

create extension if not exists pgcrypto;

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category    text not null default 'Hoa sáp',
  price       integer not null check (price >= 0),
  old_price   integer check (old_price is null or old_price >= 0),
  description text,
  image_url   text,
  image_path  text,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now()
);

comment on column public.products.price is 'Giá bán, số nguyên VND';
comment on column public.products.old_price is 'Giá cũ để gạch ngang, có thể trống';
comment on column public.products.image_path is 'Đường dẫn file trong bucket products, dùng khi xoá ảnh';

alter table public.products enable row level security;

drop policy if exists "Khách xem mẫu đang hiện" on public.products;
create policy "Khách xem mẫu đang hiện"
  on public.products for select
  using (is_visible = true);

drop policy if exists "Quản trị thêm mẫu" on public.products;
create policy "Quản trị thêm mẫu"
  on public.products for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Quản trị sửa mẫu" on public.products;
create policy "Quản trị sửa mẫu"
  on public.products for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Quản trị xoá mẫu" on public.products;
create policy "Quản trị xoá mẫu"
  on public.products for delete
  using (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public, file_size_limit)
values ('products', 'products', true, 5242880)
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit;

drop policy if exists "Ảnh mẫu xem công khai" on storage.objects;
create policy "Ảnh mẫu xem công khai"
  on storage.objects for select
  using (bucket_id = 'products');

drop policy if exists "Quản trị upload ảnh" on storage.objects;
create policy "Quản trị upload ảnh"
  on storage.objects for insert
  with check (bucket_id = 'products' and auth.role() = 'authenticated');

drop policy if exists "Quản trị thay ảnh" on storage.objects;
create policy "Quản trị thay ảnh"
  on storage.objects for update
  using (bucket_id = 'products' and auth.role() = 'authenticated')
  with check (bucket_id = 'products' and auth.role() = 'authenticated');

drop policy if exists "Quản trị xoá ảnh" on storage.objects;
create policy "Quản trị xoá ảnh"
  on storage.objects for delete
  using (bucket_id = 'products' and auth.role() = 'authenticated');

-- 4 mẫu hoa từ trang cũ. Chưa có ảnh — chủ tiệm upload qua trang quản trị.
insert into public.products (name, category, price, old_price, image_url, is_visible)
select * from (values
  ('Hoa hồng trắng sáp kèm quà tặng', 'Hoa sáp', 350000, 400000, null::text, true),
  ('Hoa hồng lụa kèm quà tặng',       'Hoa lụa', 350000, 400000, null::text, true),
  ('Hoa hồng lụa trắng kèm quà tặng', 'Hoa lụa', 350000, 400000, null::text, true),
  ('Hoa hồng sáp tím mộng mơ kèm quà tặng', 'Hoa sáp', 350000, 400000, null::text, true)
) as seed(name, category, price, old_price, image_url, is_visible)
where not exists (select 1 from public.products);
