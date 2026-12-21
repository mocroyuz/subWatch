drop policy if exists "Household invites: owner or invitee can read" on public.household_invites;
create policy "Household invites: owner or invitee can read"
  on public.household_invites for select to authenticated
  using (
    (select auth.uid()) = owner_id
    or lower(invite_email) = lower(((select auth.jwt()) ->> 'email'))
  );

drop policy if exists "Household invites: invited email can accept" on public.household_invites;
create policy "Household invites: invited email can accept"
  on public.household_invites for update to authenticated
  using (
    lower(invite_email) = lower(((select auth.jwt()) ->> 'email'))
    and accepted_user_id is null
    and expires_at > pg_catalog.now()
  )
  with check (
    accepted_user_id = (select auth.uid())
    and accepted_at is not null
    and lower(invite_email) = lower(((select auth.jwt()) ->> 'email'))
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
        where h.id = household_id and h.owner_id = (select auth.uid())
      )
    )
    or (
      user_id = (select auth.uid())
      and role = 'member'
      and lower(invite_email) = lower(((select auth.jwt()) ->> 'email'))
      and exists (
        select 1 from public.household_invites i
        where i.household_id = household_id
          and i.owner_id = owner_id
          and i.accepted_user_id = (select auth.uid())
      )
    )
  );
