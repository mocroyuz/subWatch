drop policy if exists "Household shares: members can add their own shares" on public.household_shared_subscriptions;
create policy "Household shares: members can add their own shares"
  on public.household_shared_subscriptions for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = household_id and hm.user_id = (select auth.uid())
    )
    and (
      source_subscription_id is null
      or exists (
        select 1 from public.subscriptions s
        where s.id = source_subscription_id and s.user_id = (select auth.uid())
      )
    )
  );
