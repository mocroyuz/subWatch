create table if not exists public.billing_test_checkout_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null,
  plan_key text not null check (plan_key in ('pro','premium','custom')),
  stripe_checkout_session_id text unique,
  status text not null default 'creating',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, request_id)
);

create table if not exists public.billing_test_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text not null unique,
  stripe_product_id text not null,
  stripe_price_id text not null,
  plan_key text not null check (plan_key in ('pro','premium','custom')),
  status text not null,
  cancel_at_period_end boolean not null default false,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_test_stripe_events (
  stripe_event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create index if not exists billing_test_subscriptions_user_created_idx
  on public.billing_test_subscriptions(user_id, created_at desc);

create index if not exists billing_test_checkout_operations_user_created_idx
  on public.billing_test_checkout_operations(user_id, created_at desc);

alter table public.billing_test_checkout_operations enable row level security;
alter table public.billing_test_subscriptions enable row level security;
alter table public.billing_test_stripe_events enable row level security;

drop policy if exists "Users can read their own test billing subscriptions" on public.billing_test_subscriptions;
create policy "Users can read their own test billing subscriptions"
  on public.billing_test_subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.billing_test_subscriptions to authenticated;
