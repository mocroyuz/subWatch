import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import { ArrowLeft, Check, Lock, Plus, Search, X } from "lucide-react";
import { SubscriptionLogo } from "./subscriptionLogos";

type IntroMode = "auto" | "always" | "never";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
  /**
   * "auto"   : l'intro ne s'affiche qu'à la première ouverture (défaut)
   * "always" : l'intro s'affiche à chaque ouverture
   * "never"  : pas d'intro
   */
  intro?: IntroMode;
}

const STORAGE_KEY = "subwatch-subscriptions";
const SEEN_KEY = "subwatch-onboarding-seen";
const CUSTOM_ID = "__custom__";
const LIST_ID = "subwatch-service-list";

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
type Step = "intro" | "pick" | "price" | "note" | "saved";
type Item = { id: string; name: string };

// Bandeau fin : vert forêt à gauche, blanc à droite.
const BAND_BG = "linear-gradient(100deg, #06291d 0%, #0d5139 38%, #4f9c7f 68%, #e4f2ea 90%, #ffffff 100%)";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]";

const primaryBtn = `h-11 rounded-[10px] bg-[#0f4a36] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#0b3a2a] active:bg-[#093022] [.cb[data-theme=dark]_&]:bg-[#1f7a58] [.cb[data-theme=dark]_&]:hover:bg-[#278f69] ${focusRing}`;

const ghostBtn = `inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] ${focusRing}`;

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

const frequencyLabel = (frequency: Frequency) =>
  FREQUENCIES.find((item) => item.value === frequency)?.label.toLowerCase() ?? "";

function parseAmount(raw: string): number | null {
  const value = Number(raw.trim().replace(",", "."));
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

const prefersFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches;

function decideIntro(mode: IntroMode) {
  if (mode === "always") return true;
  if (mode === "never" || typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SEEN_KEY) !== "1";
  } catch {
    return false;
  }
}

const INTRO_STEPS = [
  "Choisis un service",
  "Indique son prix et sa fréquence de paiement",
  "Ajoute une note si besoin",
];

