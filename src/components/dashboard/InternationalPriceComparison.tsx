import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ExternalLink,
  Globe2,
  Info,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";
import type { TrackedSubscription } from "../../types";

type BillingPeriod = "month" | "year";
type RawRecord = Record<string, unknown>;

type InternationalPrice = {
  countryCode: string;
  countryName: string;
  flag: string;
  localAmount: number;
  currency: string;
  usdAmount: number | null;
  period: BillingPeriod;
  plan: string;
  platform: string;
  sourceUrl: string;
  checkedAt: string;
  taxIncluded: boolean | null;
};

type ExchangeRates = {
  rates: Record<string, number>;
  dates: Record<string, string>;
};

const SUBPRICED_API = "https://subpriced.com/api";
const SUBPRICED_PRODUCT = "https://www.subpriced.com/fr/service";

const SLUG_ALIASES: Array<[string, string]> = [
  ["chatgpt", "chatgpt"],
  ["netflix", "netflix"],
  ["spotify", "spotify"],
  ["youtube premium", "youtube-premium"],
  ["youtube", "youtube-premium"],
  ["disney", "disney-plus"],
  ["amazon prime", "amazon-prime"],
  ["claude", "claude"],
  ["gemini", "gemini"],
  ["canva", "canva"],
  ["adobe", "adobe-creative-cloud"],
  ["google one", "google-one"],
  ["icloud", "icloud"],
  ["notion", "notion"],
  ["perplexity", "perplexity"],
  ["hbo max", "hbo-max"],
  ["tidal", "tidal"],
  ["apple music", "apple-music"],
];

const COUNTRY_CODE_BY_NAME: Record<string, string> = {
  france: "FR",
  germany: "DE",
  allemagne: "DE",
  turkey: "TR",
  türkiye: "TR",
  turquie: "TR",
  egypt: "EG",
  égypte: "EG",
  india: "IN",
  inde: "IN",
  pakistan: "PK",
  nigeria: "NG",
  brazil: "BR",
  brésil: "BR",
  japan: "JP",
  japon: "JP",
  "south korea": "KR",
  "corée du sud": "KR",
  canada: "CA",
  australia: "AU",
  australie: "AU",
  mexico: "MX",
  mexique: "MX",
  "united states": "US",
  "états-unis": "US",
  "united kingdom": "GB",
  "royaume-uni": "GB",
  switzerland: "CH",
  suisse: "CH",
  denmark: "DK",
  danemark: "DK",
  argentina: "AR",
  argentine: "AR",
};

const textValue = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as RawRecord;
    for (const key of ["name", "label", "code", "iso_code", "url", "value"]) {
      const candidate = record[key];
      if (typeof candidate === "string" || typeof candidate === "number") return String(candidate).trim();
    }
  }
  return "";
};

function firstValue(record: RawRecord, keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function parseAmount(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return parseAmount(firstValue(value as RawRecord, ["amount", "value", "price"]));
    }
    return null;
  }

  let cleaned = value.trim().replace(/[^\d,.\-']/g, "").replace(/'/g, "");
  if (!cleaned) return null;
  const comma = cleaned.lastIndexOf(",");
  const dot = cleaned.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    cleaned = comma > dot
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(/,/g, "");
  } else if (comma >= 0) {
    cleaned = cleaned.replace(",", ".");
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePeriod(value: unknown): BillingPeriod | null {
  const period = textValue(value).toLowerCase().replace(/[_-]/g, " ");
  if (/\b(year|yearly|annual|annually|12 months?|per year|\/year|yr)\b/.test(period)) return "year";
  if (/\b(month|monthly|per month|\/month|mo)\b/.test(period)) return "month";
  return null;
}

function countryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "🌍";
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}

