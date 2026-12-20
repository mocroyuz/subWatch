import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Search, X } from "lucide-react";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SERVICES = [
  ["Netflix", "Streaming", "N"], ["Spotify", "Musique", "S"], ["Deezer", "Musique", "D"],
  ["YouTube Premium", "Streaming", "Y"], ["Disney+", "Streaming", "D+"], ["Amazon Prime", "Streaming", "a"],
  ["iCloud+", "Stockage", "☁"], ["ChatGPT Plus", "IA", "AI"], ["Claude Pro", "IA", "C"],
  ["Adobe Creative Cloud", "Création", "A"], ["Xbox Game Pass", "Gaming", "X"], ["PlayStation Plus", "Gaming", "PS"],
  ["Dropbox", "Stockage", "D"], ["Notion", "Productivité", "N"], ["Audible", "Livres audio", "a"],
  ["Fitness Park", "Sport", "FP"], ["Basic-Fit", "Sport", "B"], ["Keepcool", "Sport", "K"],
] as const;
const CURRENCIES = [{ code: "EUR", symbol: "€" }, { code: "USD", symbol: "$" }, { code: "GBP", symbol: "£" }, { code: "CHF", symbol: "CHF" }, { code: "CAD", symbol: "CA$" }];
type SavedSubscription = { name: string; amount: number; currency: string; note: string; frequency: "monthly" };