export function CorbelAddSubscriptionModal({
  open,
  onClose,
  triggerRef,
  intro = "auto",
}: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const [withIntro, setWithIntro] = useState(() => decideIntro(intro));
  const [step, setStep] = useState<Step>(() => (withIntro ? "intro" : "pick"));
  const [direction, setDirection] = useState(1);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [serviceName, setServiceName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ entry: SavedSubscription; replaced: boolean } | null>(null);

  const steps: Step[] = withIntro ? ["intro", "pick", "price", "note"] : ["pick", "price", "note"];
  const stepIndex = steps.indexOf(step);
  const progress = step === "saved" ? 100 : ((stepIndex + 1) / steps.length) * 100;

  const q = normalize(query);
  const items = useMemo<Item[]>(() => {
    const found = (q ? SERVICES.filter((name) => normalize(name).includes(q)) : [...SERVICES]).map((name) => ({
      id: name as string,
      name: name as string,
    }));
    const exact = SERVICES.some((name) => normalize(name) === q);
    return q && !exact ? [...found, { id: CUSTOM_ID, name: cleanName(query) }] : found;
  }, [q, query]);

  const value = parseAmount(amount);
  const monthlyEquivalent =
    value === null ? null : frequency === "weekly" ? (value * 52) / 12 : frequency === "yearly" ? value / 12 : null;
  const priceSummary = value !== null ? `${formatMoney(value, currency)} ${frequencyLabel(frequency)}` : "";

  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  // L'état est remis à zéro à la fermeture : le contenu qui sort garde son dernier rendu.
  const resetAll = useCallback(() => {
    const showIntro = decideIntro(intro);
    setWithIntro(showIntro);
    setStep(showIntro ? "intro" : "pick");
    setDirection(1);
    setQuery("");
    setActive(0);
    setServiceName("");
    setAmount("");
    setCurrency("EUR");
    setFrequency("monthly");
    setNote("");
    setError("");
    setResult(null);
  }, [intro]);

  useEffect(() => {
    if (!open) resetAll();
  }, [open, resetAll]);

  useEffect(() => {
    if (!open) return;
    if (withIntro && intro !== "always") {
      try {
        window.localStorage.setItem(SEEN_KEY, "1");
      } catch {
        // Sans stockage local, l'intro ne sera simplement pas mémorisée.
      }
    }
    // Sur écran tactile on évite d'ouvrir le clavier : le focus va au panneau.
    if (!(step === "pick" && prefersFinePointer())) panel.current?.focus();
    // Exécuté uniquement à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Garde la ligne active visible quand on navigue au clavier.
  useEffect(() => {
    if (step !== "pick") return;
    document.getElementById(`subwatch-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, step]);

  // Échap pour fermer, Tab piégé dans le panneau.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const nodes = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (!current || !panel.current.contains(current)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Bloque le scroll de la page derrière le panneau.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const move = (delta: number) =>
    setActive((index) => Math.min(Math.max(index + delta, 0), items.length - 1));

  const choose = (item: Item) => {
    const name = cleanName(item.name);
    if (!name) return;
    setServiceName(name);
    setError("");
    setDirection(1);
    setStep("price");
  };

  const save = () => {
    if (value === null || !serviceName) {
      setError("Saisis un montant supérieur à 0.");
      setDirection(-1);
      setStep("price");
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

  const next = () => {
    if (step === "intro") {
      setDirection(1);
      setStep("pick");
    } else if (step === "pick") {
      const item = items[active];
      if (item) choose(item);
    } else if (step === "price") {
      if (value === null) {
        setError("Saisis un montant supérieur à 0.");
        amountRef.current?.focus();
        return;
      }
      setError("");
      setDirection(1);
      setStep("note");
    } else if (step === "note") {
      save();
    }
  };

  const back = () => {
    const previous = steps[stepIndex - 1];
    if (!previous) return;
    setError("");
    setDirection(-1);
    setStep(previous);
  };

  const startAnother = () => {
    setWithIntro(false);
    setStep("pick");
    setDirection(-1);
    setQuery("");
    setActive(0);
    setServiceName("");
    setAmount("");
    setFrequency("monthly");
    setNote("");
    setError("");
    setResult(null);
  };

  const stepMotion = {
    custom: direction,
    variants: slide,
    initial: "initial",
    animate: "animate",
    exit: "exit",
    transition: { duration: 0.16, ease: "easeOut" },
  } as const;

  const sectionClass = "h-full overflow-y-auto px-6 pb-6 pt-8 sm:px-8";
  const titleClass = "text-[24px] font-semibold leading-[1.2] tracking-[-.03em]";
  const descClass = "mt-2 text-[15px] leading-relaxed text-[var(--cb-muted)]";

  const showBack = step !== "saved" && stepIndex > 0;
  const showFooter = step !== "pick" || withIntro;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-6">
            <motion.div
              aria-hidden="true"
              onClick={close}
              className="absolute inset-0 bg-black/45 [.cb[data-theme=dark]_&]:bg-black/65"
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
              className="relative flex h-[min(600px,calc(100dvh-24px))] w-full max-w-[480px] flex-col overflow-hidden rounded-[18px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_24px_80px_rgba(0,0,0,.28)] outline-none"
              initial={{ opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.99 }}
              transition={{ duration: 0.2, ease: [0.2, 0.75, 0.25, 1] }}
            >
              <header
                className="flex h-[72px] shrink-0 items-center justify-between px-6 sm:px-8"
                style={{ background: BAND_BG }}
              >
                <p className="text-[15px] font-semibold text-white">Ajouter un abonnement</p>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Fermer"
                  className={`grid h-9 w-9 place-items-center rounded-full bg-[#0b3a2a] text-white transition-colors hover:bg-[#082a1f] ${focusRing}`}
                >
                  <X size={17} />
                </button>
              </header>

              <div
                role="progressbar"
                aria-label="Progression"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="h-0.5 shrink-0 bg-[var(--cb-line)]"
              >
                <div
                  className="h-full bg-[#1a7a58] transition-[width] duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="relative min-h-0 flex-1">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  {step === "intro" && (
                    <motion.div key="intro" {...stepMotion} className={sectionClass}>
                      <h2 className={titleClass}>Tous tes abonnements, au même endroit</h2>
                      <p className={descClass}>
                        Ajoute chaque service avec son prix et sa fréquence de paiement pour suivre ce que tu dépenses.
                      </p>
                      <ol className="mt-8 divide-y divide-[var(--cb-line)] border-y border-[var(--cb-line)]">
                        {INTRO_STEPS.map((label, index) => (
                          <li key={label} className="flex items-center gap-4 py-3.5 text-[15px]">
                            <span className="w-4 text-[14px] tabular-nums text-[var(--cb-muted)]">{index + 1}</span>
                            <span>{label}</span>
                          </li>
                        ))}
                      </ol>
                      <p className="mt-6 flex items-center gap-2.5 text-[14px] text-[var(--cb-muted)]">
                        <Lock size={15} aria-hidden="true" />
                        Tes données restent sur cet appareil.
                      </p>
                    </motion.div>
                  )}

                  {step === "pick" && (
                    <motion.div key="pick" {...stepMotion} className="flex h-full flex-col">
                      <div className="shrink-0 px-6 pb-3 pt-8 sm:px-8">
                        <h2 className={titleClass}>Choisis un service</h2>
                        <div className="relative mt-5">
                          <Search
                            size={17}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--cb-muted)]"
                          />
                          <input
                            // Sur écran tactile on laisse la liste visible au lieu d'ouvrir le clavier.
                            autoFocus={prefersFinePointer()}
                            role="combobox"
                            aria-expanded="true"
                            aria-controls={LIST_ID}
                            aria-autocomplete="list"
                            aria-activedescendant={`subwatch-opt-${active}`}
                            aria-label="Rechercher un service ou saisir un autre nom"
                            value={query}
                            onChange={(event) => {
                              setQuery(event.target.value);
                              setActive(0);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                next();
                              } else if (event.key === "ArrowDown") {
                                event.preventDefault();
                                move(1);
                              } else if (event.key === "ArrowUp") {
                                event.preventDefault();
                                move(-1);
                              }
                            }}
                            maxLength={60}
                            autoComplete="off"
                            placeholder="Rechercher ou saisir un autre service"
                            className="h-12 w-full rounded-[10px] border border-[var(--cb-line-2)] bg-transparent pl-11 pr-4 text-[15px] outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#1a7a58]"
                          />
                        </div>
                      </div>

                      <ul
                        id={LIST_ID}
                        role="listbox"
                        aria-label="Services"
                        className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 sm:px-5"
                      >
                        {items.map((item, index) => {
                          const custom = item.id === CUSTOM_ID;
                          return (
                            <li
                              key={item.id}
                              id={`subwatch-opt-${index}`}
                              role="option"
                              aria-selected={index === active}
                              onMouseMove={() => active !== index && setActive(index)}
                              onClick={() => choose(item)}
                              className={`flex h-14 cursor-pointer items-center gap-3.5 rounded-[10px] px-3 transition-colors ${index === active ? "bg-[var(--cb-well)]" : ""}`}
                            >
                              {custom ? (
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-dashed border-[var(--cb-line-2)] text-[var(--cb-muted)]">
                                  <Plus size={16} />
                                </span>
                              ) : (
                                <SubscriptionLogo name={item.name} className="h-9 w-9 shrink-0 rounded-[10px]" />
                              )}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-medium">
                                  {custom ? `Ajouter «\u00a0${item.name}\u00a0»` : item.name}
                                </span>
                                {custom && (
                                  <span className="block text-[13px] text-[var(--cb-muted)]">Service absent de la liste</span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  )}

                  {step === "price" && (
                    <motion.div key="price" {...stepMotion} className={sectionClass}>
                      <SubscriptionLogo name={serviceName} className="h-10 w-10 rounded-[11px]" />
                      <h2 className={`${titleClass} mt-4`}>Combien coûte {serviceName} ?</h2>
                      <p className={descClass}>Indique le montant de ta facture et sa fréquence de paiement.</p>

                      <div className="mt-6">
                        <label htmlFor="subwatch-amount" className="sr-only">Montant</label>
                        <div
                          className={`flex h-16 items-center gap-2 rounded-[12px] border pl-4 pr-2 transition-colors focus-within:border-[#1a7a58] ${error ? "border-[var(--cb-down)]" : "border-[var(--cb-line-2)]"}`}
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
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                next();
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
                            className={`h-11 rounded-[8px] border border-[var(--cb-line)] bg-[var(--cb-float)] px-2.5 text-[13px] font-medium ${focusRing}`}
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

                      <fieldset className="mt-3">
                        <legend className="sr-only">Fréquence de paiement</legend>
                        <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-[var(--cb-well)] p-1">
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
                              <span className="flex h-10 items-center justify-center rounded-[7px] text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] peer-checked:bg-[var(--cb-float)] peer-checked:text-[var(--cb-text)] peer-checked:shadow-[0_1px_3px_rgba(0,0,0,.14)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--cb-text)]">
                                {item.label}
                              </span>
                            </label>
                          ))}
                        </div>
                        <p aria-live="polite" className="mt-2.5 min-h-[20px] px-1 text-[13px] text-[var(--cb-muted)]">
                          {monthlyEquivalent !== null && `Soit environ ${formatMoney(monthlyEquivalent, currency)} par mois.`}
                        </p>
                      </fieldset>
                    </motion.div>
                  )}

                  {step === "note" && (
                    <motion.div key="note" {...stepMotion} className={sectionClass}>
                      <SubscriptionLogo name={serviceName} className="h-10 w-10 rounded-[11px]" />
                      <h2 className={`${titleClass} mt-4`}>Une précision à ajouter ?</h2>
                      <p className={descClass}>
                        Facultatif. Partage, engagement, fin d’essai : note ce dont tu voudras te souvenir.
                      </p>
                      <div className="mt-6 flex items-center justify-between gap-3 border-y border-[var(--cb-line)] py-3.5 text-[14px]">
                        <span className="truncate font-medium">{serviceName}</span>
                        <span className="shrink-0 tabular-nums text-[var(--cb-muted)]">{priceSummary}</span>
                      </div>
                      <label htmlFor="subwatch-note" className="sr-only">Note</label>
                      <textarea
                        id="subwatch-note"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={4}
                        maxLength={240}
                        placeholder="Ex. partagé à deux, engagement jusqu’en mars"
                        className="mt-5 w-full resize-none rounded-[12px] border border-[var(--cb-line-2)] bg-transparent px-4 py-3 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#1a7a58]"
                      />
                      {note.length >= 200 && (
                        <p className="mt-1.5 text-right text-[12px] tabular-nums text-[var(--cb-muted)]">{note.length}/240</p>
                      )}
                    </motion.div>
                  )}

                  {step === "saved" && result && (
                    <motion.div key="saved" {...stepMotion} role="status" className={sectionClass}>
                      <div className="relative inline-block">
                        <SubscriptionLogo name={result.entry.name} className="h-14 w-14 rounded-[16px]" />
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 500, damping: 26, delay: 0.1 }}
                          className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border-[3px] border-[var(--cb-float)] bg-[#0f4a36] text-white"
                        >
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      </div>
                      <h2 className={`${titleClass} mt-5`}>
                        {result.entry.name} {result.replaced ? "mis à jour" : "ajouté"}
                      </h2>
                      <p className={descClass}>
                        {formatMoney(result.entry.amount, result.entry.currency)} {frequencyLabel(result.entry.frequency)}.
                        {result.replaced && " L’ancienne entrée a été remplacée."}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {showFooter && (
                <footer className="flex shrink-0 items-center justify-between border-t border-[var(--cb-line)] px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-5">
                  {step === "saved" ? (
                    <>
                      <button type="button" onClick={startAnother} className={ghostBtn}>
                        Ajouter un autre
                      </button>
                      <button type="button" onClick={close} className={primaryBtn}>
                        Terminer
                      </button>
                    </>
                  ) : (
                    <>
                      {showBack ? (
                        <button type="button" onClick={back} className={ghostBtn}>
                          <ArrowLeft size={15} /> Retour
                        </button>
                      ) : (
                        <span />
                      )}
                      {step !== "pick" && (
                        <button type="button" onClick={next} className={`${primaryBtn} mr-3 sm:mr-3`}>
                          {step === "intro" ? "Commencer" : step === "note" ? "Ajouter" : "Continuer"}
                        </button>
                      )}
                    </>
                  )}
                </footer>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
