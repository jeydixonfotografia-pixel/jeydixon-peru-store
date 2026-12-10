-- ============================================================================
-- Jeydixon Perú Store - Esquema Supabase (Auth, Perfiles, Favoritos, Carrito e Historial)
-- Proyecto: tjenieoepmaxhojilwzq
-- Ejecuta este script completo en: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabla de Perfiles de Usuario (vinculada a auth.users; las contraseñas las gestiona Supabase Auth cifradas)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text default '',
  city text default 'Lima',
  avatar_url text not null default '',
  jeyclub_member boolean not null default false,
  jeyclub_points integer not null default 0,
  jeyclub_profile_bonus boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.profiles add column if not exists jeyclub_member boolean not null default false;
alter table public.profiles add column if not exists jeyclub_points integer not null default 0;
alter table public.profiles alter column jeyclub_points set default 0;
alter table public.profiles add column if not exists jeyclub_profile_bonus boolean not null default false;
alter table public.profiles add column if not exists is_admin boolean not null default false;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);


-- 2. Tabla de Favoritos Persistentes
create table if not exists public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_favorites_user_id on public.favorites(user_id);

alter table public.favorites enable row level security;

drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
  on public.favorites for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
  on public.favorites for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
  on public.favorites for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- 3. Tabla de Carrito de Compras Persistente
create table if not exists public.cart_items (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null,
  product_id text not null,
  product_name text not null,
  brand text not null default '',
  category text not null default '',
  price numeric(10,2) not null check (price >= 0),
  image text not null default '',
  size text not null,
  color text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  updated_at timestamptz not null default now(),
  unique (user_id, item_key)
);

create index if not exists idx_cart_items_user_id on public.cart_items(user_id);

alter table public.cart_items enable row level security;

drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own"
  on public.cart_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cart_items_insert_own" on public.cart_items;
create policy "cart_items_insert_own"
  on public.cart_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cart_items_update_own" on public.cart_items;
create policy "cart_items_update_own"
  on public.cart_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_delete_own"
  on public.cart_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- 4. Tabla de Pedidos / Historial de Compras (Estado inicial Pendiente hasta aprobación Admin)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  shipping numeric(10,2) not null default 0 check (shipping >= 0),
  total numeric(10,2) not null check (total >= 0),
  coupon_code text,
  status text not null default 'Pendiente',
  shipping_address text not null default 'Lima, Perú',
  customer_name text not null default '',
  customer_email text not null default '',
  customer_phone text not null default '',
  customer_notes text not null default '',
  currency_paid text not null default 'PEN',
  exchange_rate_used numeric(8,4) not null default 3.4900,
  points_earned integer not null default 0,
  points_awarded boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.orders alter column status set default 'Pendiente';
alter table public.orders add column if not exists customer_name text not null default '';
alter table public.orders add column if not exists customer_email text not null default '';
alter table public.orders add column if not exists customer_phone text not null default '';
alter table public.orders add column if not exists customer_notes text not null default '';
alter table public.orders add column if not exists currency_paid text not null default 'PEN';
alter table public.orders add column if not exists exchange_rate_used numeric(8,4) not null default 3.4900;
alter table public.orders add column if not exists points_earned integer not null default 0;
alter table public.orders add column if not exists points_awarded boolean not null default false;
alter table public.orders add column if not exists approved_at timestamptz;

create index if not exists idx_orders_user_created on public.orders(user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
  on public.orders for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own"
  on public.orders for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'Pendiente'
    and points_awarded = false
  );


-- 5. Tabla de Detalle de Productos por Pedido
create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  sku text not null default '',
  product_name text not null,
  brand text not null default '',
  size text not null,
  color text not null default '',
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  image text not null default ''
);

alter table public.order_items add column if not exists sku text not null default '';

create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_user_id on public.order_items(user_id);

alter table public.order_items enable row level security;

drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
  on public.order_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "order_items_insert_own" on public.order_items;
create policy "order_items_insert_own"
  on public.order_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);


-- 6. Configuración Global de la Tienda (Tipo de Cambio USD/PEN y Regla JeyClub)
-- Lectura pública para visitantes; modificación EXCLUSIVA para el Administrador.
create table if not exists public.store_settings (
  key text primary key,
  usd_to_pen_rate numeric(8,4) not null default 3.4900 check (usd_to_pen_rate > 0),
  points_per_usd integer not null default 5 check (points_per_usd > 0),
  currency_mode text not null default 'BOTH',
  updated_by uuid references auth.users(id),
  updated_by_email text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.store_settings add column if not exists currency_mode text not null default 'BOTH';

insert into public.store_settings (key, usd_to_pen_rate, points_per_usd)
values ('default', 3.4900, 5)
on conflict (key) do nothing;

alter table public.store_settings enable row level security;

drop policy if exists "store_settings_select_all" on public.store_settings;
create policy "store_settings_select_all"
  on public.store_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "store_settings_admin_insert" on public.store_settings;
create policy "store_settings_admin_insert"
  on public.store_settings for insert
  to authenticated
  with check (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_admin = true
    )
  );

