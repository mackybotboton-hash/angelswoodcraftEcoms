-- Paste this entire file into Supabase Dashboard -> SQL Editor -> New query,
-- replace 43421941-6763-44b2-a482-95a91817e26d (4 occurrences) with your owner user's Auth UUID, and run it.

create table if not exists public.products (
  id text primary key,
  name text not null,
  slide int not null,
  shopee text check (
    shopee is null
    or shopee = ''
    or (left(shopee, 8) = 'https://' and char_length(shopee) > 8 and char_length(shopee) < 2048)
  ),
  tiktok text check (
    tiktok is null
    or tiktok = ''
    or (left(tiktok, 8) = 'https://' and char_length(tiktok) > 8 and char_length(tiktok) < 2048)
  ),
  lazada text check (
    lazada is null
    or lazada = ''
    or (left(lazada, 8) = 'https://' and char_length(lazada) > 8 and char_length(lazada) < 2048)
  ),
  updated_at timestamptz not null default now()
);

insert into public.products (id, name, slide)
values
  ('heirloom-tray', 'Heirloom Tray', 1),
  ('grand-board', 'Grand Board', 2),
  ('round-plate', 'Round Plate', 3)
on conflict (id) do nothing;

alter table public.products enable row level security;

drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "products_insert_owner" on public.products;
create policy "products_insert_owner"
  on public.products
  for insert
  to authenticated
  with check (auth.uid() = '43421941-6763-44b2-a482-95a91817e26d');

drop policy if exists "products_update_owner" on public.products;
create policy "products_update_owner"
  on public.products
  for update
  to authenticated
  using (auth.uid() = '43421941-6763-44b2-a482-95a91817e26d')
  with check (auth.uid() = '43421941-6763-44b2-a482-95a91817e26d');

drop policy if exists "products_delete_owner" on public.products;
create policy "products_delete_owner"
  on public.products
  for delete
  to authenticated
  using (auth.uid() = '43421941-6763-44b2-a482-95a91817e26d');

create table if not exists public.clicks (
  product_id text not null references public.products(id) on delete cascade,
  marketplace text not null check (marketplace in ('shopee', 'tiktok', 'lazada')),
  count bigint not null default 0,
  primary key (product_id, marketplace)
);

alter table public.clicks enable row level security;

drop policy if exists "clicks_select_owner" on public.clicks;
create policy "clicks_select_owner"
  on public.clicks
  for select
  to authenticated
  using (auth.uid() = '43421941-6763-44b2-a482-95a91817e26d');

create or replace function public.increment_click(p_product text, p_marketplace text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_marketplace not in ('shopee', 'tiktok', 'lazada') then
    return;
  end if;

  if not exists (select 1 from public.products where id = p_product) then
    return;
  end if;

  insert into public.clicks (product_id, marketplace, count)
  values (p_product, p_marketplace, 1)
  on conflict (product_id, marketplace)
  do update set count = public.clicks.count + 1;
end;
$$;

revoke all on function public.increment_click(text, text) from public;
grant execute on function public.increment_click(text, text) to anon, authenticated;