function normalizeCountryCode(record: RawRecord): string {
  const country = firstValue(record, ["country", "country_name", "countryName", "region"]);
  const nested = country && typeof country === "object" ? country as RawRecord : {};
  const code = textValue(firstValue(record, [
    "country_code", "countryCode", "iso2", "iso_code", "storefront",
  ]) ?? firstValue(nested, ["code", "iso2", "iso_code", "country_code"])).toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) return code;

  const name = textValue(firstValue(record, ["country_name", "countryName", "country", "region"]) ??
    firstValue(nested, ["name", "label"])).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const normalizedName = name.replace(/\s+/g, " ").trim();
  return COUNTRY_CODE_BY_NAME[normalizedName] ?? COUNTRY_CODE_BY_NAME[name] ?? "";
}

function normalizePriceRecord(record: RawRecord): InternationalPrice | null {
  const countryCode = normalizeCountryCode(record);
  const countryObject = firstValue(record, ["country", "region"]);
  const countryName = textValue(firstValue(record, ["country_name", "countryName", "country_label"]) ??
    (countryObject && typeof countryObject === "object"
      ? firstValue(countryObject as RawRecord, ["name", "label"])
      : countryObject)) || countryCode;
  const localAmount = parseAmount(firstValue(record, [
    "local_amount", "price_local", "amount_local", "local_price", "amount", "price", "value",
  ]));
  const currency = textValue(firstValue(record, [
    "currency", "currency_code", "currencyCode", "local_currency", "price_currency",
  ])).toUpperCase();
  const usdAmount = parseAmount(firstValue(record, [
    "usd_value", "price_usd", "usd_price", "amount_usd", "usdAmount", "value_usd", "usd",
  ]));
  const period = normalizePeriod(firstValue(record, [
    "period", "billing_period", "billingPeriod", "frequency", "interval",
  ]));
  const plan = textValue(firstValue(record, [
    "plan", "plan_name", "planName", "plan_label", "tier", "tier_name", "offer", "offer_name", "subscription_plan",
  ]));
  const platformValue = textValue(firstValue(record, [
    "platform", "platform_name", "store", "store_name", "storefront_name", "purchase_platform", "source_name",
  ]));
  const sourceType = textValue(firstValue(record, ["source"])).toLowerCase();
  const platform = platformValue || (
    sourceType.includes("app_store") ? "Apple App Store" :
    sourceType.includes("play_store") ? "Google Play" :
    sourceType.includes("vendor") ? "Site officiel" : sourceType
  );
  const sourceUrl = textValue(firstValue(record, [
    "source_url", "sourceUrl", "official_source_url", "page_url", "source_page", "source_link", "url",
  ]));
  const checkedAt = textValue(firstValue(record, [
    "last_verified", "lastVerified", "verified_at", "verifiedAt", "checked_at", "checkedAt", "last_checked",
  ]));

  if (!countryCode || !localAmount || localAmount <= 0 || !currency || !period || !plan || !platform || !sourceUrl || !checkedAt) {
    return null;
  }

  const taxValue = firstValue(record, [
    "tax_included", "taxes_included", "taxIncluded", "taxesIncluded", "tax_status", "taxStatus",
  ]);
  let taxIncluded: boolean | null = null;
  if (typeof taxValue === "boolean") taxIncluded = taxValue;
  else if (typeof taxValue === "string") {
    const normalizedTax = taxValue.toLowerCase();
    if (["included", "included taxes", "taxes included", "inclusive", "yes", "true", "inclus", "incluses"].some((x) => normalizedTax.includes(x))) taxIncluded = true;
    if (["excluded", "excluding", "taxes excluded", "exclusive", "no", "false", "exclu", "non inclus"].some((x) => normalizedTax.includes(x))) taxIncluded = false;
  }

  return {
    countryCode,
    countryName,
    flag: countryFlag(countryCode),
    localAmount,
    currency,
    usdAmount,
    period,
    plan,
    platform,
    sourceUrl,
    checkedAt,
    taxIncluded,
  };
}

