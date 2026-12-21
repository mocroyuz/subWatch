create table if not exists public.imported_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_date date not null,
  description text not null,
  merchant_key text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  direction text not null default 'debit' check (direction in ('debit','credit')),
  fingerprint text not null,
  created_at timestamptz not null default now(),
  unique (user_id, fingerprint)
);
create index if not exists imported_transactions_user_date_idx
  on public.imported_transactions(user_id, transaction_date desc);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  provider text,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('weekly','monthly','quarterly','yearly')),
  due_date date,
  category text not null default 'Other',
  website_url text,
  status text not null default 'active' check (status in ('active','paid','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bills_user_due_idx on public.bills(user_id, due_date);

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)
);

create table if not exists public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  household_name text not null,
  invite_email text not null,
  token_hash text not null unique check (char_length(token_hash) = 64),
  accepted_user_id uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);
create index if not exists household_invites_email_idx
  on public.household_invites(lower(invite_email), expires_at desc);

create table if not exists public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  invite_email text not null,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  unique (household_id, invite_email)
);
create index if not exists household_members_user_idx on public.household_members(user_id, household_id);

create table if not exists public.household_shared_subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  member_name text not null default 'Household member',
  source_subscription_id uuid references public.subscriptions(id) on delete set null,
  service_name text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  billing_cycle text not null check (billing_cycle in ('weekly','monthly','quarterly','yearly')),
  next_renewal date,
  shared_at timestamptz not null default now()
);
create unique index if not exists household_shared_source_unique
  on public.household_shared_subscriptions(household_id, source_subscription_id)
  where source_subscription_id is not null;

alter table public.alternative_suggestions
  add column if not exists source_url text,
  add column if not exists source_checked_at timestamptz,
  add column if not exists source_label text;

alter table public.imported_transactions enable row level security;
alter table public.bills enable row level security;
alter table public.households enable row level security;
alter table public.household_invites enable row level security;
alter table public.household_members enable row level security;
alter table public.household_shared_subscriptions enable row level security;

create policy "Imported transactions: users manage own rows"
  on public.imported_transactions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Bills: users manage own rows"
  on public.bills for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Households: owners manage their household"
  on public.households for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Households: members can read their household"
  on public.households for select to authenticated
  using (exists (
    select 1 from public.household_members hm
    where hm.household_id = id and hm.user_id = (select auth.uid())
  ));

create policy "Household invites: owner or invitee can read"
  on public.household_invites for select to authenticated
  using (
    (select auth.uid()) = owner_id
    or lower(invite_email) = lower((select auth.jwt() ->> 'email'))
  );

create policy "Household invites: owners create invites"
  on public.household_invites for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.households h where h.id = household_id and h.owner_id = (select auth.uid()))
  );

create policy "Household invites: owners manage invites"
  on public.household_invites for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Household invites: invited email can accept"
  on public.household_invites for update to authenticated
  using (
    lower(invite_email) = lower((select auth.jwt() ->> 'email'))
    and accepted_user_id is null
    and expires_at > now()
  )
  with check (
    accepted_user_id = (select auth.uid())
    and accepted_at is not null
    and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
  );

create policy "Household members: members and owner can read"
  on public.household_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or owner_id = (select auth.uid())
  );

create policy "Household members: owner can invite"
  on public.household_members for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.households h where h.id = household_id and h.owner_id = (select auth.uid()))
  );

create policy "Household members: invited user can join"
  on public.household_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
    and exists (
      select 1 from public.household_invites i
      where i.household_id = household_id
        and i.owner_id = owner_id
        and i.accepted_user_id = (select auth.uid())
    )
  );

create policy "Household members: owner can update membership"
  on public.household_members for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Household members: invited user can claim membership"
  on public.household_members for update to authenticated
  using (
    user_id is null
    and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
  )
  with check (
    user_id = (select auth.uid())
    and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
  );

create policy "Household shares: members can read shared subscriptions"
  on public.household_shared_subscriptions for select to authenticated
  using (exists (
    select 1 from public.household_members hm
    where hm.household_id = household_id and hm.user_id = (select auth.uid())
  ));

create policy "Household shares: members can add their own shares"
  on public.household_shared_subscriptions for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = household_id and hm.user_id = (select auth.uid())
    )
  );

create policy "Household shares: creators can update their own shares"
  on public.household_shared_subscriptions for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

create policy "Household shares: creators can remove their own shares"
  on public.household_shared_subscriptions for delete to authenticated
  using (created_by = (select auth.uid()));

create or replace function public.capture_subscription_price_history()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.price_history(user_id, subscription_id, amount, currency, source, note)
    values (new.user_id, new.id, new.amount, new.currency, 'manual', 'Initial recorded subscription price');
  elsif old.amount is distinct from new.amount or old.currency is distinct from new.currency then
    insert into public.price_history(user_id, subscription_id, amount, currency, source, note)
    values (new.user_id, new.id, new.amount, new.currency, 'manual', 'Subscription price updated');
  end if;
  return new;
end;
$$;

drop trigger if exists subscriptions_capture_price_history on public.subscriptions;
create trigger subscriptions_capture_price_history
after insert or update of amount, currency on public.subscriptions
for each row execute function public.capture_subscription_price_history();

create or replace function public.touch_bills_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists bills_touch_updated_at on public.bills;
create trigger bills_touch_updated_at before update on public.bills
for each row execute function public.touch_bills_updated_at();
