import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, CircleAlert, ExternalLink, Flag, Search, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { supabase } from "../../lib/supabase";
import { listTrackedSubscriptions, updateTrackedSubscriptionStatus } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";

type Channel = "direct" | "apple" | "google-play" | "partner";
type Country = "FR" | "BE" | "CH" | "CA" | "US";
type Step = { title: string; description: string };
type OfficialLink = { label: string; url: string; kind: "manage" | "cancel" | "help" };
type Guide = {
  id: string;
  aliases: string[];
  name: string;
  category: string;
  country: Country;
  verifiedAt: string;
  steps: Record<Channel, Step[]>;
  links: Partial<Record<Channel, OfficialLink[]>>;
  notes: Record<Channel, string[]>;
  outcome: Record<Channel, string>;
};

type GuideData = Pick<Guide, "aliases" | "steps" | "links" | "notes" | "outcome">;
type GuideRow = {
  provider_id: string;
  provider_name: string;
  category: string;
  country: Country;
  verified_at: string;
  guide_data: GuideData;
};
function getGuide(name: string, guides: Guide[]) {
  return guides.find((guide) => guide.aliases.some((alias) => normalize(name).includes(alias)));
}

const CHANNELS: { value: Channel; label: string }[] = [
  { value: "direct", label: "Direct billing" },
  { value: "apple", label: "Apple App Store" },
  { value: "google-play", label: "Google Play" },
  { value: "partner", label: "Operator / partner" },
];
const COUNTRIES: { value: Country; label: string }[] = [
  { value: "FR", label: "France" }, { value: "BE", label: "Belgium" }, { value: "CH", label: "Switzerland" },
  { value: "CA", label: "Canada" }, { value: "US", label: "United States" },
];
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const money = (amount: number, currency: string, language: "en" | "fr") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
const cycleLabel = (frequency: TrackedSubscription["frequency"], language: "en" | "fr") => language === "fr" ? ({ weekly: " / semaine", monthly: " / mois", quarterly: " / trimestre", yearly: " / an", one_time: " paiement unique" })[frequency] : ({ weekly: " / week", monthly: " / month", quarterly: " / quarter", yearly: " / year", one_time: " one-time" })[frequency];
const displayDate = (date: string | null | undefined, language: "en" | "fr") => date ? new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date + "T12:00:00")) : language === "fr" ? "Non renseignée" : "Not set";
const safeOpen = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

