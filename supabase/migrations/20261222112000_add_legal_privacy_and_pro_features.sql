-- Additive only: legal compliance (points 4, 5, 8, 10) and Pro features (13-17).

-- 10. Proof of acceptance. Rows are append-only for users.
create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  terms_version text not null check (char_length(terms_version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  unique (user_id, terms_version)
);
alter table public.legal_acceptances enable row level security;
revoke all on public.legal_acceptances from anon, authenticated;
grant select on public.legal_acceptances to authenticated;
grant insert (user_id, terms_version) on public.legal_acceptances to authenticated;
create policy "Acceptances: read own" on public.legal_acceptances for select to authenticated using (user_id = (select auth.uid()));
create policy "Acceptances: record own" on public.legal_acceptances for insert to authenticated with check (user_id = (select auth.uid()));

-- 4 and 5. Online cancellation and withdrawal notices. Usable without signing in; write-only for the public.
create table if not exists public.plan_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('cancellation','withdrawal')),
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254 and email like '%_@_%'),
  plan text not null check (plan in ('pro','premium')),
  details text check (char_length(details) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists plan_requests_user_idx on public.plan_requests(user_id);
alter table public.plan_requests enable row level security;
revoke all on public.plan_requests from anon, authenticated;
grant insert (id, user_id, kind, full_name, email, plan, details) on public.plan_requests to anon, authenticated;
grant select on public.plan_requests to authenticated;
create policy "Plan requests: anyone can submit" on public.plan_requests for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));
create policy "Plan requests: read own" on public.plan_requests for select to authenticated using (user_id = (select auth.uid()));

-- 8. Self-service account deletion. Every user table cascades from auth.users.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 13. Verified cancellation.
create table if not exists public.cancellation_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  service_name text not null check (char_length(trim(service_name)) between 1 and 120),
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('weekly','monthly','quarterly','yearly')),
  requested_on date not null,
  channel text not null default '' check (char_length(channel) <= 120),
  reference text not null default '' check (char_length(reference) <= 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists cancellation_checks_user_idx on public.cancellation_checks(user_id);

-- 14. Usage per day, entered by the user or imported from the extension.
create table if not exists public.service_usage (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  service_name text not null check (char_length(trim(service_name)) between 1 and 120),
  day date not null,
  visits integer not null check (visits between 1 and 1000),
  primary key (user_id, service_name, day)
);

-- 15. Rotation planner: the months a service is planned to stay on.
create table if not exists public.rotation_services (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  active_months text[] not null default '{}' check (cardinality(active_months) <= 36),
  primary key (user_id, subscription_id)
);
create index if not exists rotation_services_subscription_idx on public.rotation_services(subscription_id);

-- 17. Split with reimbursements.
create table if not exists public.split_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  share_amount numeric(12,2) not null check (share_amount > 0),
  paid_months text[] not null default '{}' check (cardinality(paid_months) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists split_members_user_idx on public.split_members(user_id);
create index if not exists split_members_subscription_idx on public.split_members(subscription_id);

-- 16. Price radar: opt-in reports, published only as aggregates.
create table if not exists public.price_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  service_key text not null check (service_key = lower(trim(service_key)) and char_length(service_key) between 1 and 120),
  old_amount numeric(12,2) not null check (old_amount > 0),
  new_amount numeric(12,2) not null check (new_amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  billing_cycle text not null check (billing_cycle in ('weekly','monthly','quarterly','yearly')),
  effective_month date not null,
  created_at timestamptz not null default now(),
  unique (user_id, service_key, currency, billing_cycle, effective_month)
);

do $$
declare t text;
begin
  foreach t in array array['cancellation_checks','service_usage','rotation_services','split_members','price_signals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['cancellation_checks','service_usage','price_signals'] loop
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || ': own rows', t);
  end loop;
  -- Rows that point at a subscription must point at one of the caller's own.
  foreach t in array array['rotation_services','split_members'] loop
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and exists (select 1 from public.subscriptions s where s.id = public.%I.subscription_id and s.user_id = (select auth.uid())))', t || ': own rows', t, t);
  end loop;
end $$;

-- A price change is shown only once at least 3 different accounts reported the same one.
create or replace function public.get_price_radar()
returns table (service_key text, currency text, billing_cycle text, old_amount numeric, new_amount numeric, effective_month date, reports bigint)
language sql stable security definer set search_path = '' as $$
  select p.service_key, p.currency, p.billing_cycle, p.old_amount, p.new_amount, p.effective_month, count(distinct p.user_id)
  from public.price_signals p
  where auth.uid() is not null and p.effective_month >= (current_date - interval '12 months')
  group by 1,2,3,4,5,6
  having count(distinct p.user_id) >= 3
  order by p.effective_month desc;
$$;
revoke all on function public.get_price_radar() from public, anon;
grant execute on function public.get_price_radar() to authenticated;


-- Keep profile photos private; the deployed app uses signed URLs for access.
update storage.buckets set public = false where id = 'avatars';
