drop policy if exists "Households: owners and members can read" on public.households;
create policy "Households: owners and members can read"
  on public.households for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.household_members hm
      where hm.household_id = public.households.id
        and hm.user_id = (select auth.uid())
    )
  );

drop policy if exists "Household members: owners and accepted invitees can join" on public.household_members;
create policy "Household members: owners and accepted invitees can join"
  on public.household_members for insert to authenticated
  with check (
    (
      owner_id = (select auth.uid())
      and user_id = (select auth.uid())
      and role = 'owner'
      and exists (
        select 1 from public.households h
        where h.id = public.household_members.household_id
          and h.owner_id = (select auth.uid())
      )
    )
    or (
      user_id = (select auth.uid())
      and role = 'member'
      and lower(invite_email) = lower(((select auth.jwt()) ->> 'email'))
      and exists (
        select 1 from public.household_invites i
        where i.household_id = public.household_members.household_id
          and i.owner_id = public.household_members.owner_id
          and i.accepted_user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Household shares: members can read shared subscriptions" on public.household_shared_subscriptions;
create policy "Household shares: members can read shared subscriptions"
  on public.household_shared_subscriptions for select to authenticated
  using (
    exists (
      select 1 from public.household_members hm
      where hm.household_id = public.household_shared_subscriptions.household_id
        and hm.user_id = (select auth.uid())
    )
  );

drop policy if exists "Household shares: members can add their own shares" on public.household_shared_subscriptions;
create policy "Household shares: members can add their own shares"
  on public.household_shared_subscriptions for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = public.household_shared_subscriptions.household_id
        and hm.user_id = (select auth.uid())
    )
    and (
      source_subscription_id is null
      or exists (
        select 1 from public.subscriptions s
        where s.id = public.household_shared_subscriptions.source_subscription_id
          and s.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Household shares: creators can update their own shares" on public.household_shared_subscriptions;
create policy "Household shares: creators can update their own shares"
  on public.household_shared_subscriptions for update to authenticated
  using (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = public.household_shared_subscriptions.household_id
        and hm.user_id = (select auth.uid())
    )
  )
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = public.household_shared_subscriptions.household_id
        and hm.user_id = (select auth.uid())
    )
    and (
      source_subscription_id is null
      or exists (
        select 1 from public.subscriptions s
        where s.id = public.household_shared_subscriptions.source_subscription_id
          and s.user_id = (select auth.uid())
      )
    )
  );
