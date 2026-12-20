import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import { ArrowLeft, Check, Plus, Search, X } from "lucide-react";
import { SubscriptionLogo } from "./subscriptionLogos";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
}

const STORAGE_KEY = "subwatch-subscriptions";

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
  { value: "weekly", label: "Par semaine" },
  { value: "monthly", label: "Par mois" },
  { value: "yearly", label: "Par an" },
] as const;

type Frequency = typeof FREQUENCIES[number]["value"];
type SavedSubscription = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: Frequency;
};
type Step = "pick" | "details" | "saved";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]";

// Le changement d'étape glisse dans le sens de la navigation (avant / arrière).
const slide: Variants = {
  initial: (direction: number) => ({ opacity: 0, x: direction * 14 }),
  animate: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -14 }),
};

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const cleanName = (value: string) => value.replace(/\s+/g, " ").trim();

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(value);

function parseAmount(raw: string): number | null {
  const value = Number(raw.trim().replace(",", "."));
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

const prefersFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches;

export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("pick");
  const [direction, setDirection] = useState(1);
  const [query, setQuery] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ entry: SavedSubscription; replaced: boolean } | null>(null);

  const q = normalize(query);
  const results = useMemo(
    () => (q ? SERVICES.filter((name) => normalize(name).includes(q)) : [...SERVICES]),
    [q],
  );
  const canCreate = q.length > 0 && !SERVICES.some((name) => normalize(name) === q);

  const value = parseAmount(amount);
  const monthlyEquivalent =
    value === null ? null : frequency === "weekly" ? (value * 52) / 12 : frequency === "yearly" ? value / 12 : null;

  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  // Remise à zéro à chaque ouverture.
  useEffect(() => {
    if (!open) return;
    setStep("pick");
    setDirection(1);
    setQuery("");
    setServiceName("");
    setAmount("");
    setCurrency("EUR");
    setFrequency("monthly");
    setNote("");
    setError("");
    setResult(null);
    // Sur mobile on évite d'ouvrir le clavier tout de suite : le focus va au panneau.
    if (!prefersFinePointer()) panel.current?.focus();
  }, [open]);

  // Échap pour fermer, Tab piégé dans le dialogue.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !panel.current.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Bloque le scroll de la page derrière le modal.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const choose = (name: string) => {
    const cleaned = cleanName(name);
    if (!cleaned) return;
    setServiceName(cleaned);
    setError("");
    setDirection(1);
    setStep("details");
  };

  const goBack = () => {
    setError("");
    setDirection(-1);
    setStep("pick");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value === null || !serviceName) {
      setError("Saisis un montant supérieur à 0.");
      amountRef.current?.focus();
      return;
    }

    const entry: SavedSubscription = {
      name: serviceName,
      amount: value,
      currency,
      note: note.trim(),
      frequency,
    };

    let replaced = false;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const current = Array.isArray(parsed) ? (parsed as SavedSubscription[]) : [];
      const key = serviceName.toLowerCase();
      replaced = current.some((item) => item.name.toLowerCase() === key);
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...current.filter((item) => item.name.toLowerCase() !== key), entry]),
      );
    } catch {
      // Le stockage local peut être indisponible : la confirmation reste affichée.
    }

    setError("");
    setResult({ entry, replaced });
    setDirection(1);
    setStep("saved");
  };

  const startAnother = () => {
    setStep("pick");
    setDirection(-1);
    setQuery("");
    setServiceName("");
    setAmount("");
    setFrequency("monthly");
    setNote("");
    setError("");
    setResult(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
            <motion.div
              aria-hidden="true"
              onClick={close}
              className="absolute inset-0 bg-black/50 [.cb[data-theme=dark]_&]:bg-black/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            />

            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label="Ajouter un abonnement"
              tabIndex={-1}
              className="relative flex h-[min(620px,92dvh)] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[24px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_24px_80px_rgba(0,0,0,.28)] outline-none sm:h-[min(620px,calc(100dvh-48px))] sm:rounded-[24px]"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.99 }}
              transition={{ duration: 0.2, ease: [0.2, 0.75, 0.25, 1] }}
            >
              <header className="flex h-16 shrink-0 items-center gap-2 px-3 sm:px-5">
                {step === "details" && (
                  <button
                    type="button"
                    onClick={goBack}
                    aria-label="Changer de service"
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] ${focusRing}`}
                  >
                    <ArrowLeft size={18} />
                  </button>
                )}
                {step === "pick" && (
                  <h2 className="px-2 text-[20px] font-semibold tracking-[-.03em]">Ajouter un abonnement</h2>
                )}
                {step === "details" && (
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo name={serviceName} className="h-8 w-8 shrink-0 rounded-[9px]" />
                    <h2 className="truncate text-[18px] font-semibold tracking-[-.02em]">{serviceName}</h2>
                  </div>
                )}
                <button
                  type="button"
                  onClick={close}
                  aria-label="Fermer"
                  className={`ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] ${focusRing}`}
                >
                  <X size={18} />
                </button>
              </header>

              <div className="flex min-h-0 flex-1 flex-col">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  {step === "pick" && (
                    <motion.section
                      key="pick"
                      custom={direction}
                      variants={slide}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <div className="shrink-0 px-5 pb-3 pt-1 sm:px-7">
                        <div className="relative">
                          <Search
                            size={17}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--cb-muted)]"
                          />
                          <input
                            // Sur écran tactile on laisse la grille visible au lieu d'ouvrir le clavier.
                            autoFocus={prefersFinePointer()}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter") return;
                              event.preventDefault();
                              if (results.length > 0 && q) choose(results[0]);
                              else if (canCreate) choose(query);
                            }}
                            maxLength={60}
                            autoComplete="off"
                            aria-label="Rechercher un service ou saisir un autre nom"
                            placeholder="Rechercher ou saisir un autre service"
                            className="h-12 w-full rounded-[12px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/40 pl-11 pr-4 text-[15px] outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]"
                          />
                        </div>
                      </div>

                      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-5 sm:px-5">
                        {results.length > 0 ? (
                          <div className="grid grid-cols-3 gap-1 sm:grid-cols-4">
                            {results.map((name) => (
                              <button
                                key={name}
                                type="button"
                                onClick={() => choose(name)}
                                className={`flex flex-col items-center gap-2 rounded-[14px] px-1.5 pb-2.5 pt-3 transition-colors hover:bg-[var(--cb-well)] ${focusRing}`}
                              >
                                <SubscriptionLogo name={name} className="h-12 w-12 rounded-[12px]" />
                                <span className="line-clamp-2 text-center text-[12px] leading-[1.25] text-[var(--cb-muted)]">
                                  {name}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="px-2 pb-1 pt-2 text-[13px] text-[var(--cb-muted)]">Aucun service ne correspond.</p>
                        )}

                        {canCreate && (
                          <button
                            type="button"
                            onClick={() => choose(query)}
                            className={`mt-2 flex w-full items-center gap-3 rounded-[14px] p-2.5 text-left transition-colors hover:bg-[var(--cb-well)] ${focusRing}`}
                          >
                            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] border border-dashed border-[var(--cb-line-2)] text-[var(--cb-muted)]">
                              <Plus size={18} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[14px] font-medium">
                                Ajouter «&nbsp;{cleanName(query)}&nbsp;»
                              </span>
                              <span className="block text-[12px] text-[var(--cb-muted)]">Service absent de la liste</span>
                            </span>
                          </button>
                        )}
                      </div>
                    </motion.section>
                  )}

                  {step === "details" && (
                    <motion.form
                      key="details"
                      custom={direction}
                      variants={slide}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      onSubmit={submit}
                      noValidate
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 pb-5 pt-3 sm:px-7">
                        <div>
                          <label htmlFor="subwatch-amount" className="mb-2 block text-[13px] font-medium text-[var(--cb-muted)]">
                            Montant
                          </label>
                          <div
                            className={`flex h-16 items-center gap-2 rounded-[12px] border bg-[var(--cb-well)]/40 pl-4 pr-2 transition-colors focus-within:border-[var(--cb-text)] ${error ? "border-[var(--cb-down)]" : "border-[var(--cb-line-2)]"}`}
                          >
                            <input
                              ref={amountRef}
                              id="subwatch-amount"
                              autoFocus
                              inputMode="decimal"
                              autoComplete="off"
                              value={amount}
                              onChange={(event) => {
                                // Chiffres, une virgule ou un point, deux décimales maximum.
                                if (/^\d*[.,]?\d{0,2}$/.test(event.target.value)) {
                                  setAmount(event.target.value);
                                  setError("");
                                }
                              }}
                              aria-invalid={error ? true : undefined}
                              aria-describedby={error ? "subwatch-amount-error" : undefined}
                              placeholder="0,00"
                              className="min-w-0 flex-1 bg-transparent text-[32px] font-semibold tabular-nums tracking-[-.03em] outline-none placeholder:text-[var(--cb-faint)]"
                            />
                            <select
                              value={currency}
                              onChange={(event) => setCurrency(event.target.value)}
                              aria-label="Devise"
                              className={`h-11 rounded-[9px] border border-[var(--cb-line)] bg-[var(--cb-float)] px-2.5 text-[13px] font-medium ${focusRing}`}
                            >
                              {CURRENCIES.map((item) => (
                                <option key={item.code} value={item.code}>{item.symbol} {item.code}</option>
                              ))}
                            </select>
                          </div>
                          {error && (
                            <p id="subwatch-amount-error" role="alert" className="mt-2 text-[13px] font-medium text-[var(--cb-down)]">
                              {error}
                            </p>
                          )}
                        </div>

                        <fieldset>
                          <legend className="mb-2 text-[13px] font-medium text-[var(--cb-muted)]">Fréquence de paiement</legend>
                          <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-[var(--cb-well)] p-1">
                            {FREQUENCIES.map((item) => (
                              <label key={item.value} className="relative cursor-pointer">
                                <input
                                  type="radio"
                                  name="subwatch-frequency"
                                  value={item.value}
                                  checked={frequency === item.value}
                                  onChange={() => setFrequency(item.value)}
                                  className="peer sr-only"
                                />
                                <span className="flex h-11 items-center justify-center rounded-[9px] text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] peer-checked:bg-[var(--cb-float)] peer-checked:text-[var(--cb-text)] peer-checked:shadow-[0_1px_3px_rgba(0,0,0,.14)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--cb-text)]">
                                  {item.label}
                                </span>
                              </label>
                            ))}
                          </div>
                          <p aria-live="polite" className="mt-2 min-h-[20px] text-[13px] text-[var(--cb-muted)]">
                            {monthlyEquivalent !== null && `Soit environ ${formatMoney(monthlyEquivalent, currency)} par mois.`}
                          </p>
                        </fieldset>

                        <div>
                          <label htmlFor="subwatch-note" className="mb-2 flex items-baseline justify-between text-[13px] font-medium text-[var(--cb-muted)]">
                            <span>Note <span className="font-normal">(facultatif)</span></span>
                            {note.length >= 200 && <span className="font-normal tabular-nums">{note.length}/240</span>}
                          </label>
                          <textarea
                            id="subwatch-note"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            rows={3}
                            maxLength={240}
                            placeholder="Ex. partagé à deux, engagement jusqu’en mars"
                            className="w-full resize-none rounded-[12px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/40 px-4 py-3 text-[14px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]"
                          />
                        </div>
                      </div>

                      <footer className="shrink-0 border-t border-[var(--cb-line)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
                        <button
                          type="submit"
                          className={`h-12 w-full rounded-[12px] bg-[var(--cb-pill)] text-[14px] font-semibold text-[var(--cb-on-pill)] transition-opacity hover:opacity-90 active:opacity-80 ${focusRing}`}
                        >
                          Ajouter l’abonnement
                        </button>
                      </footer>
                    </motion.form>
                  )}

                  {step === "saved" && result && (
                    <motion.section
                      key="saved"
                      custom={direction}
                      variants={slide}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <div role="status" className="flex flex-1 flex-col items-center justify-center px-7 pb-6 text-center">
                        <div className="relative">
                          <SubscriptionLogo name={result.entry.name} className="h-16 w-16 rounded-[18px]" />
                          <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border-[3px] border-[var(--cb-float)] bg-[var(--cb-text)] text-[var(--cb-float)]">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        </div>
                        <h2 className="mt-6 max-w-full break-words text-[22px] font-semibold tracking-[-.03em]">
                          {result.entry.name} {result.replaced ? "mis à jour" : "ajouté"}
                        </h2>
                        <p className="mt-1.5 text-[14px] text-[var(--cb-muted)]">
                          {formatMoney(result.entry.amount, result.entry.currency)}{" "}
                          {FREQUENCIES.find((item) => item.value === result.entry.frequency)?.label.toLowerCase()}
                        </p>
                      </div>

                      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--cb-line)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
                        <button
                          type="button"
                          onClick={startAnother}
                          className={`h-12 rounded-[12px] px-3 text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] ${focusRing}`}
                        >
                          Ajouter un autre
                        </button>
                        <button
                          type="button"
                          onClick={close}
                          className={`h-12 rounded-[12px] bg-[var(--cb-pill)] px-7 text-[14px] font-semibold text-[var(--cb-on-pill)] transition-opacity hover:opacity-90 active:opacity-80 ${focusRing}`}
                        >
                          Terminer
                        </button>
                      </footer>
                    </motion.section>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
