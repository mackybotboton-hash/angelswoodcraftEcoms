-- Phase 5 migration: categories, extended products, site_settings, nav_items, pages, and site-images storage.
-- Idempotent and safe to re-run without overwriting existing products or clicks.
-- Replace the placeholder UUID once below inside public.is_owner() before running in the SQL Editor.

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() = '43421941-6763-44b2-a482-95a91817e26d'::uuid;
$$;

-- 1. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  sort_order int not null default 0
);

insert into public.categories (name, slug, sort_order)
values
  ('Kitchen & Dining', 'kitchen-dining', 1),
  ('Wall Decor', 'wall-decor', 2),
  ('Home Decor', 'home-decor', 3),
  ('Souvenirs & Keepsakes', 'souvenirs-keepsakes', 4)
on conflict (slug) do nothing;

alter table public.categories enable row level security;

drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_insert_owner" on public.categories;
create policy "categories_insert_owner"
  on public.categories
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "categories_update_owner" on public.categories;
create policy "categories_update_owner"
  on public.categories
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "categories_delete_owner" on public.categories;
create policy "categories_delete_owner"
  on public.categories
  for delete
  to authenticated
  using (public.is_owner());

-- 2. Extend existing products table without losing data
alter table public.products alter column slide set default 0;
alter table public.products alter column slide drop not null;

alter table public.products add column if not exists slug text;
alter table public.products add column if not exists description text;
alter table public.products add column if not exists category_id uuid references public.categories(id) on delete set null;
alter table public.products add column if not exists cutout_url text;
alter table public.products add column if not exists gallery text[] not null default '{}';
alter table public.products add column if not exists alt_text text;
alter table public.products add column if not exists featured boolean not null default false;
alter table public.products add column if not exists hero_order int not null default 0;
alter table public.products add column if not exists theme text not null default 'walnut';
alter table public.products add column if not exists hero_pill text;
alter table public.products add column if not exists hero_headline text;
alter table public.products add column if not exists hero_body text;
alter table public.products add column if not exists published boolean not null default true;
alter table public.products add column if not exists sort_order int not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_slug_key' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products add constraint products_slug_key unique (slug);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_theme_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products add constraint products_theme_check check (theme in ('walnut', 'linen', 'charcoal'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_cutout_url_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products add constraint products_cutout_url_check check (
      cutout_url is null
      or cutout_url = ''
      or (left(cutout_url, 8) = 'https://' and char_length(cutout_url) < 2048)
      or (left(cutout_url, 1) = '/' and left(cutout_url, 2) <> '//' and char_length(cutout_url) < 512)
    );
  end if;
end $$;

-- Backfill the 3 existing products idempotently (preserve any owner edits on re-run)
update public.products
set
  featured = case when slug is null then true else featured end,
  hero_order = case when slug is null then coalesce(slide, 1) else hero_order end,
  sort_order = case when slug is null then coalesce(slide, 1) else sort_order end,
  theme = case when slug is null then 'walnut' else theme end,
  slug = coalesce(slug, id),
  cutout_url = coalesce(cutout_url, '/assets/products/slide' || coalesce(slide, 1)::text || '.png'),
  hero_pill = coalesce(hero_pill, 'HAND-CARVED'),
  hero_headline = coalesce(hero_headline, 'Feast / Tray'),
  hero_body = coalesce(hero_body, E'Carved from one piece of Philippine ironwood (magkuno).\nMade for the table that gathers everyone.'),
  alt_text = coalesce(alt_text, 'Hand-carved Philippine ironwood (magkuno) heirloom lechon-style serving tray showcasing rich dark heartwood and sweeping natural grain'),
  description = coalesce(description, 'Hand-carved from a single piece of Philippine ironwood (magkuno) by our family workshop in Bretania, San Agustin, Surigao del Sur. Edit this description in Owner Center.')
where id = 'heirloom-tray';

update public.products
set
  featured = case when slug is null then true else featured end,
  hero_order = case when slug is null then coalesce(slide, 2) else hero_order end,
  sort_order = case when slug is null then coalesce(slide, 2) else sort_order end,
  theme = case when slug is null then 'linen' else theme end,
  slug = coalesce(slug, id),
  cutout_url = coalesce(cutout_url, '/assets/products/slide' || coalesce(slide, 2)::text || '.png'),
  hero_pill = coalesce(hero_pill, 'WITH HANDLE'),
  hero_headline = coalesce(hero_headline, 'Grand / Board'),
  hero_body = coalesce(hero_body, E'A long, deep-polished board for platters and sharing.\nDense, strong and made to last.'),
  alt_text = coalesce(alt_text, 'Long hand-carved Philippine ironwood (magkuno) serving board with sculpted handle and dense, deep-polished grain'),
  description = coalesce(description, 'Long, deep-polished Philippine ironwood serving board with a sculpted handle, built for sharing platters and lasting generations. Edit this description in Owner Center.')
where id = 'grand-board';

update public.products
set
  featured = case when slug is null then true else featured end,
  hero_order = case when slug is null then coalesce(slide, 3) else hero_order end,
  sort_order = case when slug is null then coalesce(slide, 3) else sort_order end,
  theme = case when slug is null then 'charcoal' else theme end,
  slug = coalesce(slug, id),
  cutout_url = coalesce(cutout_url, '/assets/products/slide' || coalesce(slide, 3)::text || '.png'),
  hero_pill = coalesce(hero_pill, 'EVERYDAY'),
  hero_headline = coalesce(hero_headline, 'Round / Plate'),
  hero_body = coalesce(hero_body, E'Smooth, hand-finished ironwood for everyday meals.\nNatural grain, no two alike.'),
  alt_text = coalesce(alt_text, 'Smooth, hand-finished round Philippine ironwood (magkuno) plate revealing interlocking dark mineral-toned wood grain'),
  description = coalesce(description, 'Smooth, hand-finished magkuno ironwood plate shaped for daily meals, showcasing one-of-a-kind natural grain. Edit this description in Owner Center.')
