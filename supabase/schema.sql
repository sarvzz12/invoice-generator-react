-- InvoiceEasy Supabase Schema & Row Level Security
-- Run this in the Supabase SQL Editor if provisioning a fresh project manually.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.business_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  tax_id text not null default '',
  website text not null default '',
  default_currency text not null default 'INR' check (default_currency in ('INR', 'USD', 'EUR', 'GBP')),
  default_tax_rate numeric(6,2) not null default 18 check (default_tax_rate >= 0 and default_tax_rate <= 100),
  default_notes text not null default 'Thank you for your business! Payment is due within 30 days.',
  default_payment_instructions text not null default '',
  default_template text not null default 'classic' check (default_template in ('classic', 'modern', 'corporate')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists business_settings_set_updated_at on public.business_settings;
create trigger business_settings_set_updated_at
  before update on public.business_settings
  for each row execute function public.set_updated_at();

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null,
  contact_person text not null default '',
  email text not null,
  phone text not null default '',
  address_line1 text not null default '',
  city text not null default '',
  state text not null default '',
  country text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_user_created on public.clients (user_id, created_at desc);

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  invoice_number text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'overdue')),
  template text not null default 'classic' check (template in ('classic', 'modern', 'corporate')),
  sender jsonb not null default '{}'::jsonb,
  client_snapshot jsonb not null default '{}'::jsonb,
  invoice_date date not null,
  due_date date not null,
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  discount_type text not null default 'percentage' check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  tax_rate numeric(6,2) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  notes text not null default '',
  payment_instructions text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_user_created on public.invoices (user_id, created_at desc);
create index if not exists idx_invoices_client_id on public.invoices (client_id);

drop trigger if exists invoices_set_updated_at on public.invoices;
create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', '')
  )
  on conflict (id) do nothing;

  insert into public.business_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

revoke all on table public.profiles from anon;
revoke all on table public.business_settings from anon;
revoke all on table public.clients from anon;
revoke all on table public.invoices from anon;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.business_settings to authenticated;
grant select, insert, update, delete on table public.clients to authenticated;
grant select, insert, update, delete on table public.invoices to authenticated;

alter table public.profiles enable row level security;
alter table public.business_settings enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Users can view own business settings" on public.business_settings;
create policy "Users can view own business settings" on public.business_settings for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own business settings" on public.business_settings;
create policy "Users can insert own business settings" on public.business_settings for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own business settings" on public.business_settings;
create policy "Users can update own business settings" on public.business_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own business settings" on public.business_settings;
create policy "Users can delete own business settings" on public.business_settings for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own clients" on public.clients;
create policy "Users can view own clients" on public.clients for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own clients" on public.clients;
create policy "Users can insert own clients" on public.clients for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own clients" on public.clients;
create policy "Users can update own clients" on public.clients for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own clients" on public.clients;
create policy "Users can delete own clients" on public.clients for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own invoices" on public.invoices;
create policy "Users can view own invoices" on public.invoices for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own invoices" on public.invoices;
create policy "Users can insert own invoices" on public.invoices for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own invoices" on public.invoices;
create policy "Users can update own invoices" on public.invoices for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own invoices" on public.invoices;
create policy "Users can delete own invoices" on public.invoices for delete to authenticated using ((select auth.uid()) = user_id);
