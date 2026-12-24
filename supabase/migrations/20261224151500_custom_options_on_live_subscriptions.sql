-- Real subscriptions record the options of a Custom plan, like the test ones do once the paywall migration has run.
alter table public.billing_subscriptions
  add column if not exists custom_feature_keys text[] not null default '{}';
