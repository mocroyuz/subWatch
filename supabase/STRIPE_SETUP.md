# SubWatch Stripe billing setup

## Environment separation

Supabase Edge Function Secrets use two pairs of keys:

**Sandbox / test mode**
- `STRIPE_SECRET_KEY`: Stripe Sandbox secret API key (test key, usually starts with `sk_test_` or `rk_test_`).
- `STRIPE_WEBHOOK_SECRET`: signing secret (`whsec_`) from the Sandbox webhook endpoint.

**Production / live mode**
- `STRIPE_LIVE_SECRET_KEY`: production secret API key (live key, usually starts with `sk_live_` or `rk_live_`).
- `STRIPE_LIVE_WEBHOOK_SECRET`: signing secret (`whsec_`) from the production webhook endpoint.

The function assignments are intentional:
- `billing-test` and `stripe-webhook-test` read only `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- `billing` and `stripe-webhook` read only `STRIPE_LIVE_SECRET_KEY` and `STRIPE_LIVE_WEBHOOK_SECRET`.

Do not put a live key in the Sandbox variables. Never commit secrets or place them in frontend environment variables.

Open **Supabase Dashboard → Project Settings → Edge Functions → Secrets**:
https://supabase.com/dashboard/project/szigqusfimcieovbgsaq/functions/secrets

Before replacing the standard variables with Sandbox keys, copy the existing production API key and production webhook signing secret into the two `STRIPE_LIVE_*` variables. Retrieve missing values from the corresponding Stripe account / webhook settings; never paste credentials into chat.

## Production Stripe webhook

Endpoint:
`https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook`

Events:
- `checkout.session.completed`
- `checkout.session.expired`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

## Live catalog

- Pro — €4.99 / month — `price_1Upbir2KEyk4abX8hBxiwGfm`
- Premium — €8.99 / month — `price_1Upbit2KEyk4abX8bXnrJ9eY`
- Custom — €6.99 / month — `price_1Upbiu2KEyk4abX8Z9hZ434G`

## Stripe Sandbox catalog

- Pro — €4.99 / month — `price_1UpcPk2OkPSJs9IwT5NhdYSg`
- Premium — €8.99 / month — `price_1UpcPn2OkPSJs9IwgnrKPjS9`
- Custom — €6.99 / month — `price_1UpcPo2OkPSJs9Iwd7SSGNFH`

Sandbox functions:
- Checkout and portal: `billing-test`
- Webhook: `stripe-webhook-test`
- Webhook URL: `https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook-test`

Open Sandbox testing at `/pricing?mode=test`. The page displays a Sandbox banner and keeps test subscription data in separate `billing_test_*` tables. No real payment should be collected in this mode.

Stripe Tax / automatic tax is disabled in this integration. Confirm applicable tax obligations separately before accepting customer payments.
