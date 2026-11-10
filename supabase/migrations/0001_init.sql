-- Mi Rentabilidad - esquema inicial
-- Ejecutar en Supabase: SQL Editor, o con `supabase db push`.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------
-- profiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'USER' check (role in ('ADMIN', 'USER')),
  currency text not null default 'ARS',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_lower_idx on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Crea el perfil automáticamente (siempre con rol USER).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------
-- Funciones de permisos (security definer para evitar recursión en RLS)
-- ---------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN');
$$;

-- ---------------------------------------------------------------
-- licenses
-- ---------------------------------------------------------------
create table public.licenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED', 'REVOKED')),
  source text not null default 'PURCHASE' check (source in ('PURCHASE', 'MANUAL', 'PROMO')),
  note text,
  granted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger licenses_updated_at before update on public.licenses
  for each row execute function public.set_updated_at();

create or replace function public.has_active_license()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.licenses where user_id = auth.uid() and status = 'ACTIVE'
  ) or exists (
    select 1 from public.profiles where id = auth.uid() and role = 'ADMIN'
  );
$$;

-- ---------------------------------------------------------------
-- payment_orders / purchases
-- ---------------------------------------------------------------
create table public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_email text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'ARS',
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  mp_preference_id text,
  mp_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_orders_email_idx on public.payment_orders (lower(buyer_email));
create trigger payment_orders_updated_at before update on public.payment_orders
  for each row execute function public.set_updated_at();

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  order_id uuid not null references public.payment_orders(id),
  buyer_email text not null,
  -- UNIQUE = idempotencia: un pago de Mercado Pago solo se registra una vez
  mp_payment_id text not null unique,
  amount numeric(12,2) not null,
  currency text not null default 'ARS',
  status text not null default 'APPROVED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger purchases_updated_at before update on public.purchases
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- products / product_costs / business_expenses
-- ---------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  purchase_cost numeric(14,2) not null default 0 check (purchase_cost >= 0),
  overhead_per_unit numeric(14,2) not null default 0 check (overhead_per_unit >= 0),
  desired_margin_pct numeric(6,2) not null default 30 check (desired_margin_pct >= 0 and desired_margin_pct < 100),
  current_price numeric(14,2) check (current_price is null or current_price >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_user_idx on public.products (user_id, updated_at desc);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_costs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('fixed', 'percent')),
  amount numeric(14,2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_costs_product_idx on public.product_costs (product_id);
create trigger product_costs_updated_at before update on public.product_costs
  for each row execute function public.set_updated_at();

create table public.business_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  monthly_amount numeric(14,2) not null check (monthly_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_expenses_user_idx on public.business_expenses (user_id);
create trigger business_expenses_updated_at before update on public.business_expenses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- audit_logs / app_settings
-- ---------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  target_email text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create trigger audit_logs_updated_at before update on public.audit_logs
  for each row execute function public.set_updated_at();

create table public.app_settings (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.licenses enable row level security;
alter table public.payment_orders enable row level security;
alter table public.purchases enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;
alter table public.business_expenses enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- profiles: cada usuario lee el suyo (y el admin todos). Solo puede editar full_name/currency.
create policy profiles_select_own on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- Seguridad extra: aunque la política deje actualizar la fila, el rol "authenticated"
-- solo tiene permiso de columna sobre full_name y currency. NO puede tocar "role".
revoke update on public.profiles from authenticated, anon;
grant update (full_name, currency) on public.profiles to authenticated;
revoke insert, delete on public.profiles from authenticated, anon;

-- licenses / purchases: el usuario solo lee lo suyo. Escribe únicamente el backend (service role).
create policy licenses_select_own on public.licenses for select using (user_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.licenses from authenticated, anon;
create policy purchases_select_own on public.purchases for select using (user_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.purchases from authenticated, anon;

-- payment_orders, audit_logs, app_settings: sin acceso directo desde el navegador (solo service role).
revoke all on public.payment_orders from authenticated, anon;
revoke all on public.audit_logs from authenticated, anon;
revoke all on public.app_settings from authenticated, anon;

-- products / product_costs / business_expenses: solo filas propias y con licencia activa.
create policy products_select on public.products for select using (user_id = auth.uid() and public.has_active_license());
create policy products_insert on public.products for insert with check (user_id = auth.uid() and public.has_active_license());
create policy products_update on public.products for update using (user_id = auth.uid() and public.has_active_license())
  with check (user_id = auth.uid());
create policy products_delete on public.products for delete using (user_id = auth.uid() and public.has_active_license());

create policy product_costs_select on public.product_costs for select using (user_id = auth.uid() and public.has_active_license());
create policy product_costs_insert on public.product_costs for insert with check (
  user_id = auth.uid() and public.has_active_license()
  and exists (select 1 from public.products p where p.id = product_id and p.user_id = auth.uid())
);
create policy product_costs_update on public.product_costs for update using (user_id = auth.uid() and public.has_active_license())
  with check (user_id = auth.uid());
create policy product_costs_delete on public.product_costs for delete using (user_id = auth.uid() and public.has_active_license());

create policy business_expenses_select on public.business_expenses for select using (user_id = auth.uid() and public.has_active_license());
create policy business_expenses_insert on public.business_expenses for insert with check (user_id = auth.uid() and public.has_active_license());
create policy business_expenses_update on public.business_expenses for update using (user_id = auth.uid() and public.has_active_license())
  with check (user_id = auth.uid());
create policy business_expenses_delete on public.business_expenses for delete using (user_id = auth.uid() and public.has_active_license());

-- Precio por defecto (editable desde el panel admin; si no existe se usa LICENSE_PRICE_ARS)
-- insert into public.app_settings (key, value) values ('license_price_ars', '19900');
