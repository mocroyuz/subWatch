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
const STRIPE_TEST_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const PORTAL_CONFIGURATION = "bpc_1UpcQN2OkPSJs9Iw1hkIpYR3";

const PLANS = {
  pro: {
    priceId: "price_1UpcPk2OkPSJs9IwT5NhdYSg",
    productId: "prod_VrL5W9NzNTk4x1",
  },
  premium: {
    priceId: "price_1UpcPn2OkPSJs9IwgnrKPjS9",
    productId: "prod_VrL5Lpi36nqGrJ",
  },
  custom: {
    priceId: "price_1UpcPo2OkPSJs9Iwd7SSGNFH",
    productId: "prod_VrL5JVh0kW88tC",
  },
} as const;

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

async function stripeRequest(path: string, method: "GET" | "POST", params?: URLSearchParams, idempotencyKey?: string) {
  if (!STRIPE_TEST_SECRET_KEY) {
    throw new Error("Stripe is not configured. Add the Stripe TEST key as STRIPE_SECRET_KEY in Supabase Edge Function Secrets.");
  }
  const headers: Record<string, string> = {
    Authorization: "Bearer " + STRIPE_TEST_SECRET_KEY,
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);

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
      const planKey = body?.planKey as keyof typeof PLANS;
      const requestId = String(body?.requestId ?? "");
      if (!(planKey in PLANS)) return response({ error: "Unknown subscription plan." }, 400);
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
        return response({ error: "A valid requestId is required." }, 400);
      }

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

      const plan = PLANS[planKey];
      const params = new URLSearchParams();
      params.set("mode", "subscription");
      params.set("ui_mode", "hosted_page");
      params.set("line_items[0][price]", plan.priceId);
      params.set("line_items[0][quantity]", "1");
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

      const session = await stripeRequest("checkout/sessions", "POST", params, idempotencyKey);
      if (!session?.url || !session?.id) throw new Error("Stripe did not return a valid Checkout URL.");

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
      params.set("configuration", PORTAL_CONFIGURATION);
      params.set("return_url", appOrigin + "/pricing?mode=test");
      params.set("locale", "auto");
      const session = await stripeRequest("billing_portal/sessions", "POST", params);
      if (!session?.url) throw new Error("Stripe did not return a billing portal URL.");
      return response({ url: session.url });
    }

    return response({ error: "Unknown billing action." }, 400);
  } catch (error) {
    console.error("SubWatch test billing error:", error instanceof Error ? error.message : "unknown");
    return response({ error: error instanceof Error ? error.message : "Billing request failed." }, 500);
  }
});
