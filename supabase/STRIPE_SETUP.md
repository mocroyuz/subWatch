# SubWatch Stripe billing — Sandbox only

SubWatch uses **Stripe Sandbox only** for checkout, customer portal, and webhook processing. No Stripe LIVE key is required or read by the application.

## The only two Supabase Function Secrets

Open **Supabase Dashboard → Project Settings → Edge Functions → Secrets**:

https://supabase.com/dashboard/project/szigqusfimcieovbgsaq/functions/secrets

Configure exactly these two secrets:

- `STRIPE_SECRET_KEY`: secret API key from the **SubWatch Stripe Sandbox** account (test mode).
- `STRIPE_WEBHOOK_SECRET`: signing secret (`whsec_`) from the **Sandbox webhook endpoint**.

There are no `STRIPE_TEST_*` or `STRIPE_LIVE_*` secrets. All SubWatch billing functions read only the two variable names above. Do not use a LIVE Stripe key here.

## Sandbox webhook

Endpoint:

`https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook-test`

The Sandbox Stripe webhook should send these events:
- `checkout.session.completed`
- `checkout.session.expired`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

## Sandbox catalog

All prices are monthly and created in Stripe test mode:

- Pro — €4.99 — `prod_VrL5W9NzNTk4x1` / `price_1UpcPk2OkPSJs9IwT5NhdYSg`
- Premium — €8.99 — `prod_VrL5Lpi36nqGrJ` / `price_1UpcPn2OkPSJs9IwgnrKPjS9`
- Custom — €6.99 — `prod_VrL5JVh0kW88tC` / `price_1UpcPo2OkPSJs9Iwd7SSGNFH`

## Functions and data isolation

- Checkout and customer portal: `billing-test` (Sandbox only)
- Webhook receiver: `stripe-webhook-test` (Sandbox only)
- Compatibility endpoints `billing` and `stripe-webhook` are also configured for Sandbox only; they do not use LIVE credentials.
- Subscription records, checkout operations, and processed events are stored in the separate `billing_test_*` tables.

The Pricing page always displays the Sandbox notice and routes subscription actions to the Sandbox function. Stripe test cards and Sandbox transactions only; no real payment is collected.

Stripe Tax / automatic tax is disabled in this integration. Confirm applicable tax obligations separately before accepting customer payments in any future LIVE setup.
