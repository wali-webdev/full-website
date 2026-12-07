-- ============================================================
-- GLOW & BLOOM — COMPLETE DATABASE SCHEMA
-- Run this FIRST in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. PROFILES (admin users)
-- ============================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'admin' check (role in ('admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- 2. CATEGORIES
-- ============================================================
create table if not exists public.categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  slug        text not null unique,
  image_url   text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);

-- ============================================================
-- 3. PRODUCTS
-- ============================================================
create table if not exists public.products (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  slug          text not null unique,
  description   text,
  features      text,
  usage_instructions text,
  price         numeric(12,2) not null check (price >= 0),
  currency      text not null default 'PKR' check (currency in ('PKR','USD','SAR')),
  stock         int not null default 0 check (stock >= 0),
  category_id   uuid references public.categories(id) on delete set null,
  is_published  boolean not null default true,
  is_featured   boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_published on public.products(is_published);
create index if not exists idx_products_featured on public.products(is_featured);
create index if not exists idx_products_slug on public.products(slug);

-- ============================================================
-- 4. PRODUCT_IMAGES
-- ============================================================
create table if not exists public.product_images (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references public.products(id) on delete cascade,
  image_url   text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id);

-- ============================================================
-- 5. ORDERS
-- ============================================================
create table if not exists public.orders (
  id               uuid primary key default uuid_generate_v4(),
  order_number     text not null unique,
  customer_name    text not null,
  phone            text not null,
  city             text not null,
  area             text not null,
  address          text not null,
  instructions     text,
  subtotal_pkr     numeric(12,2) not null default 0,
  subtotal_usd     numeric(12,2) not null default 0,
  subtotal_sar     numeric(12,2) not null default 0,
  delivery_pkr     numeric(12,2) not null default 0,
  delivery_usd     numeric(12,2) not null default 0,
  delivery_sar     numeric(12,2) not null default 0,
  total_pkr        numeric(12,2) not null default 0,
  total_usd        numeric(12,2) not null default 0,
  total_sar        numeric(12,2) not null default 0,
  payment_method   text not null check (payment_method in ('cod','bank_transfer')),
  payment_status   text not null default 'unpaid'
                     check (payment_status in ('unpaid','pending_verification','paid','rejected','refunded')),
  order_status     text not null default 'pending'
                     check (order_status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  tracking_token   text not null unique,
  purchase_tracked boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_phone on public.orders(phone);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- ============================================================
-- 6. ORDER_ITEMS
-- ============================================================
create table if not exists public.order_items (
  id            uuid primary key default uuid_generate_v4(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  product_id    uuid references public.products(id) on delete set null,
  product_name  text not null,
  price         numeric(12,2) not null,
  currency      text not null default 'PKR',
  quantity      int not null check (quantity > 0),
  created_at    timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- ============================================================
-- 7. PAYMENT_PROOFS
-- ============================================================
create table if not exists public.payment_proofs (
  id              uuid primary key default uuid_generate_v4(),
  order_id        uuid not null references public.orders(id) on delete cascade,
  receipt_url     text not null,
  transaction_id  text,
  uploaded_at     timestamptz not null default now(),
  verified_at     timestamptz,
  verified_by     uuid references public.profiles(id)
);

create index if not exists idx_payment_proofs_order on public.payment_proofs(order_id);

-- ============================================================
-- 8. STORE_SETTINGS (singleton row)
-- ============================================================
create table if not exists public.store_settings (
  id                     int primary key default 1 check (id = 1),
  store_name             text not null default 'Glow & Bloom',
  logo_url               text,
  whatsapp               text not null default '923714333635',
  contact_email          text,
  contact_phone          text,
  social_links           jsonb not null default '{}'::jsonb,
  delivery_pkr           numeric(12,2) not null default 250,
  delivery_usd           numeric(12,2) not null default 5,
  delivery_sar           numeric(12,2) not null default 20,
  bank_details           jsonb not null default '{}'::jsonb,
  homepage_content       jsonb not null default '{}'::jsonb,
  meta_pixel_id          text,
  meta_pixel_enabled     boolean not null default false,
  tiktok_pixel_id        text,
  tiktok_pixel_enabled   boolean not null default false,
  updated_at             timestamptz not null default now()
);

-- Insert default row
insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

-- ============================================================
-- 9. NEWSLETTER SUBSCRIBERS
-- ============================================================
create table if not exists public.newsletter_subscribers (
  id          uuid primary key default uuid_generate_v4(),
  email       text not null unique check (email = lower(email)),
  created_at  timestamptz not null default now()
);

-- ============================================================
-- 10. AUTO-UPDATE updated_at TRIGGER
-- ============================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated on public.categories;
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_settings_updated on public.store_settings;
create trigger trg_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ============================================================
-- 11. ATOMIC ORDER CREATION
-- The API calls this function so stock, order, and order items
-- commit together or are all rolled back.
-- ============================================================
create or replace function public.create_order_with_items(
  p_customer jsonb,
  p_items jsonb,
  p_payment_method text,
  p_order_number text,
  p_tracking_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_req record;
  v_product public.products%rowtype;
  v_settings public.store_settings%rowtype;
  v_order public.orders%rowtype;
  v_order_items jsonb := '[]'::jsonb;
  v_subtotal_pkr numeric(12,2) := 0;
  v_subtotal_usd numeric(12,2) := 0;
  v_subtotal_sar numeric(12,2) := 0;
  v_delivery_pkr numeric(12,2) := 0;
  v_delivery_usd numeric(12,2) := 0;
  v_delivery_sar numeric(12,2) := 0;
  v_payment_status text;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Cart must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty' using errcode = '22023';
  end if;
  if p_payment_method not in ('cod', 'bank_transfer') then
    raise exception 'Invalid payment method' using errcode = '22023';
  end if;

  for v_req in
    select requested.product_id, sum(requested.quantity)::bigint as quantity
    from jsonb_to_recordset(p_items) as requested(product_id uuid, quantity integer)
    group by requested.product_id
    order by requested.product_id
  loop
    select * into v_product
    from public.products
    where id = v_req.product_id
    for update;

    if not found or not v_product.is_published then
      raise exception 'Product unavailable: %', v_req.product_id using errcode = 'P0001';
    end if;
    if v_req.quantity <= 0 or v_req.quantity > 2147483647 then
      raise exception 'Invalid quantity' using errcode = '22023';
    end if;
    if v_product.stock < v_req.quantity then
      raise exception 'Insufficient stock for %', v_product.name using errcode = 'P0001';
    end if;

    update public.products
    set stock = stock - v_req.quantity
    where id = v_product.id;

    if v_product.currency = 'PKR' then
      v_subtotal_pkr := v_subtotal_pkr + v_product.price * v_req.quantity;
    elsif v_product.currency = 'USD' then
      v_subtotal_usd := v_subtotal_usd + v_product.price * v_req.quantity;
    elsif v_product.currency = 'SAR' then
      v_subtotal_sar := v_subtotal_sar + v_product.price * v_req.quantity;
    end if;

    v_order_items := v_order_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name,
      'price', v_product.price,
      'currency', v_product.currency,
      'quantity', v_req.quantity
    ));
  end loop;

  select * into v_settings
  from public.store_settings
  where id = 1;
  if not found then
    raise exception 'Store settings are missing' using errcode = 'P0002';
  end if;

  if v_subtotal_pkr > 0 then v_delivery_pkr := v_settings.delivery_pkr; end if;
  if v_subtotal_usd > 0 then v_delivery_usd := v_settings.delivery_usd; end if;
  if v_subtotal_sar > 0 then v_delivery_sar := v_settings.delivery_sar; end if;
  v_payment_status := case
    when p_payment_method = 'bank_transfer' then 'pending_verification'
    else 'unpaid'
  end;

  insert into public.orders (
    order_number, customer_name, phone, city, area, address, instructions,
    subtotal_pkr, subtotal_usd, subtotal_sar,
    delivery_pkr, delivery_usd, delivery_sar,
    total_pkr, total_usd, total_sar,
    payment_method, payment_status, order_status, tracking_token
  ) values (
    p_order_number,
    p_customer->>'name',
    p_customer->>'phone',
    p_customer->>'city',
    p_customer->>'area',
    p_customer->>'address',
    p_customer->>'instructions',
    v_subtotal_pkr, v_subtotal_usd, v_subtotal_sar,
    v_delivery_pkr, v_delivery_usd, v_delivery_sar,
    v_subtotal_pkr + v_delivery_pkr,
    v_subtotal_usd + v_delivery_usd,
    v_subtotal_sar + v_delivery_sar,
    p_payment_method, v_payment_status, 'pending', p_tracking_token
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, product_name, price, currency, quantity
  )
  select
    v_order.id, item.product_id, item.product_name,
    item.price, item.currency, item.quantity
  from jsonb_to_recordset(v_order_items) as item(
    product_id uuid, product_name text, price numeric, currency text, quantity integer
  );

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'tracking_token', v_order.tracking_token,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status,
    'total_pkr', v_order.total_pkr,
    'total_usd', v_order.total_usd,
    'total_sar', v_order.total_sar
  );
end;
$$;

revoke all on function public.create_order_with_items(jsonb, jsonb, text, text, text) from public;
revoke all on function public.create_order_with_items(jsonb, jsonb, text, text, text) from anon, authenticated;
grant execute on function public.create_order_with_items(jsonb, jsonb, text, text, text) to service_role;

-- ============================================================
-- DONE — schema.sql complete
-- ============================================================