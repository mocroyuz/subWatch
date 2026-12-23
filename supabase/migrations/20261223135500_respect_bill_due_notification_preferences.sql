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
  join auth.users u on u.id = b.user_id
  where b.status = 'active'
    and b.due_date between current_date and current_date + 3
    and coalesce(
      u.raw_user_meta_data #>> '{notification_preferences,bill_due_reminders}',
      'true'
    ) = 'true'
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
end;
$function$;
