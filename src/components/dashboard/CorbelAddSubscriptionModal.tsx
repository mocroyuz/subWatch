import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Grid2X2, Plus, X } from "lucide-react";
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

const FREQUENCIES = [
  { value: "weekly", label: "Par semaine", compact: "semaine" },
  { value: "monthly", label: "Par mois", compact: "mois" },
  { value: "yearly", label: "Par an", compact: "an" },
] as const;

type Frequency = typeof FREQUENCIES[number]["value"];
type SavedSubscription = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: Frequency;
};
type Step = "entry" | "service" | "custom" | "price" | "note" | "saved";
type Source = "catalog" | "custom";

const transition = {
  initial: { opacity: 0, y: 13, filter: "blur(3px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -9, filter: "blur(2px)" },
};

export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>("entry");
  const [source, setSource] = useState<Source>("catalog");
  const [selected, setSelected] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const currencyInfo = CURRENCIES.find((item) => item.code === currency) ?? CURRENCIES[0];
  const frequencyInfo = FREQUENCIES.find((item) => item.value === frequency) ?? FREQUENCIES[1];
  const serviceName = source === "custom" ? customName.trim() : selected ?? "";
  const hasService = serviceName.length > 0;
  const activeStep = step === "service" || step === "custom" ? 0 : step === "price" ? 1 : step === "note" ? 2 : -1;

  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (!open) return;
    setStep("entry");
    setSource("catalog");
    setSelected(null);
    setCustomName("");
    setAmount("");
    setCurrency("EUR");
    setFrequency("monthly");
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

  const openCatalog = () => {
    setSource("catalog");
    setStep("service");
  };

  const openCustom = () => {
    setSource("custom");
    setCustomName("");
    setError("");
    setStep("custom");
  };

  const continueFromPrice = () => {
    const value = Number(amount.replace(",", "."));
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Saisis un montant supérieur à 0.");
      return;
    }
    setError("");
    setStep("note");
  };

  const save = () => {
    const value = Number(amount.replace(",", "."));
    if (!hasService || !amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Vérifie le nom du service et le montant saisi.");
      setStep(source === "custom" && !hasService ? "custom" : "price");
      return;
    }

    const entry: SavedSubscription = {
      name: serviceName,
      amount: value,
      currency,
      note: note.trim(),
      frequency,
    };

    try {
      const current = JSON.parse(window.localStorage.getItem("subwatch-subscriptions") || "[]") as SavedSubscription[];
      window.localStorage.setItem(
        "subwatch-subscriptions",
        JSON.stringify([...current.filter((item) => item.name.toLowerCase() !== serviceName.toLowerCase()), entry]),
      );
    } catch {
      // Keep the confirmation visible if local storage is unavailable.
    }
    setError("");
    setStep("saved");
  };

  const startAnother = () => {
    setStep("entry");
    setSource("catalog");
    setSelected(null);
    setCustomName("");
    setAmount("");
    setFrequency("monthly");
    setNote("");
    setError("");
  };

  const goBack = () => {
    setError("");
    if (step === "custom" || step === "service") setStep("entry");
    else if (step === "price") setStep(source === "custom" ? "custom" : "service");
    else if (step === "note") setStep("price");
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-5">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label="Fermer"
            onClick={close}
            className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[8px] [.cb[data-theme=dark]_&]:bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Ajouter un abonnement"
            tabIndex={-1}
            className="relative flex max-h-[min(850px,calc(100dvh-24px))] min-h-[min(700px,calc(100dvh-24px))] w-full max-w-[880px] flex-col overflow-hidden rounded-[26px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_35px_110px_rgba(0,0,0,.3)] outline-none sm:rounded-[30px]"
            initial={{ opacity: 0, y: 22, scale: .975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: .985 }}
            transition={{ duration: .3, ease: [0.2, .75, .25, 1] }}
          >
            <header className="flex items-center justify-between px-6 pt-5 sm:px-9 sm:pt-7">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-[var(--cb-well)] text-[16px] font-black tracking-[-.08em]">s.</span>
                <div>
                  <p className="text-[11px] font-semibold tracking-[-.01em]">SubWatch</p>
                  <p className="mt-0.5 text-[9px] text-[var(--cb-faint)]">Gestion des abonnements</p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Fermer"
                className="grid h-9 w-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
              >
                <X size={17} />
              </button>
            </header>

            {activeStep >= 0 && (
              <div className="flex items-center justify-center gap-2.5 pt-5" aria-label={`Étape ${activeStep + 1} sur 3`}>
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={`h-[7px] rounded-full transition-all duration-300 ${activeStep === index ? "w-7 bg-[var(--cb-text)]" : activeStep > index ? "w-[7px] bg-[var(--cb-text)]/65" : "w-[7px] bg-[var(--cb-line-2)]"}`}
                  />
                ))}
              </div>
            )}

            <div className={`min-h-0 flex-1 overflow-y-auto px-6 pb-7 sm:px-10 ${step === "entry" ? "pt-8 sm:pt-10" : "pt-6 sm:pt-8"}`}>
              <AnimatePresence mode="wait" initial={false}>
                {step === "entry" && (
                  <motion.section
                    key="entry"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .22 }}
                    className="mx-auto flex min-h-[510px] max-w-[680px] flex-col justify-center"
                  >
                    <div className="mb-10 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Ajouter une dépense récurrente</p>
                      <h2 className="mt-3 text-[29px] font-semibold tracking-[-.06em] sm:text-[35px]">Par où souhaitez-vous commencer ?</h2>
                      <p className="mx-auto mt-3 max-w-md text-[12px] leading-relaxed text-[var(--cb-muted)]">
                        Choisis un service connu ou crée une entrée pour n’importe quel autre abonnement.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={openCatalog}
                        className="group relative flex min-h-[190px] flex-col items-start rounded-[22px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/35 p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[var(--cb-text)]/40 hover:bg-[var(--cb-well)]/75"
                      >
                        <span className="grid h-12 w-12 place-items-center rounded-[15px] bg-[var(--cb-float)] shadow-[0_2px_12px_rgba(0,0,0,.06)]">
                          <Grid2X2 size={20} strokeWidth={1.7} />
                        </span>
                        <span className="mt-7 block text-[14px] font-semibold tracking-[-.02em]">Choisir un service</span>
                        <span className="mt-1.5 block max-w-[230px] text-[10px] leading-relaxed text-[var(--cb-muted)]">Retrouve rapidement ton abonnement parmi les logos proposés.</span>
                        <ArrowRight size={16} className="absolute bottom-6 right-6 text-[var(--cb-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--cb-text)]" />
                      </button>

                      <button
                        type="button"
                        onClick={openCustom}
                        className="group relative flex min-h-[190px] flex-col items-start rounded-[22px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/35 p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[var(--cb-text)]/40 hover:bg-[var(--cb-well)]/75"
                      >
                        <span className="grid h-12 w-12 place-items-center rounded-[15px] bg-[var(--cb-float)] shadow-[0_2px_12px_rgba(0,0,0,.06)]">
                          <Plus size={21} strokeWidth={1.8} />
                        </span>
                        <span className="mt-7 block text-[14px] font-semibold tracking-[-.02em]">Créer un abonnement</span>
                        <span className="mt-1.5 block max-w-[230px] text-[10px] leading-relaxed text-[var(--cb-muted)]">Ajoute un service qui n’apparaît pas dans la sélection.</span>
                        <ArrowRight size={16} className="absolute bottom-6 right-6 text-[var(--cb-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--cb-text)]" />
                      </button>
                    </div>
                    <p className="mt-8 text-center text-[9px] text-[var(--cb-faint)]">Tu pourras modifier les informations de ton abonnement par la suite.</p>
                  </motion.section>
                )}

                {step === "service" && (
                  <motion.section
                    key="service"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .2 }}
                  >
                    <div className="mb-8 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Étape 01 · Service</p>
                      <h2 className="mt-2 text-[27px] font-semibold tracking-[-.055em] sm:text-[31px]">Choisir un service</h2>
                      <p className="mt-2 text-[11px] text-[var(--cb-muted)]">Sélectionne le logo correspondant.</p>
                    </div>
                    <div className="mx-auto grid max-w-[670px] grid-cols-4 justify-items-center gap-x-3 gap-y-5 sm:grid-cols-6 sm:gap-x-6 sm:gap-y-6">
                      {SERVICES.map((name, index) => (
                        <motion.button
                          key={name}
                          type="button"
                          aria-label={name}
                          title={name}
                          onClick={() => { setSelected(name); setSource("catalog"); setStep("price"); setError(""); }}
                          initial={{ opacity: 0, scale: .88, y: 7 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ delay: Math.min(index * .018, .22), duration: .2 }}
                          className="group grid h-[90px] w-full max-w-[90px] place-items-center rounded-[20px] border border-transparent transition-all duration-200 hover:-translate-y-1 hover:border-[var(--cb-line-2)] hover:bg-[var(--cb-well)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]"
                        >
                          <SubscriptionLogo name={name} className="h-[58px] w-[58px] rounded-[17px] shadow-[0_2px_10px_rgba(0,0,0,.07)] transition-transform duration-200 group-hover:scale-[1.06]" />
                        </motion.button>
                      ))}
                    </div>
                  </motion.section>
                )}

                {step === "custom" && (
                  <motion.section
                    key="custom"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .2 }}
                    className="mx-auto flex min-h-[440px] max-w-[500px] flex-col justify-center"
                  >
                    <div className="mb-9 text-center">
                      <span className="mx-auto grid h-14 w-14 place-items-center rounded-[17px] bg-[var(--cb-well)]"><Plus size={22} /></span>
                      <p className="mt-6 text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Abonnement personnalisé</p>
                      <h2 className="mt-2 text-[27px] font-semibold tracking-[-.055em]">Quel est le nom du service ?</h2>
                      <p className="mt-2 text-[11px] text-[var(--cb-muted)]">Saisis le nom tel que tu souhaites le retrouver dans SubWatch.</p>
                    </div>
                    <label htmlFor="subwatch-custom-name" className="mb-2 block text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--cb-muted)]">Nom du service</label>
                    <input
                      id="subwatch-custom-name"
                      value={customName}
                      onChange={(event) => { setCustomName(event.target.value); setError(""); }}
                      onKeyDown={(event) => { if (event.key === "Enter" && customName.trim()) { setSource("custom"); setStep("price"); } }}
                      maxLength={60}
                      placeholder="Ex. Mon abonnement"
                      className="h-14 w-full rounded-[13px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/45 px-4 text-[14px] outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]"
                    />
                    {error && <p role="alert" className="mt-3 text-[11px] font-medium text-[var(--cb-down)]">{error}</p>}
                    <button
                      type="button"
                      disabled={!customName.trim()}
                      onClick={() => { setSource("custom"); setStep("price"); setError(""); }}
                      className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-[12px] bg-[var(--cb-pill)] px-5 text-[11px] font-bold text-[var(--cb-on-pill)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Continuer <ArrowRight size={15} />
                    </button>
                  </motion.section>
                )}

                {step === "price" && hasService && (
                  <motion.section
                    key="price"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .2 }}
                    className="mx-auto flex min-h-[500px] max-w-[520px] flex-col justify-center"
                  >
                    <div className="mb-8 flex flex-col items-center text-center">
                      <SubscriptionLogo name={serviceName} className="h-[66px] w-[66px] rounded-[19px] shadow-[0_3px_14px_rgba(0,0,0,.08)]" />
                      <p className="mt-5 text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Étape 02 · Facturation</p>
                      <h2 className="mt-2 text-[27px] font-semibold tracking-[-.055em]">Combien te coûte-t-il ?</h2>
                      <p className="mt-2 text-[11px] text-[var(--cb-muted)]">Indique le montant et sa fréquence de paiement.</p>
                    </div>

                    <label htmlFor="subwatch-monthly-price" className="mb-2 block text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--cb-muted)]">Montant</label>
                    <div className="flex items-center border-b-2 border-[var(--cb-line-2)] pb-2 focus-within:border-[var(--cb-text)]">
                      <input
                        id="subwatch-monthly-price"
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        value={amount}
                        onChange={(event) => { setAmount(event.target.value); setError(""); }}
                        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); continueFromPrice(); } }}
                        placeholder="0,00"
                        className="w-full min-w-0 bg-transparent text-[45px] font-semibold tracking-[-.065em] outline-none placeholder:text-[var(--cb-faint)]"
                      />
                      <select
                        value={currency}
                        onChange={(event) => setCurrency(event.target.value)}
                        aria-label="Devise"
                        className="h-11 rounded-[10px] bg-[var(--cb-well)] px-3 text-[11px] font-semibold outline-none"
                      >
                        {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{item.symbol} {item.code}</option>)}
                      </select>
                    </div>

                    <div className="mt-8">
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--cb-muted)]">Fréquence de paiement</p>
                      <div className="grid grid-cols-3 gap-2 rounded-[14px] bg-[var(--cb-well)] p-1.5">
                        {FREQUENCIES.map((item) => {
                          const active = frequency === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setFrequency(item.value)}
                              className={`min-h-[54px] rounded-[10px] px-2 text-[10px] font-semibold transition-all duration-200 ${active ? "bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_2px_8px_rgba(0,0,0,.08)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]"}`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <p className="mt-3 text-[9px] text-[var(--cb-faint)]">Le suivi sera basé sur cette fréquence, pas uniquement sur un tarif mensuel.</p>
                    {error && <p role="alert" className="mt-3 text-[11px] font-medium text-[var(--cb-down)]">{error}</p>}
                  </motion.section>
                )}

                {step === "note" && hasService && (
                  <motion.section
                    key="note"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .2 }}
                    className="mx-auto flex min-h-[500px] max-w-[520px] flex-col justify-center"
                  >
                    <div className="mb-8 flex flex-col items-center text-center">
                      <SubscriptionLogo name={serviceName} className="h-[62px] w-[62px] rounded-[18px]" />
                      <p className="mt-5 text-[9px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Étape 03 · Détails</p>
                      <h2 className="mt-2 text-[27px] font-semibold tracking-[-.055em]">Une note à ajouter ?</h2>
                      <p className="mt-2 text-[11px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} · {frequencyInfo.label.toLowerCase()}</p>
                    </div>
                    <label htmlFor="subwatch-sub-note" className="mb-2 block text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--cb-muted)]">Note personnelle <span className="font-normal normal-case tracking-normal text-[var(--cb-faint)]">— facultatif</span></label>
                    <textarea
                      id="subwatch-sub-note"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={5}
                      maxLength={240}
                      placeholder="Une précision sur cet abonnement…"
                      className="w-full resize-none rounded-[14px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/50 px-4 py-3.5 text-[12px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]"
                    />
                    <p className="mt-2 text-right text-[9px] text-[var(--cb-faint)]">{note.length} / 240</p>
                  </motion.section>
                )}

                {step === "saved" && hasService && (
                  <motion.section
                    key="saved"
                    variants={transition}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: .22 }}
                    className="flex min-h-[480px] flex-col items-center justify-center text-center"
                  >
                    <div className="relative">
                      <SubscriptionLogo name={serviceName} className="h-[76px] w-[76px] rounded-[22px]" />
                      <span className="absolute -bottom-2 -right-2 grid h-8 w-8 place-items-center rounded-full border-[3px] border-[var(--cb-float)] bg-[var(--cb-text)] text-[var(--cb-float)]"><Check size={13} strokeWidth={3} /></span>
                    </div>
                    <h2 className="mt-7 text-[27px] font-semibold tracking-[-.055em]">Abonnement ajouté</h2>
                    <p className="mt-2 text-[12px] text-[var(--cb-muted)]">{amount.replace(".", ",")} {currencyInfo.symbol} · {frequencyInfo.label.toLowerCase()}</p>
                    <p className="mt-1 text-[10px] text-[var(--cb-faint)]">{serviceName}</p>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>

            {["service", "custom", "price", "note"].includes(step) && (
              <footer className="flex items-center justify-between border-t border-[var(--cb-line)] px-6 py-4 sm:px-9">
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex h-11 items-center gap-2 text-[10px] font-semibold text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)]"
                >
                  <ArrowLeft size={14} /> Retour
                </button>
                {step === "price" && (
                  <button
                    type="button"
                    onClick={continueFromPrice}
                    className="inline-flex h-11 items-center gap-2 rounded-[11px] bg-[var(--cb-pill)] px-6 text-[10px] font-bold text-[var(--cb-on-pill)] transition-transform hover:translate-x-0.5 active:scale-[.98]"
                  >
                    Continuer <ArrowRight size={14} />
                  </button>
                )}
                {step === "note" && (
                  <button
                    type="button"
                    onClick={save}
                    className="inline-flex h-11 items-center gap-2 rounded-[11px] bg-[var(--cb-pill)] px-6 text-[10px] font-bold text-[var(--cb-on-pill)] transition-transform hover:translate-x-0.5 active:scale-[.98]"
                  >
                    Enregistrer <Check size={14} />
                  </button>
                )}
              </footer>
            )}

            {step === "saved" && (
              <footer className="flex items-center justify-between border-t border-[var(--cb-line)] px-6 py-4 sm:px-9">
                <button type="button" onClick={startAnother} className="h-11 px-2 text-[10px] font-semibold text-[var(--cb-muted)] hover:text-[var(--cb-text)]">
                  Ajouter un autre
                </button>
                <button type="button" onClick={close} className="inline-flex h-11 items-center gap-2 rounded-[11px] bg-[var(--cb-pill)] px-6 text-[10px] font-bold text-[var(--cb-on-pill)]">
                  Terminer <Check size={14} />
                </button>
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
