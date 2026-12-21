drop policy if exists "Household members: owner can update membership" on public.household_members;

create or replace function private.generate_bill_due_alerts()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.alerts (
    user_id,
    subscription_id,
    alert_type,
    title,
    message,
    dedupe_key
  )
  select
    b.user_id,
    null,
    'general',
    'Household bill due soon',
    b.title || ' is due on ' || pg_catalog.to_char(b.due_date, 'DD Mon YYYY') ||
      ' for ' || pg_catalog.to_char(b.amount, 'FM999999990D00') || ' ' || b.currency || '.',
    'bill:' || b.id::text || ':' || b.due_date::text
  from public.bills b
  where b.status = 'active'
    and b.due_date between pg_catalog.current_date and pg_catalog.current_date + 3
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
end;
$function$;

select cron.schedule(
  'daily-bill-due-alerts',
  '15 8 * * *',
  'select private.generate_bill_due_alerts();'
);
