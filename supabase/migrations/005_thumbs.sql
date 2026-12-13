-- Phase 7: WebP thumbnail columns for fast mobile loading
-- Safe & idempotent: re-runnable without breaking existing tables/data.

alter table public.products
  add column if not exists cutout_thumb_url text;

alter table public.products
  add column if not exists gallery_thumbs text[] default '{}';

alter table public.site_settings
  add column if not exists logo_thumb_url text;
