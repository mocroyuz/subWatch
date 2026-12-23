import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  (() => {
    try {
      return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ?? "";
    } catch {
      return "";
    }
  })();
const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

async function verifyStripeSignature(payload: string, signatureHeader: string) {
  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="));
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestampPart || signatures.length === 0) return false;

  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(STRIPE_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signedPayload = timestampPart.slice(2) + "." + payload;
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedPayload));
  const expected = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return signatures.some((signature) => constantTimeEqual(signature, expected));
}

async function stripeGet(path: string) {
  if (!STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY (Sandbox test key) is not configured.");
  const result = await fetch("https://api.stripe.com/v1/" + path, {
    headers: { Authorization: "Bearer " + STRIPE_SECRET_KEY },
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(data?.error?.message || "Unable to retrieve the latest Stripe resource.");
  return data;
}

function subscriptionIdFromInvoice(invoice: any): string | null {
  const direct = invoice?.subscription;
  if (typeof direct === "string") return direct;
  if (direct?.id) return direct.id;
  const nested = invoice?.parent?.subscription_details?.subscription;
  if (typeof nested === "string") return nested;
  if (nested?.id) return nested.id;
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
    return json({ error: "Sandbox webhook secrets STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET are not configured." }, 503);
  }
  if (!/^(sk|rk)_test_/.test(STRIPE_SECRET_KEY)) {
    return json({ error: "Banana Sub Sandbox only accepts Stripe test-mode secret keys (sk_test_ or rk_test_). Live keys are rejected." }, 503);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("Stripe-Signature") ?? "";
  const valid = await verifyStripeSignature(rawBody, signature).catch(() => false);
  if (!valid) return json({ error: "Invalid Stripe signature." }, 400);

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }
  if (!event?.id || !event?.type || !event?.data?.object) {
    return json({ error: "Invalid Stripe event." }, 400);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: alreadyProcessed, error: lookupError } = await admin
      .from("billing_test_stripe_events")
      .select("stripe_event_id")
      .eq("stripe_event_id", event.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (alreadyProcessed) return json({ received: true, duplicate: true });

    const object = event.data.object;
    let subscriptionId: string | null = null;
    let checkoutSessionId: string | null = null;
    let fallbackUserId: string | null = null;

    if (event.type === "checkout.session.completed") {
      checkoutSessionId = object.id;
      const sub = object.subscription;
      subscriptionId = typeof sub === "string" ? sub : sub?.id ?? null;
      fallbackUserId = object.client_reference_id ?? object.metadata?.subwatch_user_id ?? null;
    } else if (event.type === "checkout.session.expired") {
      const { error: expiredOperationError } = await admin
        .from("billing_test_checkout_operations")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("stripe_checkout_session_id", object.id);
      if (expiredOperationError) throw expiredOperationError;
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      subscriptionId = object.id;
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
      subscriptionId = subscriptionIdFromInvoice(object);
    }

    if (event.type === "checkout.session.completed" && !subscriptionId) {
      throw new Error("The completed Banana Sub Sandbox checkout has no Stripe subscription ID.");
    }

    if (subscriptionId) {
      const subscription = await stripeGet("subscriptions/" + subscriptionId);
      const item = subscription?.items?.data?.[0];
      const price = item?.price;
      const priceId = typeof price === "string" ? price : price?.id;
      const productValue = typeof price?.product === "string" ? price.product : price?.product?.id;
      const planFromMetadata = subscription?.metadata?.plan_key;
      /* Checkout writes the plan on the subscription. */
      const planKey = planFromMetadata === "pro" || planFromMetadata === "premium" || planFromMetadata === "custom"
        ? planFromMetadata
        : null;
      const userId =
        subscription?.metadata?.subwatch_user_id ??
        fallbackUserId ??
        (await admin
          .from("billing_test_subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", subscriptionId)
          .maybeSingle()).data?.user_id;

      if (planKey && userId && priceId) {
        const productId = productValue;
        if (!productId) throw new Error("The Stripe subscription has no product reference.");

        const status = subscription.status;
        const allowedStatuses = ["incomplete", "incomplete_expired", "trialing", "active", "past_due", "canceled", "unpaid", "paused"];
        if (!allowedStatuses.includes(status)) throw new Error("Unsupported Stripe subscription status: " + status);

        const periodStart = subscription.current_period_start ?? item?.current_period_start ?? null;
        const periodEnd = subscription.current_period_end ?? item?.current_period_end ?? null;

        const { error: saveError } = await admin
          .from("billing_test_subscriptions")
          .upsert({
            user_id: userId,
            stripe_customer_id: typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id ?? null,
            stripe_subscription_id: subscription.id,
            stripe_product_id: productId,
            stripe_price_id: priceId,
            plan_key: planKey,
            custom_feature_keys: planKey === "custom"
              ? String(subscription.metadata?.custom_feature_keys ?? "").split(",").filter(Boolean)
              : [],
            status,
            cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
            current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
            current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
            updated_at: new Date().toISOString(),
          }, { onConflict: "stripe_subscription_id" });
        // 23503: the account was deleted meanwhile, there is nobody left to update.
        if (saveError && saveError.code !== "23503") throw saveError;
      } else if (event.type === "checkout.session.completed") {
        throw new Error("The completed Banana Sub checkout could not be linked to a user and plan.");
      }

      if (checkoutSessionId) {
        const { error: operationError } = await admin
          .from("billing_test_checkout_operations")
          .update({ status: "completed", updated_at: new Date().toISOString() })
          .eq("stripe_checkout_session_id", checkoutSessionId);
        if (operationError) throw operationError;
      }
    }

    const { error: eventInsertError } = await admin
      .from("billing_test_stripe_events")
      .insert({ stripe_event_id: event.id, event_type: event.type });
    if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;

    return json({ received: true });
  } catch (error) {
    console.error("Banana Sub Sandbox webhook processing error:", error instanceof Error ? error.message : "unknown");
    return json({ error: "Webhook processing failed. Stripe can retry this event." }, 500);
  }
});
