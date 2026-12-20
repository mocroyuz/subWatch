import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Search, X } from "lucide-react";
import { SubscriptionLogo } from "./subscriptionLogos";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
}

const SERVICES = [
  { name: "Netflix", category: "Streaming" },
  { name: "Spotify", category: "Musique" },
  { name: "Deezer", category: "Musique" },
  { name: "YouTube Premium", category: "Streaming" },
  { name: "Disney+", category: "Streaming" },
  { name: "Amazon Prime", category: "Streaming" },
  { name: "iCloud+", category: "Stockage" },
  { name: "ChatGPT Plus", category: "IA" },
  { name: "Claude Pro", category: "IA" },
  { name: "Adobe Creative Cloud", category: "Création" },
  { name: "Xbox Game Pass", category: "Gaming" },
  { name: "PlayStation Plus", category: "Gaming" },
  { name: "Dropbox", category: "Stockage" },
  { name: "Notion", category: "Productivité" },
  { name: "Audible", category: "Livres audio" },
  { name: "Fitness Park", category: "Sport" },
  { name: "Basic-Fit", category: "Sport" },
  { name: "Keepcool", category: "Sport" },
] as const;

const CURRENCIES = [
  { code: "EUR", label: "Euro (€)", symbol: "€" },
  { code: "USD", label: "Dollar ($)", symbol: "$" },
  { code: "GBP", label: "Livre (£)", symbol: "£" },
  { code: "CHF", label: "Franc suisse", symbol: "CHF" },
  { code: "CAD", label: "Dollar canadien", symbol: "CA$" },
];

type SavedSubscription = { name: string; amount: number; currency: string; note: string; frequency: "monthly" };
type Step = "service" | "price" | "note" | "saved";

const stepIndex: Record<Step, number> = { service: 0, price: 1, note: 2, saved: 3 };
const slideVariants = {
  initial: { opacity: 0, x: 18, filter: "blur(3px)" },
  animate: { opacity: 1, x: 0, filter: "blur(0px)" },
  exit: { opacity: 0, x: -14, filter: "blur(2px)" },
};