where id = 'round-plate';

drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products
  for select
  to anon, authenticated
  using (published = true or public.is_owner());

drop policy if exists "products_insert_owner" on public.products;
create policy "products_insert_owner"
  on public.products
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "products_update_owner" on public.products;
create policy "products_update_owner"
  on public.products
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "products_delete_owner" on public.products;
create policy "products_delete_owner"
  on public.products
  for delete
  to authenticated
  using (public.is_owner());

drop policy if exists "clicks_select_owner" on public.clicks;
create policy "clicks_select_owner"
  on public.clicks
  for select
  to authenticated
  using (public.is_owner());

-- 3. Site settings (single row)
create table if not exists public.site_settings (
  id int primary key check (id = 1),
  brand_name text not null default 'Angels Woodcraft',
  tagline text not null default '',
  logo_url text not null default '',
  address text not null default '',
  hours text not null default '',
  phone text not null default '',
  email text not null default '',
  facebook_url text not null default '',
  messenger_url text not null default '',
  map_url text not null default '',
  affiliate_note text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, brand_name, address)
values (1, 'Angels Woodcraft', 'Bretania, San Agustin, Surigao del Sur')
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "site_settings_select_public" on public.site_settings;
create policy "site_settings_select_public"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings_insert_owner" on public.site_settings;
create policy "site_settings_insert_owner"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "site_settings_update_owner" on public.site_settings;
create policy "site_settings_update_owner"
  on public.site_settings
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "site_settings_delete_owner" on public.site_settings;
create policy "site_settings_delete_owner"
  on public.site_settings
  for delete
  to authenticated
  using (public.is_owner());

-- 4. Navigation items
create table if not exists public.nav_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  kind text not null check (kind in ('home', 'shop', 'story', 'contact', 'journal', 'custom')),
  url text check (
    url is null
    or url = ''
    or (left(url, 8) = 'https://' and char_length(url) > 8 and char_length(url) < 2048)
    or (left(url, 1) = '/' and left(url, 2) <> '//' and char_length(url) < 512)
  ),
  position int not null default 0,
  visible boolean not null default true
);

insert into public.nav_items (label, kind, url, position, visible)
select v.label, v.kind, v.url, v.position, v.visible
from (
  values
    ('Home', 'home', null, 1, true),
    ('Shop', 'shop', null, 2, true),
    ('Our Story', 'story', null, 3, true),
    ('Visit Us', 'contact', null, 4, true),
    ('Journal', 'journal', null, 5, false)
) as v(label, kind, url, position, visible)
where not exists (
  select 1 from public.nav_items existing where existing.kind = v.kind
);

alter table public.nav_items enable row level security;

drop policy if exists "nav_items_select_public" on public.nav_items;
create policy "nav_items_select_public"
  on public.nav_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "nav_items_insert_owner" on public.nav_items;
create policy "nav_items_insert_owner"
  on public.nav_items
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "nav_items_update_owner" on public.nav_items;
create policy "nav_items_update_owner"
  on public.nav_items
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "nav_items_delete_owner" on public.nav_items;
create policy "nav_items_delete_owner"
  on public.nav_items
  for delete
  to authenticated
  using (public.is_owner() and kind = 'custom');

-- 5. Pages (plain text only)
create table if not exists public.pages (
  slug text primary key check (slug in ('story', 'contact', 'journal')),
  title text not null default '',
  body text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.pages (slug, title, body)
values
  (
    'story',
    'Our Story',
    E'[Editable placeholder] Angels Woodcraft is a small family workshop and souvenir store in Bretania, San Agustin, Surigao del Sur.\n\nEach serving tray, board, and plate is hand-carved from genuine Philippine ironwood (magkuno), prized for its density, deep grain, and heirloom durability.'
  ),
  (
    'contact',
    'Visit Us',
    E'[Editable placeholder] Find our souvenir store in Bretania, San Agustin, Surigao del Sur.\n\nMessage us on Facebook or Messenger for custom orders and inquiries.'
  ),
  (
    'journal',
    'Journal',
    E'[Editable placeholder] Notes from our family workshop in Bretania, San Agustin.'
  )
on conflict (slug) do nothing;

alter table public.pages enable row level security;

drop policy if exists "pages_select_public" on public.pages;
create policy "pages_select_public"
  on public.pages
  for select
  to anon, authenticated
  using (true);

drop policy if exists "pages_insert_owner" on public.pages;
create policy "pages_insert_owner"
  on public.pages
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "pages_update_owner" on public.pages;
create policy "pages_update_owner"
  on public.pages
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "pages_delete_owner" on public.pages;
create policy "pages_delete_owner"
  on public.pages
  for delete
  to authenticated
  using (public.is_owner());

-- 6. Storage bucket "site-images" (5 MB, PNG/JPEG/WebP, public read, owner write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-images',
  'site-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "site_images_select_public" on storage.objects;
create policy "site_images_select_public"
  on storage.objects
  for select
  to public
  using (bucket_id = 'site-images');

drop policy if exists "site_images_insert_owner" on storage.objects;
create policy "site_images_insert_owner"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'site-images' and public.is_owner());

drop policy if exists "site_images_update_owner" on storage.objects;
create policy "site_images_update_owner"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'site-images' and public.is_owner())
  with check (bucket_id = 'site-images' and public.is_owner());

drop policy if exists "site_images_delete_owner" on storage.objects;
create policy "site_images_delete_owner"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'site-images' and public.is_owner());
