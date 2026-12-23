import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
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

/** Amounts in cents, as shown on the Pricing page. No Stripe ID is hard-coded, so any account works. */
const PLANS = {
  pro: { name: "Banana Sub Pro", amount: 499 },
  premium: { name: "Banana Sub Premium", amount: 899 },
} as const;

const BASE_CUSTOM_AMOUNT = 699;
const CUSTOM_FEATURES = {
  cheaper_alternatives: { name: "Cheaper alternatives", amount: 30 },
  savings_calculations: { name: "Savings calculations from saved alternatives", amount: 30 },
  spending_analytics: { name: "Spending analytics", amount: 50 },
  verified_cancellation: { name: "Verified cancellation with claim file", amount: 75 },
  cost_per_use_rotation: { name: "Cost per use and rotation planner", amount: 50 },
  cost_splitting_report: { name: "Cost splitting and savings report", amount: 50 },
  shared_household_workspace: { name: "Shared household workspace", amount: 75 },
} as const;

type CustomFeatureKey = keyof typeof CUSTOM_FEATURES;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getAppOrigin(req: Request) {
  const configured = Deno.env.get("APP_URL");
  const candidate = configured || req.headers.get("origin") || "https://subwatch.onrender.com";
  const parsed = new URL(candidate);
  const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  const allowed =
    parsed.hostname === "subwatch.onrender.com" ||
    parsed.hostname.endsWith(".vercel.app") ||
    local;
  if (!allowed || (parsed.protocol !== "https:" && !local)) {
    throw new Error("Untrusted application origin. Configure APP_URL in Supabase Function Secrets.");
  }
  return parsed.origin;
}

async function stripeRequest(path: string, method: "GET" | "POST" | "DELETE", params?: URLSearchParams, idempotencyKey?: string) {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("Stripe is not configured. Add the Stripe TEST key as STRIPE_SECRET_KEY in Supabase Edge Function Secrets.");
  }
  if (!/^(sk|rk)_test_/.test(STRIPE_SECRET_KEY)) {
    throw new Error("Banana Sub Sandbox only accepts Stripe test-mode secret keys (sk_test_ or rk_test_). Live keys are rejected.");
  }
  const headers: Record<string, string> = {
    Authorization: "Bearer " + STRIPE_SECRET_KEY,
  };
  if (params) headers["Content-Type"] = "application/x-www-form-urlencoded";
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const result = await fetch("https://api.stripe.com/v1/" + path, {
    method,
    headers,
    body: params,
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) {
    const message = data?.error?.message || "Stripe request failed.";
    throw new Error(message);
  }
  return data;
}

/** Finds the monthly price of a plan in the account of the secret key, and creates it the first time. */
async function getPriceId(planKey: keyof typeof PLANS) {
  const plan = PLANS[planKey];
  const lookupKey = "subwatch_test_" + planKey + "_monthly";
  const found = await stripeRequest("prices?active=true&lookup_keys[0]=" + lookupKey, "GET");
  if (found?.data?.[0]?.id) {
    const existing = found.data[0];
    if (existing.currency !== "eur" || existing.unit_amount !== plan.amount || existing.recurring?.interval !== "month") {
      throw new Error("The existing Stripe Sandbox price for " + planKey + " does not match the configured EUR monthly amount.");
    }
    return existing.id as string;
  }

  const created = await stripeRequest("prices", "POST", new URLSearchParams({
    currency: "eur",
    unit_amount: String(plan.amount),
    "recurring[interval]": "month",
    "product_data[name]": plan.name,
    lookup_key: lookupKey,
  }));
  return created.id as string;
}

/** Stops a subscription now. One that Stripe no longer knows is already stopped. */
async function cancelSubscription(id: string) {
  try {
    await stripeRequest("subscriptions/" + encodeURIComponent(id), "DELETE");
  } catch (error) {
    if (!(error instanceof Error) || !/no such subscription/i.test(error.message)) throw error;
  }
}