export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>("service");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [savedCount, setSavedCount] = useState(0);

  const selectedService = SERVICES.find((service) => service.name === selected);
  const currencyInfo = CURRENCIES.find((item) => item.code === currency) ?? CURRENCIES[0];
  const filtered = useMemo(() => SERVICES.filter((service) =>
    service.name.toLowerCase().includes(query.trim().toLowerCase()) ||
    service.category.toLowerCase().includes(query.trim().toLowerCase())
  ), [query]);

  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (!open) return;
    setStep("service");
    setQuery("");
    setSelected(null);
    setAmount("");
    setCurrency("EUR");
    setNote("");
    setError("");
    panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const save = () => {
    const value = Number(amount.replace(",", "."));
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Saisis un montant supérieur à 0.");
      setStep("price");
      return;
    }
    if (!selected) return;

    const entry: SavedSubscription = {
      name: selected,
      amount: value,
      currency,
      note: note.trim(),
      frequency: "monthly",
    };

    try {
      const current = JSON.parse(window.localStorage.getItem("subwatch-subscriptions") || "[]") as SavedSubscription[];
      const next = [...current.filter((item) => item.name !== selected), entry];
      window.localStorage.setItem("subwatch-subscriptions", JSON.stringify(next));
      setSavedCount(next.length);
    } catch {
      setSavedCount((count) => count + 1);
    }
    setStep("saved");
  };

  const startAnother = () => {
    setStep("service");
    setSelected(null);
    setAmount("");
    setNote("");
    setQuery("");
    setError("");
  };

  const currentStep = stepIndex[step];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-5">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label="Fermer"
            onClick={close}
            className="absolute inset-0 cursor-default bg-black/35 backdrop-blur-[5px] [.cb[data-theme=dark]_&]:bg-black/65"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Ajouter un abonnement"
            tabIndex={-1}
            className="relative flex max-h-[min(790px,calc(100dvh-24px))] min-h-[min(650px,calc(100dvh-24px))] w-full max-w-[840px] flex-col overflow-hidden rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_30px_100px_rgba(0,0,0,.24)] outline-none sm:rounded-[24px]"
            initial={{ opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.2, 0.75, 0.25, 1] }}
          >
            <header className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-[var(--cb-well)] text-[var(--cb-text)]">
                  <span className="text-[17px] font-black tracking-[-.08em]">s.</span>
                </div>
                <div>
                  <p className="text-[12px] font-bold tracking-[-.01em]">Nouvel abonnement</p>
                  <p className="mt-0.5 text-[10px] text-[var(--cb-faint)]">Ajoute une dépense récurrente</p>
                </div>
              </div>
              <button type="button" onClick={close} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]">
                <X size={17} />
              </button>
            </header>

            <div className="grid min-h-0 flex-1 md:grid-cols-[218px_minmax(0,1fr)]">
              <aside className="hidden border-r border-[var(--cb-line)] bg-[var(--cb-well)]/45 px-5 py-7 md:block">
                <p className="mb-6 text-[9px] font-bold uppercase tracking-[.18em] text-[var(--cb-faint)]">Configuration</p>
                <ol className="space-y-5">
                  {[
                    ["Service", "Choisir l'abonnement"],
                    ["Tarif", "Prix et devise"],
                    ["Note", "Un détail en plus"],
                  ].map(([label, description], index) => {
                    const active = currentStep === index;
                    const complete = currentStep > index;
                    return (
                      <li key={label} className="flex items-start gap-3">
                        <span className={`grid h-7 w-7 flex-none place-items-center rounded-full border text-[10px] font-bold transition-colors ${complete ? "border-[var(--cb-text)] bg-[var(--cb-text)] text-[var(--cb-float)]" : active ? "border-[var(--cb-text)] text-[var(--cb-text)]" : "border-[var(--cb-line-2)] text-[var(--cb-faint)]"}`}>
                          {complete ? <Check size={13} /> : `0${index + 1}`}
                        </span>
                        <span className="pt-0.5">
                          <span className={`block text-[11px] font-bold ${active ? "text-[var(--cb-text)]" : "text-[var(--cb-muted)]"}`}>{label}</span>
                          <span className="mt-1 block text-[9px] text-[var(--cb-faint)]">{description}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-10 border-t border-[var(--cb-line)] pt-4">
                  <p className="text-[10px] leading-relaxed text-[var(--cb-faint)]">Tu pourras modifier ces informations plus tard.</p>
                </div>
              </aside>

              <main className="flex min-h-0 flex-col">
                <div className="flex items-center justify-between px-5 pt-5 md:px-8 md:pt-7">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[.17em] text-[var(--cb-faint)]">
                      {step === "service" ? "01 — Sélection" : step === "price" ? "02 — Facturation" : step === "note" ? "03 — Note" : "Terminé"}
                    </p>
                    <h2 className="mt-1.5 text-[21px] font-semibold tracking-[-.045em] sm:text-[25px]">
                      {step === "service" ? "Quel abonnement suis-tu ?" : step === "price" ? "Combien te coûte-t-il ?" : step === "note" ? "Ajouter une note ?" : "C'est ajouté."}
                    </h2>
                    <p className="mt-1 text-[11px] text-[var(--cb-muted)]">
                      {step === "service" ? "Sélectionne un service dans la liste." : step === "price" ? "Indique le montant prélevé chaque mois." : step === "note" ? "Garde une information utile à portée de main." : "Ton abonnement est enregistré sur cet appareil."}
                    </p>
                  </div>
                  {step !== "saved" && <span className="ml-3 hidden rounded-full border border-[var(--cb-line)] px-3 py-1.5 text-[9px] font-semibold text-[var(--cb-muted)] sm:inline-flex">{currentStep + 1} / 3</span>}
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-8 md:py-6">
                  <AnimatePresence mode="wait" initial={false}>
                    {step === "service" && (
                      <motion.section key="service" variants={slideVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.19, ease: "easeOut" }}>
                        <label className="mb-4 flex h-10 items-center gap-2.5 border-b border-[var(--cb-line-2)] focus-within:border-[var(--cb-text)]">
                          <Search size={15} className="text-[var(--cb-faint)]" />
                          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un service" className="h-full min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--cb-faint)]" />
                          {query && <button type="button" onClick={() => setQuery("")} className="text-[10px] text-[var(--cb-muted)] hover:text-[var(--cb-text)]">Effacer</button>}
                        </label>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                          {filtered.map((service, index) => (
                            <motion.button
                              key={service.name}
                              type="button"
                              onClick={() => { setSelected(service.name); setStep("price"); setError(""); }}
                              initial={{ opacity: 0, y: 7 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(index * 0.018, 0.22), duration: 0.2 }}
                              className="group flex min-h-[67px] items-center gap-3 border-b border-[var(--cb-line)] px-1.5 py-2 text-left transition-colors hover:bg-[var(--cb-well)]/70"
                            >
                              <SubscriptionLogo name={service.name} className="h-10 w-10 rounded-[11px]" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[11px] font-semibold">{service.name}</span>
                                <span className="mt-1 block text-[9px] text-[var(--cb-faint)]">{service.category}</span>
                              </span>
                              <ArrowRight size={13} className="mr-1 text-[var(--cb-faint)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                            </motion.button>
                          ))}
                        </div>
                        {filtered.length === 0 && <p className="py-12 text-center text-xs text-[var(--cb-muted)]">Aucun service ne correspond à cette recherche.</p>}
                      </motion.section>
                    )}

                    {step === "price" && selectedService && (
                      <motion.section key="price" variants={slideVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.19, ease: "easeOut" }} className="mx-auto max-w-[480px]">
                        <div className="mb-8 flex items-center gap-3 border-b border-[var(--cb-line)] pb-5">
                          <SubscriptionLogo name={selectedService.name} className="h-12 w-12" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold">{selectedService.name}</p>
                            <p className="mt-1 text-[10px] text-[var(--cb-muted)]">{selectedService.category}</p>
                          </div>
                          <button type="button" onClick={() => setStep("service")} className="ml-auto text-[10px] font-semibold text-[var(--cb-muted)] underline-offset-4 hover:text-[var(--cb-text)] hover:underline">Modifier</button>
                        </div>
                        <label htmlFor="subwatch-monthly-price" className="mb-2 block text-[11px] font-semibold">Montant mensuel</label>
                        <div className="flex items-center border-b-2 border-[var(--cb-line-2)] pb-2 focus-within:border-[var(--cb-text)]">
                          <input id="subwatch-monthly-price" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); const value = Number(amount.replace(",", ".")); if (Number.isFinite(value) && value > 0) setStep("note"); else setError("Saisis un montant supérieur à 0."); } }} placeholder="0,00" className="w-full min-w-0 bg-transparent text-[38px] font-semibold tracking-[-.06em] outline-none placeholder:text-[var(--cb-faint)]" />
                          <div className="relative ml-3 flex-none">
                            <select value={currency} onChange={(event) => setCurrency(event.target.value)} aria-label="Devise" className="h-10 appearance-none bg-transparent pl-2 pr-7 text-[11px] font-semibold outline-none">
                              {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{item.symbol} {item.code}</option>)}
                            </select>
                            <ChevronDown size={13} className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[var(--cb-faint)]" />
                          </div>
                        </div>
                        <p className="mt-3 text-[10px] text-[var(--cb-faint)]">Le montant sera suivi comme une dépense mensuelle.</p>
                        {error && <p role="alert" className="mt-3 text-[11px] font-medium text-[var(--cb-down)]">{error}</p>}
                      </motion.section>
                    )}

                    {step === "note" && selectedService && (
                      <motion.section key="note" variants={slideVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.19, ease: "easeOut" }} className="mx-auto max-w-[480px]">
                        <div className="mb-8 flex items-center gap-3 border-b border-[var(--cb-line)] pb-5">
                          <SubscriptionLogo name={selectedService.name} className="h-12 w-12" />
                          <div className="min-w-0"><p className="truncate text-[13px] font-semibold">{selectedService.name}</p><p className="mt-1 text-[10px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} / mois</p></div>
                        </div>
                        <label htmlFor="subwatch-sub-note" className="mb-2 block text-[11px] font-semibold">Note personnelle <span className="font-normal text-[var(--cb-faint)]">— facultatif</span></label>
                        <textarea id="subwatch-sub-note" value={note} onChange={(event) => setNote(event.target.value)} rows={5} maxLength={240} placeholder="Ex. Offre partagée, tarif étudiant, date de renouvellement…" className="w-full resize-none border border-[var(--cb-line-2)] bg-[var(--cb-well)]/45 px-4 py-3 text-[12px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]" />
                        <p className="mt-2 text-right text-[9px] text-[var(--cb-faint)]">{note.length} / 240</p>
                      </motion.section>
                    )}

                    {step === "saved" && selectedService && (
                      <motion.section key="saved" variants={slideVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.22 }} className="flex min-h-[330px] flex-col items-center justify-center text-center">
                        <div className="relative mb-5">
                          <SubscriptionLogo name={selectedService.name} className="h-[66px] w-[66px] rounded-[18px]" />
                          <span className="absolute -bottom-2 -right-2 grid h-7 w-7 place-items-center rounded-full border-[3px] border-[var(--cb-float)] bg-[var(--cb-text)] text-[var(--cb-float)]"><Check size={12} strokeWidth={3} /></span>
                        </div>
                        <h3 className="text-[20px] font-semibold tracking-[-.04em]">{selectedService.name} ajouté</h3>
                        <p className="mt-2 text-[12px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} / mois</p>
                        {note && <p className="mt-4 max-w-sm border-l-2 border-[var(--cb-line-2)] px-3 py-1.5 text-left text-[11px] text-[var(--cb-muted)]">{note}</p>}
                        <p className="mt-6 text-[9px] text-[var(--cb-faint)]">{savedCount} abonnement{savedCount > 1 ? "s" : ""} enregistré{savedCount > 1 ? "s" : ""} sur cet appareil.</p>
                      </motion.section>
                    )}
                  </AnimatePresence>
                </div>

                {step !== "service" && step !== "saved" && (
                  <footer className="flex items-center justify-between border-t border-[var(--cb-line)] px-5 py-4 md:px-8">
                    <button type="button" onClick={() => { setError(""); setStep(step === "note" ? "price" : "service"); }} className="inline-flex h-9 items-center gap-2 text-[10px] font-semibold text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)]">
                      <ArrowLeft size={13} /> Retour
                    </button>
                    <button type="button" onClick={() => { if (step === "price") { const value = Number(amount.replace(",", ".")); if (!amount.trim() || !Number.isFinite(value) || value <= 0) { setError("Saisis un montant supérieur à 0."); return; } setError(""); setStep("note"); } else save(); }} className="inline-flex h-10 items-center gap-2 bg-[var(--cb-pill)] px-5 text-[10px] font-bold text-[var(--cb-on-pill)] transition-transform hover:translate-x-0.5 active:scale-[.98]">
                      {step === "price" ? "Continuer" : "Enregistrer"} <ArrowRight size={14} />
                    </button>
                  </footer>
                )}
                {step === "saved" && (
                  <footer className="flex items-center justify-between gap-3 border-t border-[var(--cb-line)] px-5 py-4 md:px-8">
                    <button type="button" onClick={startAnother} className="h-10 px-3 text-[10px] font-semibold text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)]">Ajouter un autre</button>
                    <button type="button" onClick={close} className="inline-flex h-10 items-center gap-2 bg-[var(--cb-pill)] px-5 text-[10px] font-bold text-[var(--cb-on-pill)]">Terminer <Check size={14} /></button>
                  </footer>
                )}
              </main>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
