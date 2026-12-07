-- ============================================================
-- GLOW & BLOOM — DEMO SEED DATA
-- Run this LAST (optional — delete later from admin panel)
-- All items below are clearly DEMO and safe to delete.
-- ============================================================

-- Demo categories
insert into public.categories (name, slug, image_url, sort_order) values
  ('Face Care',   'face-care',   null, 1),
  ('Body Care',   'body-care',   null, 2),
  ('Serums',      'serums',      null, 3),
  ('Sun Protection', 'sun-protection', null, 4)
on conflict (slug) do nothing;

-- Demo products (all marked DEMO in name)
insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Vitamin C Face Cream',
       'demo-vitamin-c-face-cream',
       'Brightening face cream with 10% Vitamin C. (Demo product — safe to delete)',
       2500.00, 'PKR', 50,
       (select id from public.categories where slug='face-care'),
       true, true
where not exists (select 1 from public.products where slug='demo-vitamin-c-face-cream');

insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Hydrating Body Lotion',
       'demo-hydrating-body-lotion',
       'Rich body lotion with shea butter. (Demo product — safe to delete)',
       1800.00, 'PKR', 30,
       (select id from public.categories where slug='body-care'),
       true, false
where not exists (select 1 from public.products where slug='demo-hydrating-body-lotion');

insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Hyaluronic Acid Serum',
       'demo-hyaluronic-acid-serum',
       'Deep hydration serum. (Demo product — safe to delete)',
       12.00, 'USD', 25,
       (select id from public.categories where slug='serums'),
       true, true
where not exists (select 1 from public.products where slug='demo-hyaluronic-acid-serum');

insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Niacinamide Serum',
       'demo-niacinamide-serum',
       'Pore-minimizing serum. (Demo product — safe to delete)',
       3500.00, 'PKR', 40,
       (select id from public.categories where slug='serums'),
       true, false
where not exists (select 1 from public.products where slug='demo-niacinamide-serum');

insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Sunscreen SPF 50',
       'demo-sunscreen-spf-50',
       'Lightweight sunscreen. (Demo product — safe to delete)',
       2200.00, 'PKR', 60,
       (select id from public.categories where slug='sun-protection'),
       true, true
where not exists (select 1 from public.products where slug='demo-sunscreen-spf-50');

insert into public.products
  (name, slug, description, price, currency, stock, category_id, is_published, is_featured)
select 'DEMO — Night Repair Cream',
       'demo-night-repair-cream',
       'Overnight repair cream. (Demo product — safe to delete)',
       95.00, 'SAR', 20,
       (select id from public.categories where slug='face-care'),
       true, false
where not exists (select 1 from public.products where slug='demo-night-repair-cream');

-- ============================================================
-- DONE — seed.sql complete
-- ============================================================