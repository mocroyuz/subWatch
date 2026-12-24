-- NOT APPLIED YET. It reads the billing_test_* tables only: with real payments, point it to billing_* first,
-- or paying customers would be locked out and their accounts deleted.
-- Paywall: an account without a paid plan cannot use the app, each plan only opens its own features,
-- and accounts created from now on that never pay are deleted. Accounts that already exist are never deleted here.

alter table public.billing_test_subscriptions
  add column if not exists custom_feature_keys text[] not null default '{}';

create schema if not exists private;

create table if not exists private.paywall (
  only_row boolean primary key default true check (only_row),
  activated_at timestamptz not null default now()
);
insert into private.paywall default values on conflict do nothing;

-- The plan in force and the features it opens. past_due keeps access while Stripe retries the card.
create or replace function private.access_of(target uuid)
returns table (plan text, features text[])
language sql stable security definer set search_path = '' as $$
  select s.plan_key,
    case s.plan_key
      when 'premium' then array['cheaper_alternatives','savings_calculations','spending_analytics','verified_cancellation','cost_per_use_rotation','cost_splitting_report','shared_household_workspace']
      when 'pro' then array['cheaper_alternatives','savings_calculations','spending_analytics','verified_cancellation','cost_per_use_rotation','cost_splitting_report']
      else s.custom_feature_keys
    end
  from public.billing_test_subscriptions s
  where s.user_id = target and s.status in ('active', 'trialing', 'past_due')
  order by s.created_at desc
  limit 1
$$;

create or replace function private.has_any_feature(wanted text[])
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.access_of((select auth.uid())) a where a.features && wanted)
$$;

create or replace function private.has_plan()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.access_of((select auth.uid())))
$$;

revoke all on function private.access_of(uuid), private.has_any_feature(text[]), private.has_plan() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.has_any_feature(text[]), private.has_plan() to authenticated;

create or replace function public.my_access()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('plan', a.plan, 'features', a.features) from private.access_of((select auth.uid())) a
$$;
revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- Number of tracked subscriptions: Pro 3, Custom 5, Premium unlimited, and one during the tour, before the plan choice.
create or replace function private.enforce_subscription_limit()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  current_plan text;
  allowed integer;
begin
  if auth.uid() is null then return new; end if;
  select a.plan into current_plan from private.access_of(new.user_id) a;
  if current_plan = 'premium' then return new; end if;
  allowed := case current_plan when 'pro' then 3 when 'custom' then 5 else 1 end;
  if (select count(*) from public.subscriptions s where s.user_id = new.user_id) >= allowed then
    raise exception 'SUBSCRIPTION_LIMIT_REACHED' using errcode = 'P0001';
  end if;
  return new;
end
$$;
drop trigger if exists subscriptions_enforce_plan_limit on public.subscriptions;
create trigger subscriptions_enforce_plan_limit before insert on public.subscriptions
  for each row execute function private.enforce_subscription_limit();

-- Adding or changing data needs the matching feature. Reading and deleting one's own data stays possible.
do $$
declare
  rule record;
  command text;
begin
  for rule in
    select * from (values
      ('alternative_suggestions', 'private.has_any_feature(array[''cheaper_alternatives''])'),
      ('imported_transactions', 'private.has_any_feature(array[''verified_cancellation'',''spending_analytics''])'),
      ('cancellation_checks', 'private.has_any_feature(array[''verified_cancellation''])'),
      ('service_usage', 'private.has_any_feature(array[''cost_per_use_rotation''])'),
      ('rotation_services', 'private.has_any_feature(array[''cost_per_use_rotation''])'),
      ('split_members', 'private.has_any_feature(array[''cost_splitting_report''])'),
      ('households', 'private.has_any_feature(array[''shared_household_workspace''])'),
      ('household_invites', 'private.has_any_feature(array[''shared_household_workspace''])'),
      ('household_shared_subscriptions', 'private.has_any_feature(array[''shared_household_workspace''])'),
      ('bills', 'private.has_plan()')
    ) as t(table_name, condition)
  loop
    execute format('drop policy if exists "Plan needed to add" on public.%I', rule.table_name);
    execute format('create policy "Plan needed to add" on public.%I as restrictive for insert to authenticated with check ((select %s))', rule.table_name, rule.condition);
    execute format('drop policy if exists "Plan needed to change" on public.%I', rule.table_name);
    execute format('create policy "Plan needed to change" on public.%I as restrictive for update to authenticated using ((select %s))', rule.table_name, rule.condition);
  end loop;
end
$$;

-- True for an account created after the activation that never paid and has no payment under way.
-- A Stripe Checkout page stays payable for 24 hours: deleting the account meanwhile would charge someone without an account.
create or replace function private.is_disposable(target uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u, private.paywall p
    where u.id = target
      and u.created_at > p.activated_at
      and not exists (
        select 1 from public.billing_test_subscriptions s
        where s.user_id = u.id and s.status not in ('incomplete', 'incomplete_expired'))
      and not exists (
        select 1 from public.billing_test_checkout_operations o
        where o.user_id = u.id
          and (o.status = 'completed' or (o.status in ('creating', 'created') and o.created_at > now() - interval '25 hours')))
  )
$$;
revoke all on function private.is_disposable(uuid) from public, anon, authenticated;

-- Called when someone signs out without a plan.
create or replace function public.discard_unpaid_account()
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.is_disposable(auth.uid()) then return false; end if;
  delete from auth.users where id = auth.uid();
  return true;
end
$$;
revoke all on function public.discard_unpaid_account() from public, anon;
grant execute on function public.discard_unpaid_account() to authenticated;

-- Closing the site cannot be detected reliably, so accounts left unpaid are removed an hour after sign-up.
create or replace function private.delete_unpaid_accounts()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  removed integer;
begin
  delete from auth.users u
  where u.created_at < now() - interval '1 hour' and private.is_disposable(u.id);
  get diagnostics removed = row_count;
  return removed;
end
$$;
revoke all on function private.delete_unpaid_accounts() from public, anon, authenticated;

select cron.schedule('subwatch-delete-unpaid-accounts', '*/15 * * * *', 'select private.delete_unpaid_accounts()');
