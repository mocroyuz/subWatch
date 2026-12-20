import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatePresence, MotionConfig, motion, type PanInfo, type Variants } from "motion/react";
import { Check, Lock, Search, X } from "lucide-react";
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
type HeroItem = { id: string; name: string };

const INTRO_ITEMS: HeroItem[] = ["Spotify", "Deezer", "Netflix", "Notion", "ChatGPT Plus"].map((name) => ({
  id: name,
  name,
}));

// Dégradé de l'image : vert forêt en haut à gauche, blanc en bas à droite.
const HERO_BG =
  "radial-gradient(70% 65% at 100% 100%, #ffffff 0%, rgba(255,255,255,0) 72%), radial-gradient(85% 75% at 0% 0%, #06291d 0%, rgba(6,41,29,0) 78%), linear-gradient(160deg, #0d5139 0%, #2f8a68 48%, #cfe6da 100%)";

// Position, échelle et opacité des vignettes selon leur distance au centre.
const OFFSET_X = [0, 92, 170, 237];
const OFFSET_SCALE = [1, 0.86, 0.72, 0.6];
const OFFSET_OPACITY = [1, 0.95, 0.7, 0];

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]";

const primaryBtn = `h-12 rounded-[12px] bg-[#0f4a36] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#0b3a2a] active:bg-[#093022] disabled:cursor-not-allowed disabled:opacity-40 [.cb[data-theme=dark]_&]:bg-[#1f7a58] [.cb[data-theme=dark]_&]:hover:bg-[#278f69] ${focusRing}`;

const secondaryBtn = `h-12 rounded-[12px] border border-[var(--cb-line-2)] bg-[var(--cb-float)] px-5 text-[15px] font-semibold text-[var(--cb-text)] transition-colors hover:bg-[var(--cb-well)] disabled:pointer-events-none ${focusRing}`;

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

/* -------------------------------------------------------------------------- */
/*  Image d'en-tête : carrousel de logos sur dégradé                           */
/* -------------------------------------------------------------------------- */

interface HeroProps {
  items: HeroItem[];
  active: number;
  interactive: boolean;
  pill: string;
  checked: boolean;
  onClose: () => void;
  onMove: (delta: number) => void;
  onSelect: (index: number) => void;
}

