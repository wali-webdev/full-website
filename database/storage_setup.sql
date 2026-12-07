-- ============================================================
-- GLOW & BLOOM — STORAGE BUCKETS
-- Run this THIRD
-- ============================================================

-- ------------------------------------------------------------
-- Bucket 1: product-images (PUBLIC)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Public can view product images
drop policy if exists "product_images_public_select" on storage.objects;
create policy "product_images_public_select" on storage.objects
  for select using (bucket_id = 'product-images');

-- Only admin can upload/update/delete product images
drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ------------------------------------------------------------
-- Bucket 2: payment-proofs (PRIVATE)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- No public read. Only backend (service role) writes.
-- Only admin can read via signed URL
drop policy if exists "payment_proofs_admin_select" on storage.objects;
create policy "payment_proofs_admin_select" on storage.objects
  for select using (bucket_id = 'payment-proofs' and public.is_admin());

drop policy if exists "payment_proofs_admin_insert" on storage.objects;
create policy "payment_proofs_admin_insert" on storage.objects
  for insert with check (bucket_id = 'payment-proofs' and public.is_admin());

-- ------------------------------------------------------------
-- Bucket 3: store-assets (PUBLIC) — logo, hero banners
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('store-assets', 'store-assets', true)
on conflict (id) do nothing;

drop policy if exists "store_assets_public_select" on storage.objects;
create policy "store_assets_public_select" on storage.objects
  for select using (bucket_id = 'store-assets');

drop policy if exists "store_assets_admin_insert" on storage.objects;
create policy "store_assets_admin_insert" on storage.objects
  for insert with check (bucket_id = 'store-assets' and public.is_admin());

drop policy if exists "store_assets_admin_update" on storage.objects;
create policy "store_assets_admin_update" on storage.objects
  for update using (bucket_id = 'store-assets' and public.is_admin());

drop policy if exists "store_assets_admin_delete" on storage.objects;
create policy "store_assets_admin_delete" on storage.objects
  for delete using (bucket_id = 'store-assets' and public.is_admin());

-- ============================================================
-- DONE — storage_setup.sql complete
-- ============================================================