export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<"service" | "details" | "saved">("service");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<SavedSubscription[]>([]);
  const selectedService = SERVICES.find(([name]) => name === selected);
  const currencySymbol = CURRENCIES.find((item) => item.code === currency)?.symbol ?? "€";
  const filtered = useMemo(() => SERVICES.filter(([name, category]) => name.toLowerCase().includes(query.trim().toLowerCase()) || category.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const close = useCallback(() => { onClose(); triggerRef.current?.focus(); }, [onClose, triggerRef]);

  useEffect(() => {
    if (!open) return;
    setStep("service"); setQuery(""); setSelected(null); setAmount(""); setCurrency("EUR"); setNote(""); setError("");
    panel.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); close(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const save = () => {
    const value = Number(amount.replace(",", "."));
    if (!amount.trim() || Number.isNaN(value) || !Number.isFinite(value) || value <= 0) { setError("Indique un montant mensuel valide."); return; }
    if (!selected) return;
    const entry: SavedSubscription = { name: selected, amount: value, currency, note: note.trim(), frequency: "monthly" };
    try {
      const current = JSON.parse(window.localStorage.getItem("subwatch-subscriptions") || "[]") as SavedSubscription[];
      const next = [...current.filter((item) => item.name !== selected), entry];
      window.localStorage.setItem("subwatch-subscriptions", JSON.stringify(next));
      setSaved(next);
    } catch { setSaved((current) => [...current.filter((item) => item.name !== selected), entry]); }
    setStep("saved");
  };
  const another = () => { setStep("service"); setSelected(null); setAmount(""); setNote(""); setQuery(""); setError(""); };

  return <AnimatePresence>{open && <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-5">
    <motion.button type="button" tabIndex={-1} aria-label="Fermer" onClick={close} className="absolute inset-0 cursor-default bg-[rgba(14,24,32,.34)] backdrop-blur-[7px] [.cb[data-theme=dark]_&]:bg-black/65" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }} />
    <motion.div ref={panel} role="dialog" aria-modal="true" aria-label="Ajouter un abonnement" tabIndex={-1} className="relative flex max-h-[min(820px,calc(100dvh-24px))] min-h-[min(640px,calc(100dvh-24px))] w-full max-w-[760px] flex-col overflow-hidden rounded-[26px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] outline-none sm:rounded-[30px]" initial={{ opacity: 0, y: 20, scale: .965 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .98, transition: { duration: .16 } }} transition={{ duration: .35, ease: EASE }}>
      <div className="flex items-start justify-between border-b border-[var(--cb-line)] px-5 py-5 sm:px-7 sm:py-6">
        <div><div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.13em] text-[var(--cb-faint)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--cb-primary)]" />{step === "service" ? "Étape 1 sur 2" : step === "details" ? "Étape 2 sur 2" : "Abonnement ajouté"}</div>
          <h2 className="text-[23px] font-bold tracking-[-.04em] sm:text-[27px]">{step === "service" ? "Quel abonnement veux-tu ajouter ?" : step === "details" ? "Quelques détails" : "C’est enregistré !"}</h2>
          <p className="mt-1 text-[13px] text-[var(--cb-muted)]">{step === "service" ? "Choisis un service dans la liste pour commencer." : step === "details" ? "Renseigne le prix que tu paies chaque mois." : "Ton abonnement a été ajouté à ta liste."}</p>
        </div>
        <button type="button" onClick={close} aria-label="Fermer" className="grid h-9 w-9 flex-none place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
        {step === "service" && <>
          <label className="mb-4 flex h-11 items-center gap-2.5 rounded-[13px] border border-[var(--cb-line-2)] bg-[var(--cb-well)] px-3.5 focus-within:border-[var(--cb-primary)]"><Search size={16} className="text-[var(--cb-faint)]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un abonnement…" className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[var(--cb-faint)]" /></label>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">{filtered.map(([name, category, mark]) => <button key={name} type="button" onClick={() => { setSelected(name); setStep("details"); setError(""); }} className="group flex min-h-[76px] items-center gap-3 rounded-[15px] border border-[var(--cb-line)] bg-[var(--cb-glass)] px-3 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--cb-line-2)] hover:bg-[var(--cb-glass-2)] hover:shadow-[var(--cb-shadow-lift)]"><span className="grid h-10 w-10 flex-none place-items-center rounded-[12px] bg-[var(--cb-well)] text-[13px] font-extrabold">{mark}</span><span className="min-w-0"><span className="block text-[12.5px] font-bold leading-tight sm:text-[13px]">{name}</span><span className="mt-1 block text-[10.5px] text-[var(--cb-faint)]">{category}</span></span><ArrowRight size={14} className="ml-auto hidden flex-none text-[var(--cb-faint)] group-hover:block" /></button>)}</div>
          {filtered.length === 0 && <p className="py-10 text-center text-sm text-[var(--cb-muted)]">Aucun abonnement trouvé.</p>}
        </>}
        {step === "details" && selectedService && <div className="mx-auto max-w-[510px]">
          <button type="button" onClick={() => setStep("service")} className="mb-5 inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--cb-muted)] hover:text-[var(--cb-text)]"><ArrowLeft size={14} /> Changer de service</button>
          <div className="mb-6 flex items-center gap-3 rounded-[17px] border border-[var(--cb-line)] bg-[var(--cb-glass)] p-3.5"><span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[var(--cb-well)] text-sm font-extrabold">{selectedService[2]}</span><div><div className="font-bold">{selectedService[0]}</div><div className="text-xs text-[var(--cb-muted)]">{selectedService[1]}</div></div><span className="ml-auto rounded-full bg-[var(--cb-primary-soft)] px-3 py-1 text-[10px] font-bold text-[var(--cb-primary-ink)]">Mensuel</span></div>
          <div className="space-y-5">
            <div><label htmlFor="subwatch-monthly-price" className="mb-2 block text-[12px] font-bold">Combien paies-tu par mois ?</label><div className="flex gap-2"><input id="subwatch-monthly-price" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="Ex. 12,99" className="h-[50px] min-w-0 flex-1 rounded-[13px] border border-[var(--cb-line-2)] bg-[var(--cb-glass)] px-4 text-[15px] font-semibold outline-none focus:border-[var(--cb-primary)]" /><div className="relative w-[125px] flex-none"><select value={currency} onChange={(event) => setCurrency(event.target.value)} aria-label="Devise" className="h-[50px] w-full appearance-none rounded-[13px] border border-[var(--cb-line-2)] bg-[var(--cb-glass)] pl-3 pr-8 text-[12px] font-semibold outline-none focus:border-[var(--cb-primary)]">{CURRENCIES.map((item) => <option key={item.code} value={item.code}>{item.symbol} · {item.code}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--cb-faint)]" /></div></div>{error && <p role="alert" className="mt-2 text-xs font-semibold text-[var(--cb-down)]">{error}</p>}</div>
            <div><label htmlFor="subwatch-sub-note" className="mb-2 block text-[12px] font-bold">Ajouter une note <span className="font-medium text-[var(--cb-faint)]">(facultatif)</span></label><textarea id="subwatch-sub-note" value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={240} placeholder="Ex. Offre étudiant, partagé avec la famille…" className="w-full resize-none rounded-[13px] border border-[var(--cb-line-2)] bg-[var(--cb-glass)] px-4 py-3 text-[13px] outline-none placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-primary)]" /><div className="mt-1 text-right text-[10px] text-[var(--cb-faint)]">{note.length}/240</div></div>
          </div>
        </div>}
        {step === "saved" && selectedService && <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center"><span className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-[var(--cb-up-soft)] text-[var(--cb-up)]"><Check size={28} strokeWidth={2.5} /></span><h3 className="text-xl font-bold">{selectedService[0]} ajouté</h3><p className="mt-2 text-sm text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencySymbol} / mois</p>{note && <p className="mt-3 max-w-sm rounded-xl bg-[var(--cb-well)] px-4 py-2.5 text-xs text-[var(--cb-muted)]">{note}</p>}<p className="mt-5 text-xs text-[var(--cb-faint)]">{saved.length} abonnement{saved.length > 1 ? "s" : ""} enregistré{saved.length > 1 ? "s" : ""} sur cet appareil.</p></div>}
      </div>
      {step === "details" && <div className="flex items-center justify-between gap-3 border-t border-[var(--cb-line)] px-5 py-4 sm:px-7"><span className="text-[11px] text-[var(--cb-faint)]">La note est facultative.</span><button type="button" onClick={save} className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--cb-pill)] px-5 text-[12px] font-bold text-[var(--cb-on-pill)] transition-transform hover:scale-[1.02] active:scale-[.98]">Ajouter l’abonnement <ArrowRight size={15} /></button></div>}
      {step === "saved" && <div className="flex flex-col-reverse justify-between gap-2 border-t border-[var(--cb-line)] px-5 py-4 sm:flex-row sm:px-7"><button type="button" onClick={another} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--cb-line-2)] px-5 text-[12px] font-bold hover:bg-[var(--cb-well)]">Ajouter un autre</button><button type="button" onClick={close} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--cb-pill)] px-5 text-[12px] font-bold text-[var(--cb-on-pill)]">Terminer <Check size={15} /></button></div>}
    </motion.div>
  </div>}</AnimatePresence>;
}