drop policy if exists "store_settings_admin_update" on public.store_settings;
create policy "store_settings_admin_update"
  on public.store_settings for update
  to authenticated
  using (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_admin = true
    )
  )
  with check (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_admin = true
    )
  );

-- Trigger de seguridad: evita que cualquier cliente se auto-asigne is_admin = true vía API/DevTools
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_email text;
begin
  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if caller_email <> 'jeydixonfotografia@gmail.com' then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    elsif tg_op = 'UPDATE' then
      new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive_columns on public.profiles;
create trigger trg_protect_profile_sensitive_columns
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_sensitive_columns();

-- 7. Políticas Adicionales Exclusivas del Administrador (jeydixonfotografia@gmail.com)
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  to authenticated
  using (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
  );

drop policy if exists "orders_select_admin" on public.orders;
create policy "orders_select_admin"
  on public.orders for select
  to authenticated
  using (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
  );

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin"
  on public.orders for update
  to authenticated
  using (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
  )
  with check (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
  );

drop policy if exists "order_items_select_admin" on public.order_items;
create policy "order_items_select_admin"
  on public.order_items for select
  to authenticated
  using (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com'
  );

-- 8. Catálogo Dinámico del Administrador (Agregar / Editar Productos, Cantidades e Imágenes)
create table if not exists public.store_products (
  id text primary key,
  sku text not null,
  name text not null,
  brand text not null default 'Jeydixon',
  category text not null default 'Zapatos',
  category_slug text not null default 'zapatos',
  sub_category text not null default 'Colección Oficial',
  gender text not null default 'Unisex',
  subtitle text not null default '',
  badge text not null default 'Nuevo',
  badge_color text not null default 'bg-black text-white',
  price numeric(10,2) not null check (price >= 0),
  original_price numeric(10,2),
  cost_price numeric(10,2),
  stock integer not null default 10 check (stock >= 0),
  sizes jsonb not null default '["Única"]'::jsonb,
  colors jsonb not null default '[{"name":"Negro","hex":"#111111"}]'::jsonb,
  image text not null default '',
  hover_image text not null default '',
  images jsonb not null default '[]'::jsonb,
  specs jsonb not null default '{}'::jsonb,
  description text not null default '',
  is_deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.store_products add column if not exists cost_price numeric(10,2);
alter table public.store_products add column if not exists images jsonb not null default '[]'::jsonb;
alter table public.store_products add column if not exists specs jsonb not null default '{}'::jsonb;

alter table public.store_products enable row level security;

drop policy if exists "store_products_select_all" on public.store_products;
create policy "store_products_select_all"
  on public.store_products for select
  to anon, authenticated
  using (true);

drop policy if exists "store_products_admin_insert" on public.store_products;
create policy "store_products_admin_insert"
  on public.store_products for insert
  to authenticated
  with check (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');

drop policy if exists "store_products_admin_update" on public.store_products;
create policy "store_products_admin_update"
  on public.store_products for update
  to authenticated
  using (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com')
  with check (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');

drop policy if exists "store_products_admin_delete" on public.store_products;
create policy "store_products_admin_delete"
  on public.store_products for delete
  to authenticated
  using (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');


-- 9. Tarjetas de Regalo y Cupones Administrados
create table if not exists public.store_promotions (
  code text primary key,
  promo_type text not null check (promo_type in ('coupon', 'giftcard')),
  discount_type text not null check (discount_type in ('percent', 'fixed_pen')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_subtotal_pen numeric(10,2) not null default 0,
  recipient_name text not null default '',
  note text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.store_promotions (code, promo_type, discount_type, discount_value, min_subtotal_pen, note, active)
values
  ('BIENVENIDO15', 'coupon', 'percent', 15, 0, '15% de descuento de bienvenida', true),
  ('JEYDIXON100', 'coupon', 'fixed_pen', 100, 500, 'S/ 100 OFF desde S/ 500', true),
  ('GLOW100', 'coupon', 'fixed_pen', 100, 500, 'S/ 100 OFF desde S/ 500', true)
on conflict (code) do nothing;

alter table public.store_promotions enable row level security;

drop policy if exists "store_promotions_select_all" on public.store_promotions;
create policy "store_promotions_select_all"
  on public.store_promotions for select
  to anon, authenticated
  using (true);

drop policy if exists "store_promotions_admin_insert" on public.store_promotions;
create policy "store_promotions_admin_insert"
  on public.store_promotions for insert
  to authenticated
  with check (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');

drop policy if exists "store_promotions_admin_update" on public.store_promotions;
create policy "store_promotions_admin_update"
  on public.store_promotions for update
  to authenticated
  using (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com')
  with check (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');

drop policy if exists "store_promotions_admin_delete" on public.store_promotions;
create policy "store_promotions_admin_delete"
  on public.store_promotions for delete
  to authenticated
  using (lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'jeydixonfotografia@gmail.com');


-- 10. Función RPC Segura: Aprobar Pedido y Acreditar Puntos JeyClub al Cliente
create or replace function public.admin_approve_order(target_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_email text;
  ord_rec record;
  pts_to_add integer;
  new_pts integer;
begin
  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if caller_email <> 'jeydixonfotografia@gmail.com' then
    raise exception 'Acceso denegado: solo el administrador puede aprobar pedidos.';
  end if;

  select * into ord_rec from public.orders where id = target_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado.';
  end if;

  pts_to_add := case when coalesce(ord_rec.points_awarded, false) then 0 else greatest(0, coalesce(ord_rec.points_earned, 0)) end;

  update public.orders
  set
    status = 'Aprobado',
    approved_at = coalesce(approved_at, now()),
    points_awarded = true
  where id = target_order_id;

  if pts_to_add > 0 then
    update public.profiles
    set
      jeyclub_points = case
        when coalesce(jeyclub_member, false) then coalesce(jeyclub_points, 0) + pts_to_add
        else coalesce(jeyclub_points, 0)
      end,
      updated_at = now()
    where id = ord_rec.user_id
    returning jeyclub_points into new_pts;
  else
    select jeyclub_points into new_pts from public.profiles where id = ord_rec.user_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'order_id', target_order_id,
    'status', 'Aprobado',
    'points_added', pts_to_add,
    'new_points', coalesce(new_pts, 0)
  );
end;
$$;

-- Reiniciar balance JeyClub de todos los usuarios existentes a 0 (requiere afiliación previa en JeyClub)
update public.profiles
set
  jeyclub_member = false,
  jeyclub_points = 0,
  jeyclub_profile_bonus = false,
  updated_at = now();

update auth.users
set raw_user_meta_data = (
  coalesce(raw_user_meta_data, '{}'::jsonb)
  || jsonb_build_object(
    'jeyclub_member', false,
    'jeyclub_enrolled_v2', false,
    'jeyclub_points', 0,
    'jeyclub_profile_bonus', false
  )
);

-- Garantizar rol admin en el perfil del propietario si ya existe
update public.profiles
set is_admin = true
where lower(email) = 'jeydixonfotografia@gmail.com';

-- 11. Trigger automático de registro: todo usuario nuevo en auth.users aparece al instante en public.profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  is_owner boolean := lower(coalesce(new.email, '')) = 'jeydixonfotografia@gmail.com';
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    phone,
    city,
    avatar_url,
    jeyclub_member,
    jeyclub_points,
    jeyclub_profile_bonus,
    is_admin
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(meta->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(meta->>'phone', ''),
    coalesce(meta->>'city', 'Lima'),
    coalesce(meta->>'avatar_url', ''),
    false,
    0,
    false,
    is_owner
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = case when coalesce(public.profiles.full_name, '') = '' then excluded.full_name else public.profiles.full_name end,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Backfill: sincronizar cualquier cuenta ya creada en auth.users que aún no tenga fila en public.profiles
insert into public.profiles (
  id,
  email,
  full_name,
  phone,
  city,
  avatar_url,
  jeyclub_member,
  jeyclub_points,
  jeyclub_profile_bonus,
  is_admin,
  created_at
)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  coalesce(u.raw_user_meta_data->>'phone', ''),
  coalesce(u.raw_user_meta_data->>'city', 'Lima'),
  coalesce(u.raw_user_meta_data->>'avatar_url', ''),
  false,
  0,
  false,
  lower(coalesce(u.email, '')) = 'jeydixonfotografia@gmail.com',
  coalesce(u.created_at, now())
from auth.users u
on conflict (id) do nothing;

-- 12. Tiempo Real (Supabase Realtime) para Dashboard Admin en vivo
alter table public.profiles replica identity full;
alter table public.orders replica identity full;
alter table public.order_items replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['profiles', 'orders', 'order_items', 'store_products', 'store_promotions', 'store_settings'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- 13. Permisos explícitos de Data API
grant usage on schema public to anon, authenticated;
grant select on public.store_settings, public.store_products, public.store_promotions to anon, authenticated;
grant insert, update on public.store_settings to authenticated;
grant insert, update, delete on public.store_products, public.store_promotions to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;
grant execute on function public.admin_approve_order(uuid) to authenticated;
grant usage, select on all sequences in schema public to authenticated;