export function CancellationAssistantPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => fr ? french : english;
  const channelLabel = (value: Channel) => text(({ direct: "Direct billing", apple: "Apple App Store", "google-play": "Google Play", partner: "Operator / partner" } as const)[value], ({ direct: "Facturation directe", apple: "App Store d’Apple", "google-play": "Google Play", partner: "Opérateur / partenaire" } as const)[value]);
  const [params, setParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [country, setCountry] = useState<Country>("FR");
  const [channel, setChannel] = useState<Channel>("direct");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("broken_link");
  const [reportDetails, setReportDetails] = useState("");
  const [reportState, setReportState] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const selectedId = params.get("subscription");
  const selectedSubscription = subscriptions.find((item) => item.id === selectedId) ?? null;
  const guide = selectedSubscription ? getGuide(selectedSubscription.name, guides) : null;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      listTrackedSubscriptions(),
      supabase.from("cancellation_guides").select("provider_id,provider_name,category,country,verified_at,guide_data").order("provider_name"),
    ])
      .then(([items, result]) => {
        if (result.error) throw result.error;
        if (!alive) return;
        setSubscriptions(items);
        const rows = (result.data ?? []) as GuideRow[];
        setGuides(rows.map((row) => ({
          ...row.guide_data,
          id: row.provider_id,
          name: row.provider_name,
          category: row.category,
          country: row.country,
          verifiedAt: row.verified_at,
        })));
      })
      .catch((error: unknown) => { if (alive) setLoadError(error instanceof Error ? error.message : "Unable to load cancellation guides."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const saved = window.localStorage.getItem(`banana-sub-cancellation-country:${user.id}`);
    if (saved && COUNTRIES.some((item) => item.value === saved)) setCountry(saved as Country);
  }, [user?.id]);

  const availableCount = subscriptions.filter((item) => getGuide(item.name, guides)?.country === country).length;
  const filtered = useMemo(() => subscriptions.filter((item) => {
    const matchesQuery = normalize(item.name).includes(normalize(query));
    const matchesCategory = category === "all" || (getGuide(item.name, guides)?.category ?? "Other") === category;
    return matchesQuery && matchesCategory;
  }), [subscriptions, query, category, guides]);

  function chooseCountry(value: Country) {
    setCountry(value);
    if (user?.id) window.localStorage.setItem(`banana-sub-cancellation-country:${user.id}`, value);
  }

  async function submitReport() {
    if (!guide || !user?.id) return;
    setReportState("");
    const { error } = await supabase.from("cancellation_guide_reports").insert({
      provider_id: guide.id, channel, country, reason: reportReason,
      details: reportDetails.trim() || null, guide_verified_at: guide.verifiedAt,
    });
    if (error) { setReportState("We couldn't send your report. Please try again."); return; }
    setReportState("Thanks — your report has been sent.");
    setReportDetails("");
  }

  async function confirmManuallyCancelled() {
    if (!selectedSubscription) return;
    setSavingStatus(true);
    setStatusMessage("");
    try {
      await updateTrackedSubscriptionStatus(selectedSubscription.id, "cancelled");
      setSubscriptions((current) => current.map((item) => item.id === selectedSubscription.id ? { ...item, status: "cancelled" } : item));
      setConfirmCancel(false);
      setStatusMessage("Marked as cancelled in Banana Sub.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "The status could not be updated.");
    } finally {
      setSavingStatus(false);
    }
  }

  const links = guide?.country === country ? guide.links[channel] ?? [] : [];
  const steps = guide?.country === country ? guide.steps[channel] ?? [] : [];

  return (
    <div className="space-y-6">
      {selectedSubscription ? (
        <div className="space-y-5">
          <button type="button" onClick={() => { setParams({}); setConfirmCancel(false); setStatusMessage(""); }} className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-2 transition hover:text-ink">
            <ArrowLeft className="size-4" /> Back to subscriptions
          </button>
          <PageHeader title="Cancellation guide" description="Follow the official instructions for the way your subscription is billed." />
          <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center gap-4">
              <SubscriptionLogo name={selectedSubscription.name} className="h-14 w-14 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold tracking-tight text-ink">{selectedSubscription.name}</h2>
                <p className="mt-1 text-[12px] text-ink-3">{money(selectedSubscription.amount, selectedSubscription.currency)}{cycleLabel(selectedSubscription.frequency)} · Next renewal: {displayDate(selectedSubscription.nextRenewal)}</p>
              </div>
              {selectedSubscription.status === "cancelled" && <span className="rounded-full bg-[#f2f2f2] px-3 py-1 text-[11px] font-semibold text-[#333333]">Marked cancelled</span>}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="block text-[11px] font-semibold text-ink-2">Country
                <select value={country} onChange={(event) => chooseCountry(event.target.value as Country)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-[13px] text-ink">
                  {COUNTRIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
              <label className="block text-[11px] font-semibold text-ink-2">How did you subscribe?
                <select value={channel} onChange={(event) => setChannel(event.target.value as Channel)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-[13px] text-ink">
                  {CHANNELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
            </div>
          </section>

          {!guide || guide.country !== country ? (
            <section className="rounded-2xl border border-dashed border-line bg-white/70 p-6">
              <div className="flex items-start gap-3"><CircleAlert className="mt-0.5 size-5 text-amber-600" /><div><h3 className="text-sm font-semibold text-ink">No verified guide for this country yet</h3><p className="mt-1 text-[13px] leading-6 text-ink-2">We have not verified a cancellation procedure for {selectedSubscription.name} in {COUNTRIES.find((item) => item.value === country)?.label}. We won't show unverified steps or cancellation links. Switch to France to view the currently verified guide.</p></div></div>
            </section>
          ) : (
            <>
              <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-ink">Cancellation instructions</h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f2f2] px-2.5 py-1 text-[10px] font-semibold text-[#333333]"><ShieldCheck className="size-3.5" /> Official source checked</span>
                </div>
                <ol className="mt-5 space-y-4">
                  {steps.map((step, index) => <li key={step.title} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#171717] text-[10px] font-bold text-white">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0 pt-0.5"><h4 className="text-[13px] font-semibold text-ink">{step.title}</h4><p className="mt-1 text-[12px] leading-6 text-ink-2">{step.description}</p></div></li>)}
                </ol>
              </section>

              <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
                <h3 className="text-sm font-semibold text-ink">Official links</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {links.map((link) => <button key={link.url} type="button" onClick={() => safeOpen(link.url)} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2 text-left transition hover:border-[#777777] hover:bg-[#fafafa]"><span><span className="block text-[12px] font-semibold text-ink">{link.label}</span><span className="text-[10px] text-ink-3">{link.kind === "cancel" ? "Official cancellation" : link.kind === "manage" ? "Account management" : "Official help article"}</span></span><ExternalLink className="size-4 shrink-0 text-ink-3" /></button>)}
                </div>
              </section>

              <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
                <h3 className="text-sm font-semibold text-ink">Important information</h3>
                <ul className="mt-3 space-y-2">{guide.notes[channel].map((note) => <li key={note} className="flex gap-2 text-[12px] leading-6 text-ink-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#666666]" />{note}</li>)}</ul>
                <div className="mt-4 rounded-xl bg-[#f4f4f4] p-3"><p className="text-[11px] font-semibold text-ink">When does access end?</p><p className="mt-1 text-[12px] leading-6 text-ink-2">{guide.outcome[channel]}</p></div>
              </section>

              <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold text-ink">Official sources</h3><span className="text-[10px] text-ink-3">Last checked {guide.verifiedAt}</span></div>
                <ul className="mt-3 space-y-2">{links.filter((item) => item.kind === "help").map((item) => <li key={item.url} className="flex flex-wrap items-center justify-between gap-2 text-[12px]"><span className="text-ink-2">{item.label}</span><a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[#333333] hover:underline">{new URL(item.url).hostname}<ArrowUpRight className="size-3" /></a></li>)}</ul>
                <p className="mt-3 text-[10px] leading-5 text-ink-3">Guides currently verified for France only. Your billing provider may change the correct cancellation path; confirm the billing source on your receipt or account before proceeding.</p>
              </section>

              <section className="rounded-2xl border border-line bg-canvas p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-ink">Have you completed the cancellation?</h3><p className="mt-1 text-[12px] text-ink-2">Opening a link does not cancel the subscription. Only confirm here after the provider has confirmed it.</p></div><button type="button" onClick={() => setConfirmCancel(true)} disabled={selectedSubscription.status === "cancelled"} className="h-10 rounded-xl bg-[#171717] px-4 text-[12px] font-semibold text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-50">I cancelled this subscription</button></div>
                {statusMessage && <p role="status" className="mt-3 text-[12px] text-ink-2">{statusMessage}</p>}
                {confirmCancel && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-[12px] font-semibold text-amber-950">Confirm that the provider has accepted your cancellation and sent a confirmation.</p><div className="mt-3 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setConfirmCancel(false)} className="h-9 rounded-lg px-3 text-[12px] font-medium text-ink-2">Not yet</button><button type="button" disabled={savingStatus} onClick={confirmManuallyCancelled} className="h-9 rounded-lg bg-[#171717] px-3 text-[12px] font-semibold text-white disabled:opacity-60">{savingStatus ? "Saving…" : "Confirm cancellation"}</button></div></div>}
              </section>
            </>
          )}

          <section className="rounded-2xl border border-line bg-white/65 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-[13px] font-semibold text-ink">Found an issue?</h3><p className="mt-1 text-[11px] text-ink-3">Report a broken link or outdated instructions.</p></div><button type="button" onClick={() => setReportOpen((value) => !value)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-[11px] font-semibold text-ink"><Flag className="size-3.5" /> Report guide</button></div>
            {reportOpen && <div className="mt-4 space-y-3"><select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="h-10 w-full rounded-lg border border-line bg-white px-3 text-[12px] text-ink"><option value="broken_link">Broken official link</option><option value="outdated_steps">Outdated instructions</option><option value="other">Other issue</option></select><textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} maxLength={1000} rows={3} placeholder="Optional details…" className="w-full rounded-lg border border-line bg-white p-3 text-[12px] text-ink outline-none focus:border-[#666666]" /><div className="flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-[11px] text-ink-2">{reportState}</p><button type="button" onClick={submitReport} className="h-9 rounded-lg bg-[#171717] px-3 text-[11px] font-semibold text-white">Send report</button></div></div>}
          </section>
        </div>
      ) : (
        <>
          <PageHeader title="Cancellation Assistant" description="Find out exactly how to cancel your subscriptions." action={<div className="rounded-xl border border-line bg-white/70 px-3 py-2 text-right"><p className="text-xl font-semibold tracking-tight text-ink">{availableCount}</p><p className="text-[10px] text-ink-3">verified guides available</p></div>} />
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/65 p-3 sm:flex-row sm:flex-wrap sm:items-center">
            <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a subscription…" className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-[13px] text-ink outline-none focus:border-[#777777]" /></label>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-11 rounded-xl border border-line bg-white px-3 text-[12px] text-ink"><option value="all">All categories</option><option value="Entertainment">Entertainment</option><option value="Other">Other</option></select>
            <select value={country} onChange={(event) => chooseCountry(event.target.value as Country)} className="h-11 rounded-xl border border-line bg-white px-3 text-[12px] text-ink">{COUNTRIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
            <select value={channel} onChange={(event) => setChannel(event.target.value as Channel)} className="h-11 rounded-xl border border-line bg-white px-3 text-[12px] text-ink">{CHANNELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
          </div>

          {loading ? <div className="rounded-2xl border border-line bg-white/65 p-8 text-center text-[13px] text-ink-3">Loading your subscriptions…</div>
            : loadError ? <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-[13px] text-red-800">{loadError}</div>
            : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-line bg-white/65 p-10 text-center"><h2 className="text-sm font-semibold text-ink">No subscriptions found</h2><p className="mt-1 text-[12px] text-ink-3">Add a subscription or try a different search.</p><Link to="/app/subscriptions" className="mt-4 inline-flex text-[12px] font-semibold text-[#333333] hover:underline">View subscriptions</Link></div>
            : <div className="overflow-hidden rounded-2xl border border-line bg-canvas shadow-xs"><div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(115px,.8fr)_minmax(115px,.8fr)_auto] gap-4 border-b border-line bg-white/55 px-5 py-3 text-[10px] font-semibold uppercase tracking-[.12em] text-ink-3 sm:grid"><span>Subscription</span><span>Current price</span><span>Next renewal</span><span>Guide</span></div><div className="divide-y divide-line">{filtered.map((item) => { const itemGuide = getGuide(item.name, guides); const isAvailable = itemGuide?.country === country; return <div key={item.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(115px,.8fr)_minmax(115px,.8fr)_auto] sm:items-center sm:gap-4 sm:px-5"><div className="flex min-w-0 items-center gap-3"><SubscriptionLogo name={item.name} /><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-ink">{item.name}</p><p className="text-[10px] text-ink-3">{itemGuide?.category ?? "Other"} · {item.status === "cancelled" ? "Cancelled" : "Active"}</p></div></div><p className="text-[12px] font-medium text-ink sm:text-[13px]">{money(item.amount, item.currency)}<span className="text-ink-3">{cycleLabel(item.frequency)}</span></p><p className="text-[11px] text-ink-2 sm:text-[12px]">{displayDate(item.nextRenewal)}</p><button type="button" onClick={() => setParams({ subscription: item.id })} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 text-[11px] font-semibold text-ink transition hover:border-[#777777] hover:bg-[#f8f8f8]">{isAvailable ? "View cancellation guide" : "Guide unavailable"}<ArrowUpRight className="size-3.5" /></button></div> })}</div></div>}
          <p className="flex items-start gap-2 text-[10px] leading-5 text-ink-3"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" /> Only procedures checked against official provider sources are displayed. Countries without a verified guide are clearly marked unavailable.</p>
        </>
      )}
    </div>
  );
}
