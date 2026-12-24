# Banana Sub payments

`paymentMode` in `src/data/legal.ts` is the only switch: `test` uses the Stripe sandbox, `live` collects real money. It also changes the pricing page, the legal pages and what search engines read.

| | Test | Live |
|---|---|---|
| Checkout, plan changes, account deletion | `billing-test` | `billing` |
| Webhook | `stripe-webhook-test` | `stripe-webhook` |
| Secret key | `STRIPE_SECRET_KEY` (`sk_test_`) | `STRIPE_LIVE_SECRET_KEY` (`sk_live_`) |
| Webhook signing secret | `STRIPE_WEBHOOK_SECRET` | `STRIPE_LIVE_WEBHOOK_SECRET` |
| Tables | `billing_test_*` | `billing_*` |

Each function refuses the key of the other mode. Secrets are entered in Supabase only, never in this repository:
https://supabase.com/dashboard/project/szigqusfimcieovbgsaq/functions/secrets

## Before switching to `live`

1. The Stripe account is activated for real payments.
2. The live webhook points to `https://szigqusfimcieovbgsaq.supabase.co/functions/v1/stripe-webhook` and sends: `checkout.session.completed`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
3. Both live secrets are in Supabase.
4. In `src/data/legal.ts`: status, address, phone, registration number and consumer mediator of the seller. The legal pages show “to be completed” for each one that is missing. Change `termsVersion` and `lastUpdated` too.
5. Taxes: automatic tax is off. Check what applies to the seller.

Prices (Pro €4.99, Premium €8.99, Custom from €6.99, monthly) are created in Stripe by the function at the first checkout.
Test plans do not carry over: whoever has one chooses a plan and pays after the switch.

`20261223160000_paywall_and_plan_access.sql` has not been applied. It only reads the `billing_test_*` tables: point it to `billing_*` before applying it in live mode, or paying customers would be locked out and deleted.
