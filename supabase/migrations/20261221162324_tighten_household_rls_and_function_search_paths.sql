alter function public.capture_subscription_price_history() set search_path = pg_catalog, public;
alter function public.touch_bills_updated_at() set search_path = pg_catalog, public;

drop policy if exists "Households: owners manage their household" on public.households;
drop policy if exists "Households: members can read their household" on public.households;
create policy "Households: owners and members can read"
  on public.households for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.household_members hm
      where hm.household_id = id and hm.user_id = (select auth.uid())
    )
  );
create policy "Households: owners create their household"
  on public.households for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Households: owners update their household"
  on public.households for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "Households: owners delete their household"
  on public.households for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "Household invites: owner or invitee can read" on public.household_invites;
create policy "Household invites: owner or invitee can read"
  on public.household_invites for select to authenticated
  using (
    (select auth.uid()) = owner_id
    or lower(invite_email) = lower((select auth.jwt() ->> 'email'))
  );

drop policy if exists "Household invites: owners manage invites" on public.household_invites;
drop policy if exists "Household invites: invited email can accept" on public.household_invites;
create policy "Household invites: owner or invitee can update"
  on public.household_invites for update to authenticated
  using (
    owner_id = (select auth.uid())
    or (
      lower(invite_email) = lower((select auth.jwt() ->> 'email'))
      and accepted_user_id is null
      and expires_at > pg_catalog.now()
    )
  )
  with check (
    owner_id = (select auth.uid())
    or (
      accepted_user_id = (select auth.uid())
      and accepted_at is not null
      and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
    )
  );

drop policy if exists "Household members: owner can invite" on public.household_members;
drop policy if exists "Household members: invited user can join" on public.household_members;
create policy "Household members: owners and accepted invitees can join"
  on public.household_members for insert to authenticated
  with check (
    (
      owner_id = (select auth.uid())
      and exists (
        select 1 from public.households h
        where h.id = household_id and h.owner_id = (select auth.uid())
      )
    )
    or (
      user_id = (select auth.uid())
      and lower(invite_email) = lower((select auth.jwt() ->> 'email'))
      and exists (
        select 1 from public.household_invites i
        where i.household_id = household_id
          and i.owner_id = owner_id
          and i.accepted_user_id = (select auth.uid())
      )
    )
  );
drop policy if exists "Household members: invited user can claim membership" on public.household_members;

create index if not exists household_invites_household_idx on public.household_invites(household_id);
create index if not exists household_invites_owner_idx on public.household_invites(owner_id);
create index if not exists household_invites_accepted_user_idx on public.household_invites(accepted_user_id);
create index if not exists household_members_owner_idx on public.household_members(owner_id);
create index if not exists household_shared_created_by_idx on public.household_shared_subscriptions(created_by);
create index if not exists household_shared_source_subscription_idx on public.household_shared_subscriptions(source_subscription_id);
