# SubWatch Stripe billing setup

Stripe products, recurring prices, the Supabase billing tables, and both Edge Functions are created.

## Required Supabase Function Secrets

Open **Supabase Dashboard → Project Settings / Edge Functions → Secrets**:

https://supabase.com/dashboard/project/szigqusfimcieovbgsaq/functions/secrets

Add these two secrets. Do not commit them to Git or put them in frontend environment variables.

- `STRIPE_SECRET_KEY`: the live secret API key for the Subwatch Stripe account (starts with `sk_live_`).
- `STRIPE_WEBHOOK_SECRET`: the signing secret for the Stripe webhook endpoint listed below (starts with `whsec_`).

The Edge Functions already receive the Supabase URL and server-side service key from Supabase's runtime environment. `APP_URL` is optional; when omitted, the function uses the authenticated request's origin.

## Stripe webhook

Endpoint:

`https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook`

Description: **SubWatch production subscription lifecycle webhook**

Events:
- `checkout.session.completed`
- `checkout.session.expired`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Open Stripe Workbench → Webhooks, select the endpoint above, reveal its signing secret, and save it as `STRIPE_WEBHOOK_SECRET` in Supabase Function Secrets.

## Stripe catalog

All prices are monthly and currently created in live mode:

- Pro — 4.99 EUR / month
- Premium — 8.99 EUR / month
- Custom — 6.99 EUR / month (fixed starting price; custom quotes are not automated)

Stripe Tax / automatic tax is not enabled. SubWatch reported that it does not currently collect VAT / sales tax; confirm tax obligations separately before accepting customer payments.

## Separate Stripe Sandbox checkout

The Sandbox uses isolated Stripe resources and isolated Supabase tables/functions. It does not write into the production billing tables.

Sandbox products and recurring EUR monthly prices:
- Pro: €4.99 — `prod_VrL5W9NzNTk4x1` / `price_1UpcPk2OkPSJs9IwT5NhdYSg`
- Premium: €8.99 — `prod_VrL5Lpi36nqGrJ` / `price_1UpcPn2OkPSJs9IwgnrKPjS9`
- Custom: €6.99 — `prod_VrL5JVh0kW88tC` / `price_1UpcPo2OkPSJs9Iwd7SSGNFH`

Sandbox functions:
- Checkout and customer portal: `billing-test`
- Webhook receiver: `stripe-webhook-test`
- Webhook URL: `https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook-test`

Add these values in Supabase **Project Settings → Edge Functions → Secrets**. Keep the values private and do not commit them:
- `STRIPE_TEST_SECRET_KEY`: the secret API key created in the Stripe Sandbox.
- `STRIPE_TEST_WEBHOOK_SECRET`: the signing secret beginning with `whsec_` for the Sandbox webhook endpoint.

The normal `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` remain production-only. Test checkout is opened from the pricing page with `?mode=test`; the banner confirms Sandbox mode. The Sandbox portal returns to `/pricing?mode=test`.
