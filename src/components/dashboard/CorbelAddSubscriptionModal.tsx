import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { SubscriptionLogo } from "./subscriptionLogos";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
}

const SERVICES = [
  "Netflix", "Spotify", "Deezer", "YouTube Premium", "Disney+", "Amazon Prime",
  "iCloud+", "ChatGPT Plus", "Claude Pro", "Adobe Creative Cloud", "Xbox Game Pass",
  "PlayStation Plus", "Dropbox", "Notion", "Audible", "Fitness Park", "Basic-Fit", "Keepcool",
] as const;

const CURRENCIES = [
  { code: "EUR", symbol: "€" }, { code: "USD", symbol: "$" },
  { code: "GBP", symbol: "£" }, { code: "CHF", symbol: "CHF" },
  { code: "CAD", symbol: "CA$" },
];

type SavedSubscription = { name: string; amount: number; currency: string; note: string; frequency: "monthly" };
type Step = "service" | "price" | "note" | "saved";
const stepNumber: Record<Step, number> = { service: 0, price: 1, note: 2, saved: 3 };
const transition = {
  initial: { opacity: 0, y: 12, filter: "blur(3px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(2px)" },
};

export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>("service");
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const currencyInfo = CURRENCIES.find((item) => item.code === currency) ?? CURRENCIES[0];
  const selectedIsValid = selected !== null && SERVICES.includes(selected as typeof SERVICES[number]);

  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (!open) return;
    setStep("service");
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
      if (event.key === "Escape") { event.preventDefault(); close(); }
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
    const entry: SavedSubscription = { name: selected, amount: value, currency, note: note.trim(), frequency: "monthly" };
    try {
      const current = JSON.parse(window.localStorage.getItem("subwatch-subscriptions") || "[]") as SavedSubscription[];
      window.localStorage.setItem("subwatch-subscriptions", JSON.stringify([...current.filter((item) => item.name !== selected), entry]));
    } catch { /* Keep the confirmation visible if local storage is unavailable. */ }
    setStep("saved");
  };

  const startAnother = () => {
    setStep("service");
    setSelected(null);
    setAmount("");
    setNote("");
    setError("");
  };

  const activeStep = stepNumber[step];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-5">
          <motion.button type="button" tabIndex={-1} aria-label="Fermer" onClick={close}
            className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[7px] [.cb[data-theme=dark]_&]:bg-black/70"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-label="Ajouter un abonnement" tabIndex={-1}
            className="relative flex max-h-[min(760px,calc(100dvh-24px))] min-h-[min(570px,calc(100dvh-24px))] w-full max-w-[650px] flex-col overflow-hidden rounded-[26px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_35px_110px_rgba(0,0,0,.3)] outline-none"
            initial={{ opacity: 0, y: 20, scale: .975 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: .985 }} transition={{ duration: .28, ease: [0.2, .75, .25, 1] }}>
            <header className="flex items-center justify-between px-6 pt-5 sm:px-8 sm:pt-7">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[var(--cb-well)] text-[15px] font-black tracking-[-.08em]">s.</span>
                <span className="text-[11px] font-semibold tracking-[-.01em]">SubWatch</span>
              </div>
              <button type="button" onClick={close} aria-label="Fermer"
                className="grid h-9 w-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]">
                <X size={16} />
              </button>
            </header>

            <div className="flex items-center justify-center gap-2.5 pt-5" aria-label={`Étape ${Math.min(activeStep + 1, 3)} sur 3`}>
              {[0, 1, 2].map((index) => (
                <span key={index} className={`h-[7px] rounded-full transition-all duration-300 ${activeStep === index ? "w-7 bg-[var(--cb-text)]" : activeStep > index ? "w-[7px] bg-[var(--cb-text)]/65" : "w-[7px] bg-[var(--cb-line-2)]"}`} />
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-7 sm:px-10 sm:pt-8">
              <AnimatePresence mode="wait" initial={false}>
                {step === "service" && (
                  <motion.section key="service" variants={transition} initial="initial" animate="animate" exit="exit" transition={{ duration: .2 }}>
                    <div className="mb-7 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Nouvel abonnement</p>
                      <h2 className="mt-2 text-[25px] font-semibold tracking-[-.055em] sm:text-[29px]">Choisir un service</h2>
                      <p className="mt-2 text-[11px] text-[var(--cb-muted)]">Sélectionne le logo correspondant.</p>
                    </div>
                    <div className="mx-auto grid max-w-[500px] grid-cols-4 justify-items-center gap-x-3 gap-y-4 sm:grid-cols-6 sm:gap-x-5 sm:gap-y-5">
                      {SERVICES.map((name, index) => (
                        <motion.button key={name} type="button" aria-label={name} title={name}
                          onClick={() => { setSelected(name); setStep("price"); setError(""); }}
                          initial={{ opacity: 0, scale: .88, y: 7 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ delay: Math.min(index * .018, .2), duration: .2 }}
                          className="group grid h-[76px] w-full max-w-[72px] place-items-center rounded-[18px] border border-transparent transition-all duration-200 hover:-translate-y-1 hover:border-[var(--cb-line-2)] hover:bg-[var(--cb-well)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]">
                          <SubscriptionLogo name={name} className="h-[52px] w-[52px] rounded-[15px] shadow-[0_2px_9px_rgba(0,0,0,.07)] transition-transform duration-200 group-hover:scale-[1.06]" />
                        </motion.button>
                      ))}
                    </div>
                  </motion.section>
                )}

                {step === "price" && selectedIsValid && (
                  <motion.section key="price" variants={transition} initial="initial" animate="animate" exit="exit" transition={{ duration: .2 }} className="mx-auto max-w-[410px]">
                    <div className="mb-9 flex flex-col items-center text-center">
                      <SubscriptionLogo name={selected!} className="h-[62px] w-[62px] rounded-[18px] shadow-[0_3px_14px_rgba(0,0,0,.08)]" />
                      <h2 className="mt-5 text-[24px] font-semibold tracking-[-.05em]">Quel est son prix ?</h2>
                      <p className="mt-1.5 text-[11px] text-[var(--cb-muted)]">Renseigne le montant mensuel.</p>
                    </div>
                    <label htmlFor="subwatch-monthly-price" className="mb-2 block text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--cb-muted)]">Montant mensuel</label>
                    <div className="flex items-center border-b-2 border-[var(--cb-line-2)] pb-2 focus-within:border-[var(--cb-text)]">
                      <input id="subwatch-monthly-price" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount}
                        onChange={(event) => { setAmount(event.target.value); setError(""); }}
                        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); const value = Number(amount.replace(",", ".")); if (Number.isFinite(value) && value > 0) setStep("note"); else setError("Saisis un montant supérieur à 0."); } }}
                        placeholder="0,00" className="w-full min-w-0 bg-transparent text-[42px] font-semibold tracking-[-.06em] outline-none placeholder:text-[var(--cb-faint)]" />
                      <select value={currency} onChange={(event) => setCurrency(event.target.value)} aria-label="Devise"
                        className="h-10 rounded-lg bg-[var(--cb-well)] px-3 text-[11px] font-semibold outline-none">
                        {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{item.symbol} {item.code}</option>)}
                      </select>
                    </div>
                    {error && <p role="alert" className="mt-3 text-[11px] font-medium text-[var(--cb-down)]">{error}</p>}
                  </motion.section>
                )}

                {step === "note" && selectedIsValid && (
                  <motion.section key="note" variants={transition} initial="initial" animate="animate" exit="exit" transition={{ duration: .2 }} className="mx-auto max-w-[410px]">
                    <div className="mb-8 flex flex-col items-center text-center">
                      <SubscriptionLogo name={selected!} className="h-[58px] w-[58px] rounded-[17px]" />
                      <h2 className="mt-5 text-[24px] font-semibold tracking-[-.05em]">Une note à ajouter ?</h2>
                      <p className="mt-1.5 text-[11px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} / mois · Facultatif</p>
                    </div>
                    <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={5} maxLength={240}
                      placeholder="Une précision sur cet abonnement…"
                      className="w-full resize-none rounded-[14px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/50 px-4 py-3.5 text-[12px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]" />
                    <p className="mt-2 text-right text-[9px] text-[var(--cb-faint)]">{note.length} / 240</p>
                  </motion.section>
                )}

                {step === "saved" && selectedIsValid && (
                  <motion.section key="saved" variants={transition} initial="initial" animate="animate" exit="exit" transition={{ duration: .22 }}
                    className="flex min-h-[330px] flex-col items-center justify-center text-center">
                    <div className="relative">
                      <SubscriptionLogo name={selected!} className="h-[70px] w-[70px] rounded-[20px]" />
                      <span className="absolute -bottom-2 -right-2 grid h-7 w-7 place-items-center rounded-full border-[3px] border-[var(--cb-float)] bg-[var(--cb-text)] text-[var(--cb-float)]"><Check size={12} strokeWidth={3} /></span>
                    </div>
                    <h2 className="mt-6 text-[24px] font-semibold tracking-[-.05em]">Abonnement ajouté</h2>
                    <p className="mt-2 text-[12px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} / mois</p>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>

            {step !== "service" && step !== "saved" && (
              <footer className="flex items-center justify-between border-t border-[var(--cb-line)] px-6 py-4 sm:px-8">
                <button type="button" onClick={() => { setError(""); setStep(step === "note" ? "price" : "service"); }}
                  className="inline-flex h-10 items-center gap-2 text-[10px] font-semibold text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)]">
                  <ArrowLeft size={14} /> Retour
                </button>
                <button type="button" onClick={() => {
                  if (step === "price") {
                    const value = Number(amount.replace(",", "."));
                    if (!amount.trim() || !Number.isFinite(value) || value <= 0) { setError("Saisis un montant supérieur à 0."); return; }
                    setError(""); setStep("note");
                  } else save();
                }} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[var(--cb-pill)] px-5 text-[10px] font-bold text-[var(--cb-on-pill)] transition-transform hover:translate-x-0.5 active:scale-[.98]">
                  {step === "price" ? "Continuer" : "Enregistrer"} <ArrowRight size={14} />
                </button>
              </footer>
            )}
            {step === "saved" && (
              <footer className="flex items-center justify-between border-t border-[var(--cb-line)] px-6 py-4 sm:px-8">
                <button type="button" onClick={startAnother} className="h-10 px-2 text-[10px] font-semibold text-[var(--cb-muted)] hover:text-[var(--cb-text)]">Ajouter un autre</button>
                <button type="button" onClick={close} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[var(--cb-pill)] px-5 text-[10px] font-bold text-[var(--cb-on-pill)]">Terminer <Check size={14} /></button>
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
