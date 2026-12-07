-- ============================================================
-- GLOW & BLOOM — ROW LEVEL SECURITY POLICIES
-- Run this SECOND
-- ============================================================

-- Enable RLS on all tables
alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payment_proofs enable row level security;
alter table public.store_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- ------------------------------------------------------------
-- Helper: check if current user is admin
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- ------------------------------------------------------------
-- PROFILES — admin can read own profile only
-- ------------------------------------------------------------
drop policy if exists "profiles_select_self" on public.profiles;
create policy "profiles_select_self" on public.profiles
  for select using (auth.uid() = id);

-- ------------------------------------------------------------
-- CATEGORIES — public read, admin write
-- ------------------------------------------------------------
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories
  for select using (true);

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- PRODUCTS — public read published, admin full access
-- ------------------------------------------------------------
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select using (is_published = true or public.is_admin());

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- PRODUCT_IMAGES — public read, admin write
-- ------------------------------------------------------------
drop policy if exists "product_images_public_read" on public.product_images;
create policy "product_images_public_read" on public.product_images
  for select using (true);

drop policy if exists "product_images_admin_write" on public.product_images;
create policy "product_images_admin_write" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- ORDERS — only admin can read directly (customer uses backend API)
-- ------------------------------------------------------------
drop policy if exists "orders_admin_read" on public.orders;
create policy "orders_admin_read" on public.orders
  for select using (public.is_admin());

drop policy if exists "orders_admin_write" on public.orders;
create policy "orders_admin_write" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- ORDER_ITEMS — only admin can read directly
-- ------------------------------------------------------------
drop policy if exists "order_items_admin_read" on public.order_items;
create policy "order_items_admin_read" on public.order_items
  for select using (public.is_admin());

-- ------------------------------------------------------------
-- PAYMENT_PROOFS — admin read only
-- ------------------------------------------------------------
drop policy if exists "payment_proofs_admin_read" on public.payment_proofs;
create policy "payment_proofs_admin_read" on public.payment_proofs
  for select using (public.is_admin());

drop policy if exists "payment_proofs_admin_write" on public.payment_proofs;
create policy "payment_proofs_admin_write" on public.payment_proofs
  for update using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- STORE_SETTINGS — public read, admin write
-- ------------------------------------------------------------
drop policy if exists "settings_public_read" on public.store_settings;
create policy "settings_public_read" on public.store_settings
  for select using (true);

drop policy if exists "settings_admin_write" on public.store_settings;
create policy "settings_admin_write" on public.store_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- DONE — rls_policies.sql complete
-- NOTE: Backend uses SERVICE_ROLE key which bypasses RLS.
-- RLS protects direct anon-key access from the browser.
-- ============================================================