/** The billing portal needs a configuration; a new account has none yet. */
async function createPortalSession(params: URLSearchParams) {
  try {
    return await stripeRequest("billing_portal/sessions", "POST", params);
  } catch (error) {
    if (!(error instanceof Error) || !/configuration/i.test(error.message)) throw error;
    const configuration = await stripeRequest("billing_portal/configurations", "POST", new URLSearchParams({
      "features[invoice_history][enabled]": "true",
      "features[payment_method_update][enabled]": "true",
      "features[subscription_cancel][enabled]": "true",
    }));
    params.set("configuration", configuration.id);
    return await stripeRequest("billing_portal/sessions", "POST", params);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);

  let checkoutOperationToFail: { userId: string; requestId: string } | null = null;
  let stripeSessionCreated = false;

  try {
    if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
      return response({ error: "Supabase billing configuration is incomplete." }, 503);
    }
    const authorization = req.headers.get("Authorization");
    if (!authorization) return response({ error: "Authentication required." }, 401);

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    const user = userData?.user;
    if (userError || !user) return response({ error: "Your session is invalid. Sign in again." }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    const appOrigin = getAppOrigin(req);

    if (action === "checkout") {
      const requestedPlanKey = body?.planKey;
      if (requestedPlanKey !== "pro" && requestedPlanKey !== "premium" && requestedPlanKey !== "custom") {
        return response({ error: "Unknown subscription plan." }, 400);
      }
      const planKey = requestedPlanKey as "pro" | "premium" | "custom";
      const requestId = String(body?.requestId ?? "");
      let customFeatureKeys: CustomFeatureKey[] = [];
      let customAmount = BASE_CUSTOM_AMOUNT;
      if (planKey === "custom") {
        const requestedFeatures = body?.customFeatureKeys;
        if (
          !Array.isArray(requestedFeatures) ||
          requestedFeatures.length > Object.keys(CUSTOM_FEATURES).length ||
          requestedFeatures.some((key: unknown) =>
            typeof key !== "string" || !Object.prototype.hasOwnProperty.call(CUSTOM_FEATURES, key)
          )
        ) {
          return response({ error: "The Custom plan contains an unknown feature. Refresh the page and try again." }, 400);
        }
        if (new Set(requestedFeatures).size !== requestedFeatures.length) {
          return response({ error: "A Custom plan feature cannot be selected more than once." }, 400);
        }
        customFeatureKeys = requestedFeatures as CustomFeatureKey[];
        customAmount += customFeatureKeys.reduce((total, key) => total + CUSTOM_FEATURES[key].amount, 0);
        if (customAmount < BASE_CUSTOM_AMOUNT) {
          return response({ error: "The Custom plan cannot cost less than €6.99 per month." }, 400);
        }
      }
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
        return response({ error: "A valid requestId is required." }, 400);
      }
      checkoutOperationToFail = { userId: user.id, requestId };

      const { data: activeSubscription, error: activeError } = await admin
        .from("billing_test_subscriptions")
        .select("stripe_customer_id,status")
        .eq("user_id", user.id)
        .in("status", ["active", "trialing", "past_due", "unpaid", "paused"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (activeError) throw activeError;
      if (activeSubscription) {
        return response({
          error: "You already have a subscription. Use the billing portal to change or manage it.",
          code: "subscription_exists",
        }, 409);
      }

      let { data: operation, error: operationError } = await admin
        .from("billing_test_checkout_operations")
        .select("*")
        .eq("user_id", user.id)
        .eq("request_id", requestId)
        .maybeSingle();
      if (operationError) throw operationError;

      if (operation && operation.plan_key !== planKey) {
        return response({ error: "This checkout request was already used for a different plan." }, 409);
      }

      const idempotencyKey = "subwatch-" + user.id + "-" + requestId;
      if (operation?.stripe_checkout_session_id) {
        const existing = await stripeRequest("checkout/sessions/" + operation.stripe_checkout_session_id, "GET");
        if (existing.status === "open" && existing.url) return response({ url: existing.url });
        if (existing.status === "complete") return response({ completed: true });
        return response({ error: "This checkout session has expired. Start a new checkout." }, 410);
      }

      if (!operation) {
        const { data: inserted, error: insertError } = await admin
          .from("billing_test_checkout_operations")
          .insert({ user_id: user.id, request_id: requestId, plan_key: planKey, status: "creating" })
          .select("*")
          .single();
        if (insertError && insertError.code !== "23505") throw insertError;
        if (inserted) operation = inserted;
      }

      const params = new URLSearchParams();
      params.set("mode", "subscription");
      params.set("line_items[0][quantity]", "1");
      if (planKey === "custom") {
        const baseSubscriptionLimit = "Up to 5 subscriptions";
        const selectedNames = customFeatureKeys.map((key) => CUSTOM_FEATURES[key].name);
        const description = [
          baseSubscriptionLimit,
          "Monthly and yearly totals",
          "Renewal calendar",
          "In-app renewal alerts",
          ...selectedNames,
        ].join(" · ");
        params.set("line_items[0][price_data][currency]", "eur");
        params.set("line_items[0][price_data][unit_amount]", String(customAmount));
        params.set("line_items[0][price_data][recurring][interval]", "month");
        params.set("line_items[0][price_data][product_data][name]", "Banana Sub Custom");
        params.set("line_items[0][price_data][product_data][description]", description.slice(0, 500));
      } else {
        const priceId = await getPriceId(planKey);
        params.set("line_items[0][price]", priceId);
      }
      params.set("client_reference_id", user.id);
      if (user.email) params.set("customer_email", user.email);
      params.set("allow_promotion_codes", "true");
      params.set("managed_payments[enabled]", "false");
      params.set("success_url", appOrigin + "/pricing?mode=test&billing=success&session_id={CHECKOUT_SESSION_ID}");
      params.set("cancel_url", appOrigin + "/pricing?mode=test&billing=cancelled");
      params.set("metadata[subwatch_user_id]", user.id);
      params.set("metadata[plan_key]", planKey);
      params.set("subscription_data[metadata][subwatch_user_id]", user.id);
      params.set("subscription_data[metadata][plan_key]", planKey);
      if (planKey === "custom") {
        const featureKeyList = customFeatureKeys.join(",");
        params.set("metadata[custom_feature_keys]", featureKeyList);
        params.set("metadata[custom_monthly_amount_cents]", String(customAmount));
        params.set("subscription_data[metadata][custom_feature_keys]", featureKeyList);
        params.set("subscription_data[metadata][custom_monthly_amount_cents]", String(customAmount));
      }

      const session = await stripeRequest("checkout/sessions", "POST", params, idempotencyKey);
      if (!session?.url || !session?.id) throw new Error("Stripe did not return a valid Checkout URL.");
      stripeSessionCreated = true;

      const { error: saveError } = await admin
        .from("billing_test_checkout_operations")
        .update({
          stripe_checkout_session_id: session.id,
          status: "created",
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("request_id", requestId);
      if (saveError) throw saveError;

      return response({ url: session.url });
    }

    // Records a paid checkout even when the Stripe webhook is late or not configured.
    if (action === "sync") {
      const { data: checkouts, error: checkoutsError } = await admin
        .from("billing_test_checkout_operations")
        .select("stripe_checkout_session_id")
        .eq("user_id", user.id)
        .eq("status", "created")
        .not("stripe_checkout_session_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(5);
      if (checkoutsError) throw checkoutsError;
      let active = false;
      for (const checkout of checkouts ?? []) {
        const session = await stripeRequest("checkout/sessions/" + checkout.stripe_checkout_session_id + "?expand[]=subscription", "GET");
        const subscription = session.subscription;
        const item = subscription?.items?.data?.[0];
        const planKey = subscription?.metadata?.plan_key;
        if (session.status !== "complete" || session.client_reference_id !== user.id || !item?.price?.id || !planKey) continue;

        const periodStart = subscription.current_period_start ?? item.current_period_start;
        const periodEnd = subscription.current_period_end ?? item.current_period_end;
        const { error: saveError } = await admin.from("billing_test_subscriptions").upsert({
          user_id: user.id,
          stripe_customer_id: typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id ?? null,
          stripe_subscription_id: subscription.id,
          stripe_product_id: typeof item.price.product === "string" ? item.price.product : item.price.product?.id,
          stripe_price_id: item.price.id,
          plan_key: planKey,
          status: subscription.status,
          cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
          current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
          current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "stripe_subscription_id" });
        if (saveError) throw saveError;
        // This column comes with the paywall migration: without it, the error is expected and harmless.
        if (planKey === "custom") {
          await admin.from("billing_test_subscriptions")
            .update({ custom_feature_keys: String(subscription.metadata.custom_feature_keys ?? "").split(",").filter(Boolean) })
            .eq("stripe_subscription_id", subscription.id);
        }
        const { error: doneError } = await admin.from("billing_test_checkout_operations")
          .update({ status: "completed", updated_at: new Date().toISOString() })
          .eq("stripe_checkout_session_id", session.id);
        if (doneError) throw doneError;
        if (["active", "trialing", "past_due"].includes(subscription.status)) active = true;
      }
      return response({ active });
    }

    if (action === "portal") {
      const { data: subscription, error: subscriptionError } = await admin
        .from("billing_test_subscriptions")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .in("status", ["active", "trialing", "past_due", "unpaid", "paused"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (subscriptionError) throw subscriptionError;
      if (!subscription?.stripe_customer_id) {
        return response({ error: "No active billing customer was found for this account." }, 404);
      }

      const params = new URLSearchParams();
      params.set("customer", subscription.stripe_customer_id);
      params.set("return_url", appOrigin + "/pricing?mode=test");
      params.set("locale", "auto");
      const session = await createPortalSession(params);
      if (!session?.url) throw new Error("Stripe did not return a billing portal URL.");
      return response({ url: session.url });
    }

    if (action === "delete_account") {
      if (body?.confirmation !== "confirm") return response({ error: "Confirmation required." }, 400);

      // Billing stops first. If Stripe refuses, the account stays, so nobody is charged without one.
      const { data: plans, error: plansError } = await admin
        .from("billing_test_subscriptions")
        .select("stripe_subscription_id")
        .eq("user_id", user.id)
        .not("status", "in", "(canceled,incomplete_expired)");
      if (plansError) throw plansError;
      for (const plan of plans ?? []) await cancelSubscription(plan.stripe_subscription_id);

      // A payment page left open could still be paid, or was just paid and not recorded yet.
      const { data: checkouts, error: checkoutsError } = await admin
        .from("billing_test_checkout_operations")
        .select("stripe_checkout_session_id")
        .eq("user_id", user.id)
        .eq("status", "created")
        .not("stripe_checkout_session_id", "is", null);
      if (checkoutsError) throw checkoutsError;
      for (const checkout of checkouts ?? []) {
        const path = "checkout/sessions/" + checkout.stripe_checkout_session_id;
        const session = await stripeRequest(path, "GET");
        if (session.status === "open") await stripeRequest(path + "/expire", "POST");
        const subscription = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
        if (session.status === "complete" && subscription) await cancelSubscription(subscription);
      }

      const { data: photos } = await admin.storage.from("avatars").list(user.id);
      if (photos?.length) await admin.storage.from("avatars").remove(photos.map((photo) => user.id + "/" + photo.name));

      const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
      if (deleteError) throw deleteError;
      return response({ deleted: true });
    }

    return response({ error: "Unknown billing action." }, 400);
  } catch (error) {
    if (checkoutOperationToFail && !stripeSessionCreated && SUPABASE_URL && SERVICE_ROLE_KEY) {
      try {
        const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error: statusError } = await admin
          .from("billing_test_checkout_operations")
          .update({ status: "failed", updated_at: new Date().toISOString() })
          .eq("user_id", checkoutOperationToFail.userId)
          .eq("request_id", checkoutOperationToFail.requestId)
          .eq("status", "creating");
        if (statusError) console.error("Unable to mark failed Sandbox checkout:", statusError.message);
      } catch (statusError) {
        console.error("Unable to mark failed Sandbox checkout:", statusError instanceof Error ? statusError.message : "unknown");
      }
    }
    console.error("Banana Sub Sandbox billing error:", error instanceof Error ? error.message : "unknown");
    return response({ error: error instanceof Error ? error.message : "Billing request failed." }, 500);
  }
});