function collectPriceRows(payload: unknown): InternationalPrice[] {
  const found: InternationalPrice[] = [];
  const seen = new Set<string>();

  const walk = (value: unknown, inherited: RawRecord = {}, depth = 0): void => {
    if (depth > 8 || value === null || value === undefined) return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item, inherited, depth + 1);
      return;
    }
    if (typeof value !== "object") return;

    const record = value as RawRecord;
    const merged = { ...inherited, ...record };
    const candidate = normalizePriceRecord(merged);
    if (candidate) {
      const key = [
        candidate.countryCode,
        candidate.plan.toLowerCase(),
        candidate.platform.toLowerCase(),
        candidate.period,
        candidate.localAmount,
        candidate.currency,
        candidate.checkedAt,
      ].join("|");
      if (!seen.has(key)) {
        seen.add(key);
        found.push(candidate);
      }
    }

    for (const [key, child] of Object.entries(record)) {
      if (!child || typeof child !== "object") continue;
      const next = { ...merged };
      if (["plans", "offers", "tiers", "subscriptions"].includes(key.toLowerCase())) {
        const name = child && typeof child === "object" && !Array.isArray(child)
          ? textValue(firstValue(child as RawRecord, ["plan", "plan_name", "name", "title", "label"]))
          : "";
        if (name) next.plan = name;
      }
      if (/^[A-Z]{2}$/.test(key)) next.country_code = key;
      walk(child, next, depth + 1);
    }
  };

  walk(payload);
  return found;
}

function serviceSlug(name: string): string {
  const normalized = name.toLowerCase().replace(/[™®]/g, "").replace(/\s+/g, " ").trim();
  for (const [match, slug] of SLUG_ALIASES) {
    if (normalized === match || normalized.startsWith(match + " ")) return slug;
  }
  return normalized
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

async function loadProductPrices(name: string, signal: AbortSignal): Promise<InternationalPrice[]> {
  const slug = serviceSlug(name);
  const urls = [
    SUBPRICED_API + "/services/" + encodeURIComponent(slug),
    SUBPRICED_API + "/prices?product=" + encodeURIComponent(slug) + "&page=1",
  ];
  let lastError = "";
  for (const url of urls) {
    try {
      const payload = await fetchJson(url, signal);
      const rows = collectPriceRows(payload);
      if (rows.length) return rows;
      lastError = "No verifiable country prices were returned for this product.";
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error instanceof Error ? error.message : "The source could not be reached.";
    }
  }
  throw new Error(lastError || "No verifiable prices are available for this service.");
}

async function loadEuroRates(signal: AbortSignal): Promise<ExchangeRates> {
  const response = await fetch("https://api.frankfurter.dev/v2/rates?base=EUR", {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error("Exchange-rate service returned HTTP " + response.status);
  const payload: unknown = await response.json();
  const rates: Record<string, number> = { EUR: 1 };
  const dates: Record<string, string> = {};

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!item || typeof item !== "object") continue;
      const row = item as RawRecord;
      const base = textValue(row.base).toUpperCase();
      const quote = textValue(row.quote).toUpperCase();
      const rate = parseAmount(row.rate);
      if (base === "EUR" && quote && rate && rate > 0) {
        rates[quote] = rate;
        dates[quote] = textValue(row.date);
      }
    }
  } else if (payload && typeof payload === "object") {
    const record = payload as RawRecord;
    const rawRates = record.rates;
    if (rawRates && typeof rawRates === "object") {
      for (const [currency, value] of Object.entries(rawRates as RawRecord)) {
        const rate = parseAmount(value);
        if (rate && rate > 0) rates[currency.toUpperCase()] = rate;
      }
      const date = textValue(record.date);
      for (const currency of Object.keys(rates)) dates[currency] = date;
    }
  }
  if (Object.keys(rates).length <= 1) throw new Error("No usable EUR exchange rates were returned.");
  return { rates, dates };
}

