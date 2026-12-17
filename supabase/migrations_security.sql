-- BENNYZ security hardening migration. Run AFTER schema.sql in Supabase -> SQL Editor.

-- 1) Server-side payment intents (the price/address snapshot that verification trusts)
create table if not exists public.payment_intents (
  razorpay_order_id text primary key,
  amount_paise integer not null check (amount_paise > 0),
  totals jsonb not null,
  address jsonb not null,
  billing_address jsonb,
  customer_gstin text not null default '',
  discount_code text,
  item_metadata jsonb,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'created',
  order_number text,
  created_at timestamptz not null default now()
);
alter table public.payment_intents enable row level security;   -- no policies = no client access
revoke all on public.payment_intents from anon, authenticated;
grant all on public.payment_intents to service_role;

-- 2) Webhook replay protection
create table if not exists public.webhook_events (
  event_id text primary key,
  event text,
  received_at timestamptz not null default now()
);
alter table public.webhook_events enable row level security;
revoke all on public.webhook_events from anon, authenticated;
grant all on public.webhook_events to service_role;

-- 3) Admin allow-list (replaces the shared ADMIN_SECRET_KEY)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant all on public.admin_users to service_role;
-- Add yourself once:  insert into public.admin_users (user_id) select id from auth.users where email = 'you@example.com';

-- 4) Duplicate-order protection enforced by the database
alter table public.orders add column if not exists idempotency_key text;
create unique index if not exists orders_razorpay_order_id_uniq   on public.orders(razorpay_order_id)   where razorpay_order_id is not null;
create unique index if not exists orders_razorpay_payment_id_uniq on public.orders(razorpay_payment_id) where razorpay_payment_id is not null;
create unique index if not exists orders_idempotency_key_uniq     on public.orders(idempotency_key)     where idempotency_key is not null;

-- 5) Least privilege: customers may only READ their own orders, never write
revoke all on public.orders, public.order_items from anon;
revoke insert, update, delete on public.orders, public.order_items from authenticated;

-- 6) Newsletter subscribers (server-only access via service_role)
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  source text not null default 'storefront',
  created_at timestamptz not null default now()
);
alter table public.newsletter_subscribers enable row level security; -- no client policies
revoke all on public.newsletter_subscribers from anon, authenticated;
grant all on public.newsletter_subscribers to service_role;
