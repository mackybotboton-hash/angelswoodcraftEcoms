-- Phase 5.2: Brand logo settings & Cream hero theme
-- Safe & idempotent: re-runnable without breaking existing tables/data.

-- 1. site_settings: add logo_shape and show_brand_text
alter table public.site_settings
  add column if not exists logo_shape text not null default 'circle';

alter table public.site_settings
  drop constraint if exists site_settings_logo_shape_check;

alter table public.site_settings
  add constraint site_settings_logo_shape_check
  check (logo_shape in ('circle', 'original'));

alter table public.site_settings
  add column if not exists show_brand_text boolean not null default true;

-- 2. products: extend theme check constraint to include 'cream'
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.products'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%walnut%'
  loop
    execute format('alter table public.products drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.products
  drop constraint if exists products_theme_check;

alter table public.products
  add constraint products_theme_check
  check (theme in ('walnut', 'linen', 'charcoal', 'cream'));