function euroAmount(price: InternationalPrice, rates: ExchangeRates | null): number | null {
  if (price.currency === "EUR") return price.localAmount;
  const rate = rates?.rates[price.currency];
  if (!rate || rate <= 0) return null;
  return price.localAmount / rate;
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return amount.toFixed(2) + " " + currency;
  }
}

function shortDate(value: string): string {
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  if (Number.isNaN(date.getTime())) return "Date indisponible";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function verificationState(value: string): { label: string; tone: string } {
  const checked = new Date(value.length === 10 ? value + "T12:00:00" : value);
  if (Number.isNaN(checked.getTime())) return { label: "Date inconnue", tone: "bg-[#f3f3f3] text-[#555]" };
  const ageDays = Math.max(0, (Date.now() - checked.getTime()) / 86_400_000);
  if (ageDays <= 30) return { label: "Récent", tone: "bg-[#eef5e7] text-[#3d642c]" };
  if (ageDays <= 90) return { label: "À revérifier", tone: "bg-[#fff6dc] text-[#856500]" };
  return { label: "Ancien", tone: "bg-[#f3f3f3] text-[#6b6252]" };
}

function percentDifference(amount: number, reference: number): number {
  return ((amount / reference) - 1) * 100;
}

export function InternationalPriceComparison({ subscriptions }: { subscriptions: TrackedSubscription[] }) {
  const [selectedId, setSelectedId] = useState("");
  const [prices, setPrices] = useState<InternationalPrice[]>([]);
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [period, setPeriod] = useState<BillingPeriod>("month");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [exactOnly, setExactOnly] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadedFor, setLoadedFor] = useState("");

  const orderedSubscriptions = useMemo(
    () => [...subscriptions].sort((a, b) => a.name.localeCompare(b.name)),
    [subscriptions],
  );

  useEffect(() => {
    if (!orderedSubscriptions.length) {
      setSelectedId("");
      return;
    }
    if (!orderedSubscriptions.some((item) => item.id === selectedId)) {
      setSelectedId(orderedSubscriptions[0]!.id);
    }
  }, [orderedSubscriptions, selectedId]);

  const selectedSubscription = orderedSubscriptions.find((item) => item.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedSubscription) {
      setPrices([]);
      setLoadedFor("");
      setError("");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setPrices([]);
    setRates(null);
    setLoadedFor("");

    Promise.all([
      loadProductPrices(selectedSubscription.name, controller.signal),
      loadEuroRates(controller.signal).catch(() => null),
    ]).then(([nextPrices, nextRates]) => {
      if (controller.signal.aborted) return;
      setPrices(nextPrices);
      setRates(nextRates);
      setLoadedFor(selectedSubscription.id);
    }).catch((cause) => {
      if (controller.signal.aborted) return;
      setError(cause instanceof Error
        ? cause.message
        : "Les tarifs internationaux n'ont pas pu être chargés.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [selectedSubscription?.id, selectedSubscription?.name]);

  const periodPrices = useMemo(
    () => prices.filter((price) => price.period === period),
    [prices, period],
  );

  const plans = useMemo(
    () => [...new Set(periodPrices.map((price) => price.plan))].sort((a, b) => a.localeCompare(b)),
    [periodPrices],
  );

  useEffect(() => {
    setSelectedPlan((current) => plans.includes(current) ? current : plans[0] ?? "");
  }, [plans]);

  const platforms = useMemo(
    () => [...new Set(periodPrices.filter((price) => !selectedPlan || price.plan === selectedPlan).map((price) => price.platform))]
      .sort((a, b) => a.localeCompare(b)),
    [periodPrices, selectedPlan],
  );

  useEffect(() => {
    setSelectedPlatform((current) => platforms.includes(current) ? current : platforms[0] ?? "");
  }, [platforms]);

  const exactPrices = useMemo(() => {
    if (!selectedPlan || !selectedPlatform) return [];
    const newestByCountry = new Map<string, InternationalPrice>();
    for (const price of periodPrices) {
      if (price.plan !== selectedPlan || price.platform !== selectedPlatform) continue;
      const existing = newestByCountry.get(price.countryCode);
      if (!existing || new Date(price.checkedAt).getTime() > new Date(existing.checkedAt).getTime()) {
        newestByCountry.set(price.countryCode, price);
      }
    }
    return [...newestByCountry.values()];
  }, [periodPrices, selectedPlan, selectedPlatform]);

  const france = exactPrices.find((price) => price.countryCode === "FR") ?? null;
  const franceEUR = france ? euroAmount(france, rates) : null;

  const rankedPrices = useMemo(() => exactPrices
    .map((price) => ({ price, eur: euroAmount(price, rates) }))
    .filter((item): item is { price: InternationalPrice; eur: number } => item.eur !== null)
    .sort((a, b) => a.eur - b.eur),
  [exactPrices, rates]);

  const cheapest = rankedPrices[0] ?? null;
  const mostExpensive = rankedPrices[rankedPrices.length - 1] ?? null;
  const averageEUR = rankedPrices.length
    ? rankedPrices.reduce((sum, item) => sum + item.eur, 0) / rankedPrices.length
    : null;
  const theoreticalSavings = franceEUR !== null && cheapest
    ? Math.max(0, franceEUR - cheapest.eur)
    : null;
  const savingsPercent = franceEUR && cheapest
    ? Math.max(0, (1 - cheapest.eur / franceEUR) * 100)
    : null;

  const visibleRows = useMemo(() => {
    const query = countryQuery.trim().toLocaleLowerCase();
    const source = exactOnly
      ? exactPrices
      : periodPrices;
    return source
      .filter((price) => !query ||
        price.countryName.toLocaleLowerCase().includes(query) ||
        price.countryCode.toLocaleLowerCase().includes(query))
      .map((price) => ({ price, eur: euroAmount(price, rates), exact: price.plan === selectedPlan && price.platform === selectedPlatform }))
      .sort((a, b) => {
        if (a.eur === null && b.eur === null) return a.price.countryName.localeCompare(b.price.countryName);
        if (a.eur === null) return 1;
        if (b.eur === null) return -1;
        return a.eur - b.eur;
      });
  }, [exactOnly, exactPrices, periodPrices, countryQuery, rates, selectedPlan, selectedPlatform]);

  const priceLink = SUBPRICED_PRODUCT + "/" + serviceSlug(selectedSubscription?.name ?? "");
  const periodLabel = period === "month" ? "mois" : "an";

  return (
    <section className="pt-panel overflow-hidden rounded-[21px] border border-white/80 bg-white/70 shadow-[0_12px_34px_-28px_rgba(0,0,0,.3)] backdrop-blur-xl">
      <div className="flex flex-col gap-3 border-b border-[#171717]/[.07] px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Globe2 className="size-4 text-[#987900]" aria-hidden="true" />
              <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8b7100]">International</p>
            </div>
            <h2 className="mt-1 text-[16px] font-semibold tracking-[-.02em] text-ink">Comparaison internationale</h2>
            <p className="mt-1 max-w-[650px] text-[11px] leading-5 text-ink-3">
              Compare uniquement la même formule, la même plateforme et la même durée de facturation entre les pays.
            </p>
          </div>
          <a
            href="https://www.subpriced.com/fr/api-docs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#171717]/10 bg-white/70 px-3 text-[10px] font-semibold text-ink-2 transition hover:bg-[#f3f3f3]"
          >
            Source API <ExternalLink size={11} aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <label className="block space-y-1">
            <span className="text-[10px] font-semibold text-ink-2">Abonnement suivi</span>
            <select
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              disabled={!orderedSubscriptions.length}
              className="h-10 w-full rounded-[10px] border border-[#171717]/10 bg-white px-3 text-[12px] text-ink outline-none focus:border-[#b18c00]"
            >
              {orderedSubscriptions.map((subscription) => (
                <option key={subscription.id} value={subscription.id}>{subscription.name}</option>
              ))}
            </select>
          </label>
          <div className="block space-y-1">
            <span className="text-[10px] font-semibold text-ink-2">Période de facturation</span>
            <div className="flex h-10 rounded-[10px] bg-[#f3f3f3] p-1">
              {(["month", "year"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPeriod(value)}
                  aria-pressed={period === value}
                  className={"flex-1 rounded-[8px] px-3 text-[11px] font-semibold transition " +
                    (period === value ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink")}
                >
                  {value === "month" ? "Mensuel" : "Annuel"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {plans.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-ink-2">Formule</span>
              <select
                value={selectedPlan}
                onChange={(event) => setSelectedPlan(event.target.value)}
                className="h-9 w-full rounded-[10px] border border-[#171717]/10 bg-white px-3 text-[11px] text-ink outline-none"
              >
                {plans.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-ink-2">Plateforme d'achat</span>
              <select
                value={selectedPlatform}
                onChange={(event) => setSelectedPlatform(event.target.value)}
                className="h-9 w-full rounded-[10px] border border-[#171717]/10 bg-white px-3 text-[11px] text-ink outline-none"
              >
                {platforms.map((platform) => <option key={platform} value={platform}>{platform}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {orderedSubscriptions.length === 0 ? (
          <div className="rounded-[13px] border border-dashed border-[#171717]/15 px-4 py-8 text-center">
            <Globe2 className="mx-auto size-6 text-ink-3" />
            <p className="mt-2 text-[12px] font-semibold text-ink">Aucun abonnement à comparer</p>
            <p className="mt-1 text-[10px] text-ink-3">Ajoute d'abord un abonnement suivi dans Banana Sub.</p>
          </div>
        ) : loading ? (
          <div className="flex items-center gap-2 rounded-[12px] bg-[#f3f3f3] px-3 py-4 text-[11px] text-ink-2">
            <RefreshCw className="size-4 animate-spin" /> Récupération des tarifs vérifiés…
          </div>
        ) : error ? (
          <div className="rounded-[12px] border border-dashed border-[#171717]/15 px-4 py-5">
            <p className="text-[12px] font-semibold text-ink">Données indisponibles</p>
            <p className="mt-1 text-[11px] leading-5 text-ink-3">
              Aucun tarif vérifiable n'a pu être chargé pour {selectedSubscription?.name ?? "cet abonnement"}. Aucun prix n'est estimé ou remplacé par une valeur fictive.
            </p>
            <p className="mt-2 text-[10px] text-ink-3">{error}</p>
            <a href={priceLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-ink underline">
              Vérifier la fiche Subpriced <ExternalLink size={10} />
            </a>
          </div>
        ) : loadedFor !== selectedId ? (
          <div className="rounded-[12px] bg-[#f3f3f3] px-3 py-4 text-[11px] text-ink-2">Préparation de la comparaison…</div>
        ) : plans.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#171717]/15 px-4 py-6 text-center">
            <p className="text-[12px] font-semibold text-ink">Données indisponibles</p>
            <p className="mt-1 text-[10px] text-ink-3">
              Subpriced ne fournit pas de prix vérifiables pour cette formule et cette période.
            </p>
          </div>
        ) : exactPrices.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#171717]/15 px-4 py-6 text-center text-[11px] text-ink-3">
            Données indisponibles pour cette combinaison de formule, plateforme et durée.
          </div>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-[12px] bg-[#f3f3f3] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-3">Moins cher</p>
                <p className="mt-1 truncate text-[13px] font-semibold text-ink">{cheapest ? cheapest.price.flag + " " + cheapest.price.countryName : "—"}</p>
                <p className="mt-0.5 text-[10px] text-ink-2">{cheapest ? money(cheapest.eur, "EUR") : "Données indisponibles"}</p>
              </div>
              <div className="rounded-[12px] bg-[#f3f3f3] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-3">Plus cher</p>
                <p className="mt-1 truncate text-[13px] font-semibold text-ink">{mostExpensive ? mostExpensive.price.flag + " " + mostExpensive.price.countryName : "—"}</p>
                <p className="mt-0.5 text-[10px] text-ink-2">{mostExpensive ? money(mostExpensive.eur, "EUR") : "Données indisponibles"}</p>
              </div>
              <div className="rounded-[12px] bg-[#f3f3f3] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-3">Moyenne</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{averageEUR !== null ? money(averageEUR, "EUR") : "—"}</p>
                <p className="mt-0.5 text-[10px] text-ink-2">Pays comparables</p>
              </div>
              <div className="rounded-[12px] bg-[#fff7df] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-[#876500]">Économie vs France</p>
                <p className="mt-1 text-[13px] font-semibold text-[#6f5600]">{theoreticalSavings !== null ? money(theoreticalSavings, "EUR") : "—"}</p>
                <p className="mt-0.5 text-[10px] text-[#876500]">
                  {savingsPercent !== null ? savingsPercent.toFixed(1) + "% moins cher" : "Référence française indisponible"}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#f3f3f3] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-3">Pays vérifiés</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{exactPrices.length}</p>
                <p className="mt-0.5 text-[10px] text-ink-2">Avec source et date</p>
              </div>
            </div>

            {france && franceEUR !== null && cheapest && savingsPercent !== null && savingsPercent > 0 && (
              <p className="rounded-[11px] border border-[#e7d79a] bg-[#fffaf0] px-3 py-2.5 text-[11px] leading-5 text-[#6f5600]">
                {cheapest.price.countryName} est actuellement {savingsPercent.toFixed(1)}% moins cher que la France pour {selectedPlan}, sur la même plateforme et la même période.
              </p>
            )}

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-ink">Classement des pays</p>
                <p className="mt-0.5 text-[10px] text-ink-3">
                  {exactPrices.length} pays avec un tarif vérifié · prix {period === "month" ? "mensuels" : "annuels"}
                </p>
              </div>
              <label className="relative block w-full sm:w-[210px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-3" />
                <input
                  value={countryQuery}
                  onChange={(event) => setCountryQuery(event.target.value)}
                  placeholder="Rechercher un pays"
                  aria-label="Rechercher un pays"
                  className="h-9 w-full rounded-[10px] border border-[#171717]/10 bg-white pl-9 pr-3 text-[11px] text-ink outline-none focus:border-[#b18c00]"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-[10px] text-ink-2">
              <input
                type="checkbox"
                checked={exactOnly}
                onChange={(event) => setExactOnly(event.target.checked)}
                className="size-3.5 rounded border-[#171717]/20 accent-[#d5ad00]"
              />
              Afficher uniquement la même formule et la même plateforme
            </label>
            {!exactOnly && (
              <p className="rounded-[10px] bg-[#f3f3f3] px-3 py-2 text-[10px] leading-4 text-ink-3">
                Les autres formules sont visibles à titre informatif. Elles ne sont pas incluses dans les statistiques ni dans les écarts avec la France.
              </p>
            )}

            {visibleRows.length === 0 ? (
              <p className="rounded-[10px] bg-[#f3f3f3] px-3 py-6 text-center text-[11px] text-ink-3">Aucun pays ne correspond à cette recherche.</p>
            ) : (
              <div className="overflow-x-auto rounded-[12px] border border-[#171717]/[.08]">
                <table className="w-full min-w-[690px] border-collapse text-left">
                  <thead className="bg-[#f3f3f3]">
                    <tr className="text-[9px] font-semibold uppercase tracking-wide text-ink-3">
                      <th className="px-3 py-2.5">Pays</th>
                      <th className="px-3 py-2.5">Prix local / {periodLabel}</th>
                      <th className="px-3 py-2.5">Équivalent EUR</th>
                      <th className="px-3 py-2.5">Écart vs France</th>
                      <th className="px-3 py-2.5">Taxes</th>
                      <th className="px-3 py-2.5">Vérifié le</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#171717]/[.07]">
                    {visibleRows.map(({ price, eur, exact }) => {
                      const isCheapest = exact && cheapest?.price.countryCode === price.countryCode &&
                        cheapest.price.plan === price.plan && cheapest.price.platform === price.platform;
                      const difference = exact && eur !== null && franceEUR !== null
                        ? percentDifference(eur, franceEUR)
                        : null;
                      const verification = verificationState(price.checkedAt);
                      return (
                        <tr key={price.countryCode + price.plan + price.platform + price.checkedAt} className={isCheapest ? "bg-[#fffaf0]" : "bg-white/50"}>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-[17px]" aria-hidden="true">{price.flag}</span>
                              <div>
                                <p className="flex items-center gap-1 text-[11px] font-semibold text-ink">
                                  {isCheapest && eur !== null ? <Trophy className="size-3 text-[#a47b00]" /> : null}
                                  {price.countryName}
                                </p>
                                <p className="text-[9px] text-ink-3">{price.countryCode}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-[11px] font-medium tabular-nums text-ink">
                            {money(price.localAmount, price.currency)}
                          </td>
                          <td className="px-3 py-3 text-[11px] font-semibold tabular-nums text-ink">
                            {eur !== null ? money(eur, "EUR") : "Données indisponibles"}
                            {eur !== null && price.currency !== "EUR" && rates?.dates[price.currency] && (
                              <p className="text-[9px] font-normal text-ink-3">Taux du {shortDate(rates.dates[price.currency]!)}</p>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {difference === null ? (
                              <span className="text-[10px] text-ink-3">{exact ? "Référence France indisponible" : "Formule différente"}</span>
                            ) : Math.abs(difference) < 0.05 ? (
                              <span className="text-[10px] font-medium text-ink-2">Référence</span>
                            ) : (
                              <span className={"inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums " + (difference < 0 ? "text-[#486a37]" : "text-[#8b5a24]")}>
                                {difference < 0 ? <ArrowDownRight className="size-3" /> : <ArrowUpRight className="size-3" />}
                                {difference > 0 ? "+" : ""}{difference.toFixed(1)}%
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-[10px] text-ink-2">
                            {price.taxIncluded === null ? "Non précisé" : price.taxIncluded ? "Incluses" : "Non incluses"}
                          </td>
                          <td className="px-3 py-3">
                            <a href={price.sourceUrl} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 text-[10px] text-ink-2 underline decoration-[#171717]/20 underline-offset-2 hover:text-ink">
                              {shortDate(price.checkedAt)}
                              <ExternalLink className="size-2.5 opacity-60 group-hover:opacity-100" />
                            </a>
                            <span className={"mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-semibold " + verification.tone}>
                              {verification.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <div className="flex items-start gap-2 rounded-[11px] bg-[#f3f3f3] px-3 py-3 text-[10px] leading-5 text-ink-3">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <p>
            Les tarifs internationaux ne garantissent pas qu'une souscription soit possible depuis un autre pays. Certains services imposent une résidence, un compte ou un moyen de paiement local. Respecte les conditions du fournisseur : cette comparaison n'est pas une méthode de contournement.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#171717]/[.07] pt-3 text-[9px] text-ink-3">
          <span>
            Source principale : <a className="underline" href="https://www.subpriced.com/fr/products" target="_blank" rel="noreferrer">Subpriced</a> · Données OpenTheRank, CC BY 4.0.
          </span>
          <span>
            Taux de change de référence : <a className="underline" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a>.
          </span>
        </div>
      </div>
    </section>
  );
}
