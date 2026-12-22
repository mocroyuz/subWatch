alter table public.subscriptions
  add column if not exists subscription_start_date date,
  add column if not exists subscription_end_date date,
  add column if not exists calendar_color text;

alter table public.subscriptions
  add constraint subscriptions_calendar_color_format
    check (calendar_color is null or calendar_color ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint subscriptions_calendar_period_order
    check (
      subscription_start_date is null
      or subscription_end_date is null
      or subscription_end_date >= subscription_start_date
    );