function Hero({ items, active, interactive, pill, checked, onClose, onMove, onSelect }: HeroProps) {
  const onPanEnd = (_event: unknown, info: PanInfo) => {
    if (!interactive) return;
    if (info.offset.x < -40) onMove(1);
    else if (info.offset.x > 40) onMove(-1);
  };

  return (
    <div
      className="relative h-[clamp(168px,30dvh,232px)] shrink-0 overflow-hidden rounded-[18px]"
      style={{ background: HERO_BG }}
    >
      <motion.div
        id={interactive ? LIST_ID : undefined}
        role={interactive ? "listbox" : undefined}
        aria-label={interactive ? "Services" : undefined}
        aria-orientation={interactive ? "horizontal" : undefined}
        aria-hidden={interactive ? undefined : true}
        onPanEnd={onPanEnd}
        style={{ touchAction: "pan-y" }}
        className="absolute inset-0"
      >
        <AnimatePresence initial={false}>
          {items.map((item, index) => {
            const offset = index - active;
            const distance = Math.abs(offset);
            if (distance > 3) return null;
            const sign = offset < 0 ? -1 : 1;
            const target = {
              x: sign * OFFSET_X[distance],
              scale: OFFSET_SCALE[distance],
              opacity: OFFSET_OPACITY[distance],
            };
            return (
              <motion.div
                key={item.id}
                id={`subwatch-opt-${index}`}
                role={interactive ? "option" : undefined}
                aria-selected={interactive ? offset === 0 : undefined}
                aria-label={interactive ? item.name : undefined}
                onClick={interactive && distance < 3 ? () => onSelect(index) : undefined}
                initial={{ ...target, opacity: 0 }}
                animate={target}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 380, damping: 34 }}
                style={{ zIndex: 10 - distance }}
                className={`absolute left-1/2 top-[46%] -ml-[46px] -mt-[46px] grid h-[92px] w-[92px] place-items-center rounded-[26px] bg-white/95 shadow-[0_12px_30px_rgba(4,36,26,.3)] ${interactive && distance < 3 ? "cursor-pointer" : "pointer-events-none"}`}
              >
                <SubscriptionLogo name={item.name} className="h-[52px] w-[52px] rounded-[15px]" />
                {checked && offset === 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 26, delay: 0.12 }}
                    className="absolute -bottom-2 -right-2 grid h-8 w-8 place-items-center rounded-full border-[3px] border-white bg-[#0f4a36] text-white"
                  >
                    <Check size={14} strokeWidth={3} />
                  </motion.span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={pill}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="max-w-full truncate rounded-full bg-[#082a1f] px-3.5 py-1.5 text-[13px] font-medium text-white"
          >
            {pill}
          </motion.span>
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className={`absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/30 text-white transition-colors hover:bg-black/45 ${focusRing}`}
      >
        <X size={17} />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal                                                                      */
/* -------------------------------------------------------------------------- */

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
  const [serviceId, setServiceId] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ entry: SavedSubscription; replaced: boolean } | null>(null);

  const steps: Step[] = withIntro ? ["intro", "pick", "price", "note"] : ["pick", "price", "note"];
  const stepIndex = steps.indexOf(step);

  const q = normalize(query);
  const carouselItems = useMemo<HeroItem[]>(() => {
    const found = (q ? SERVICES.filter((name) => normalize(name).includes(q)) : [...SERVICES]).map((name) => ({
      id: name as string,
      name: name as string,
    }));
    const exact = SERVICES.some((name) => normalize(name) === q);
    return q && !exact ? [...found, { id: CUSTOM_ID, name: cleanName(query) }] : found;
  }, [q, query]);
  const canCreate = carouselItems.some((item) => item.id === CUSTOM_ID);
  const hasMatches = carouselItems.some((item) => item.id !== CUSTOM_ID);

  const value = parseAmount(amount);
  const monthlyEquivalent =
    value === null ? null : frequency === "weekly" ? (value * 52) / 12 : frequency === "yearly" ? value / 12 : null;
  const priceSummary = value !== null ? `${formatMoney(value, currency)} ${frequencyLabel(frequency)}` : "";

  const heroItems: HeroItem[] =
    step === "intro" ? INTRO_ITEMS : step === "pick" ? carouselItems : [{ id: serviceId, name: serviceName }];
  const heroActive = step === "intro" ? 2 : step === "pick" ? active : 0;
  const pill =
    step === "price" || step === "note" ? priceSummary || serviceName : heroItems[heroActive]?.name ?? "";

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
    setServiceId("");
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

  // Bloque le scroll de la page derrière le modal.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const move = (delta: number) =>
    setActive((index) => Math.min(Math.max(index + delta, 0), carouselItems.length - 1));

  const choose = (item: HeroItem) => {
    const name = cleanName(item.name);
    if (!name) return;
    setServiceId(item.id);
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
      const item = carouselItems[active];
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
    setServiceId("");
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

  const titleClass = "text-[22px] font-semibold leading-[1.2] tracking-[-.03em]";
  const descClass = "mt-2 text-[15px] leading-relaxed text-[var(--cb-muted)]";
  const accentText = "text-[#0f6a4b] [.cb[data-theme=dark]_&]:text-[#6fd9ae]";

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-6">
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
              className="relative flex h-[min(680px,calc(100dvh-24px))] w-full max-w-[460px] flex-col overflow-hidden rounded-[30px] border border-[var(--cb-line)] bg-[var(--cb-float)] p-3 text-[var(--cb-text)] shadow-[0_30px_90px_rgba(0,0,0,.3)] outline-none"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.99 }}
              transition={{ duration: 0.2, ease: [0.2, 0.75, 0.25, 1] }}
            >
              <Hero
                items={heroItems}
                active={heroActive}
                interactive={step === "pick"}
                pill={pill}
                checked={step === "saved"}
                onClose={close}
                onMove={move}
                onSelect={setActive}
              />

              <div className="relative min-h-0 flex-1">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  {step === "intro" && (
                    <motion.div key="intro" {...stepMotion} className="h-full overflow-y-auto px-3 pb-4 pt-5">
                      <h2 className={titleClass}>Tous tes abonnements, au même endroit</h2>
                      <p className={descClass}>
                        Ajoute chaque service avec son prix et sa fréquence de paiement pour suivre ce que tu dépenses.
                      </p>
                      <div className="mt-5 flex min-h-12 items-center gap-3 rounded-[12px] bg-[var(--cb-well)]/70 px-4 text-[14px] font-medium">
                        <Lock size={16} className={accentText} aria-hidden="true" />
                        <span>Tes données restent sur cet appareil.</span>
                      </div>
                    </motion.div>
                  )}

                  {step === "pick" && (
                    <motion.div key="pick" {...stepMotion} className="h-full overflow-y-auto px-3 pb-4 pt-5">
                      <h2 className={titleClass}>Choisis un service</h2>
                      <p className={descClass}>
                        Fais défiler les logos ou tape un nom. Pas dans la liste ? Tu peux l’ajouter toi-même.
                      </p>
                      <div className="relative mt-5">
                        <Search
                          size={17}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--cb-muted)]"
                        />
                        <input
                          // Sur écran tactile on laisse le carrousel visible au lieu d'ouvrir le clavier.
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
                          className="h-12 w-full rounded-[12px] border border-transparent bg-[var(--cb-well)]/70 pl-11 pr-4 text-[15px] outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#1a7a58]"
                        />
                      </div>
                      {canCreate && hasMatches && (
                        <button
                          type="button"
                          onClick={() => setActive(carouselItems.length - 1)}
                          className={`mt-3 rounded-[6px] text-left text-[14px] font-medium ${accentText} ${focusRing}`}
                        >
                          Ajouter «&nbsp;{cleanName(query)}&nbsp;» comme nouveau service
                        </button>
                      )}
                    </motion.div>
                  )}

                  {step === "price" && (
                    <motion.div key="price" {...stepMotion} className="h-full overflow-y-auto px-3 pb-4 pt-5">
                      <h2 className={titleClass}>Combien coûte {serviceName} ?</h2>
                      <p className={descClass}>Indique le montant de ta facture et sa fréquence de paiement.</p>

                      <div className="mt-5">
                        <label htmlFor="subwatch-amount" className="sr-only">Montant</label>
                        <div
                          className={`flex h-16 items-center gap-2 rounded-[14px] border bg-[var(--cb-well)]/50 pl-4 pr-2 transition-colors focus-within:border-[#1a7a58] ${error ? "border-[var(--cb-down)]" : "border-[var(--cb-line-2)]"}`}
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

                      <fieldset className="mt-3">
                        <legend className="sr-only">Fréquence de paiement</legend>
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
                        <p aria-live="polite" className="mt-2.5 min-h-[20px] px-1 text-[13px] text-[var(--cb-muted)]">
                          {monthlyEquivalent !== null && `Soit environ ${formatMoney(monthlyEquivalent, currency)} par mois.`}
                        </p>
                      </fieldset>
                    </motion.div>
                  )}

                  {step === "note" && (
                    <motion.div key="note" {...stepMotion} className="h-full overflow-y-auto px-3 pb-4 pt-5">
                      <h2 className={titleClass}>Une précision à ajouter ?</h2>
                      <p className={descClass}>
                        Facultatif. Partage, engagement, fin d’essai : note ce dont tu voudras te souvenir.
                      </p>
                      <div className="mt-5 flex min-h-12 items-center justify-between gap-3 rounded-[12px] bg-[var(--cb-well)]/70 px-4 text-[14px]">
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
                        className="mt-3 w-full resize-none rounded-[14px] border border-[var(--cb-line-2)] bg-[var(--cb-well)]/50 px-4 py-3 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#1a7a58]"
                      />
                      {note.length >= 200 && (
                        <p className="mt-1.5 text-right text-[12px] tabular-nums text-[var(--cb-muted)]">{note.length}/240</p>
                      )}
                    </motion.div>
                  )}

                  {step === "saved" && result && (
                    <motion.div key="saved" {...stepMotion} role="status" className="h-full overflow-y-auto px-3 pb-4 pt-5">
                      <h2 className={titleClass}>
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

              <footer className="-mx-3 -mb-3 shrink-0 border-t border-[var(--cb-line)] px-6 pb-5 pt-4">
                {step === "saved" ? (
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={startAnother} className={secondaryBtn}>
                      Ajouter un autre
                    </button>
                    <button type="button" onClick={close} className={primaryBtn}>
                      Terminer
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={back}
                      disabled={stepIndex === 0}
                      aria-hidden={stepIndex === 0 ? true : undefined}
                      tabIndex={stepIndex === 0 ? -1 : undefined}
                      className={`${secondaryBtn} ${stepIndex === 0 ? "invisible" : ""}`}
                    >
                      Précédent
                    </button>
                    <div role="img" aria-label={`Étape ${stepIndex + 1} sur ${steps.length}`} className="flex items-center gap-1.5">
                      {steps.map((name, index) => (
                        <span
                          key={name}
                          className={`h-1.5 rounded-full transition-all duration-200 ${index === stepIndex ? "w-4 bg-[var(--cb-text)]" : "w-1.5 bg-[var(--cb-line-2)]"}`}
                        />
                      ))}
                    </div>
                    <button type="button" onClick={next} className={primaryBtn}>
                      {step === "intro" ? "Commencer" : step === "note" ? "Ajouter" : "Continuer"}
                    </button>
                  </div>
                )}
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
