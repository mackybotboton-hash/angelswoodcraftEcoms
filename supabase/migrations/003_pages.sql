-- Phase 5.1 migration: extend pages for custom pages and add journal posts table.
-- Idempotent and safe to re-run. Reuses public.is_owner() from 002_content.sql.

-- 1. Extend public.pages
alter table public.pages drop constraint if exists pages_slug_check;

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.pages'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%story%'
  loop
    execute format('alter table public.pages drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.pages add column if not exists published boolean not null default true;
alter table public.pages add column if not exists cover_url text not null default '';
alter table public.pages add column if not exists sort_order int not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pages_slug_format_check' and conrelid = 'public.pages'::regclass
  ) then
    alter table public.pages add constraint pages_slug_format_check check (
      slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120
    );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'pages_cover_url_check' and conrelid = 'public.pages'::regclass
  ) then
    alter table public.pages add constraint pages_cover_url_check check (
      cover_url is null
      or cover_url = ''
      or (left(cover_url, 8) = 'https://' and char_length(cover_url) < 2048)
      or (left(cover_url, 1) = '/' and left(cover_url, 2) <> '//' and char_length(cover_url) < 512)
    );
  end if;
end $$;

update public.pages set sort_order = 1 where slug = 'story' and sort_order = 0;
update public.pages set sort_order = 2 where slug = 'contact' and sort_order = 0;
update public.pages set sort_order = 3 where slug = 'journal' and sort_order = 0;

alter table public.pages enable row level security;

drop policy if exists "pages_select_public" on public.pages;
create policy "pages_select_public"
  on public.pages
  for select
  to anon, authenticated
  using (published = true or public.is_owner());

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
  using (public.is_owner() and slug not in ('story', 'contact', 'journal'));

-- 2. Journal posts table
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120
  ),
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  cover_url text not null default '' check (
    cover_url is null
    or cover_url = ''
    or (left(cover_url, 8) = 'https://' and char_length(cover_url) < 2048)
    or (left(cover_url, 1) = '/' and left(cover_url, 2) <> '//' and char_length(cover_url) < 512)
  ),
  published boolean not null default false,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts enable row level security;

drop policy if exists "posts_select_public" on public.posts;
create policy "posts_select_public"
  on public.posts
  for select
  to anon, authenticated
  using (published = true or public.is_owner());

drop policy if exists "posts_insert_owner" on public.posts;
create policy "posts_insert_owner"
  on public.posts
  for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "posts_update_owner" on public.posts;
create policy "posts_update_owner"
  on public.posts
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "posts_delete_owner" on public.posts;
create policy "posts_delete_owner"
  on public.posts
  for delete
  to authenticated
  using (public.is_owner());
