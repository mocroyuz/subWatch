import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useAnimationControls,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { ArrowLeft, Check, Lock, Plus, Search, X } from "lucide-react";
import { SubscriptionLogo } from "./subscriptionLogos";
import { Calendar } from "../ui/Calendar";

type IntroMode = "auto" | "always" | "never";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
  onSave: (subscription: SavedSubscription) => Promise<{ replaced: boolean }>;
  /**
   * "auto"   : l'intro ne s'affiche qu'à la première ouverture (défaut)
   * "always" : l'intro s'affiche à chaque ouverture
   * "never"  : pas d'intro
   */
  intro?: IntroMode;
  /** Si défini à l'ouverture, le modal modifie cet abonnement (le service ne change pas). */
  editing?: { name: string; amount: number; currency: string; note: string; frequency: string; lastPaymentDate?: string | null; startDate?: string | null; endDate?: string | null; calendarColor?: string | null } | null;
}

const SEEN_KEY = "subwatch-onboarding-seen";
const CUSTOM_ID = "__custom__";

const SERVICES = [
  "Netflix", "Crunchyroll", "Spotify", "Deezer", "YouTube Premium", "Disney+", "Amazon Prime",
  "iCloud+", "Google One", "Dropbox", "ChatGPT Plus", "Claude Pro", "Gemini Advanced",
  "Adobe Creative Cloud", "Canva Pro", "Xbox Game Pass", "PlayStation Plus",
  "Notion", "Obsidian", "Audible", "Storytel", "Fitness Park", "Basic-Fit", "Keepcool",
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

const TAGS = ["Partagé", "Essai gratuit", "Engagement"];
const CALENDAR_COLORS = ["#E50914", "#1DB954", "#1877F2", "#F7D11E", "#FF6D00", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B"];
const SERVICE_COLORS: Record<string, string> = {
  Netflix: "#E50914", Spotify: "#1DB954", Deezer: "#7C3AED", "YouTube Premium": "#FF0033",
  "Disney+": "#113CCF", "Amazon Prime": "#00A8E0", "iCloud+": "#5C9AE8", "Google One": "#4285F4",
  Dropbox: "#0061FF", "ChatGPT Plus": "#10A37F", "Claude Pro": "#D97757",
  "Gemini Advanced": "#4285F4", "Adobe Creative Cloud": "#EB1000", "Canva Pro": "#7D2AE8",
  "Xbox Game Pass": "#107C10", "PlayStation Plus": "#003791", Notion: "#111111",
};
function calendarColorFor(name: string) {
  const known = SERVICE_COLORS[name];
  if (known) return known;
  const hash = [...name.toLowerCase()].reduce((value, char) => value * 31 + char.charCodeAt(0), 7);
  return CALENDAR_COLORS[Math.abs(hash) % CALENDAR_COLORS.length] ?? "#F7D11E";
}

type Frequency = typeof FREQUENCIES[number]["value"];
type SavedSubscription = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: Frequency;
  lastPaymentDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  calendarColor?: string | null;
};
type Step = "intro" | "pick" | "price" | "date" | "note" | "saved";
type Item = { id: string; name: string };

// Dégradé de l'intro et de la célébration : vert forêt vers blanc (ou vers le fond du modal en thème sombre).
const HERO_BG =
  "#171717";

const PREVIEW_ROWS = [
  { name: "Netflix", price: "15,99 €", x: -22 },
  { name: "Spotify", price: "10,99 €", x: 16 },
  { name: "iCloud+", price: "2,99 €", x: -8 },
];

const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2) * 0.2;
  const distance = 78 + (i % 3) * 24;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: 6 + (i % 3) * 2,
    color: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#f5d247" : "#f7d11e",
    round: i % 2 === 0,
  };
});

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]";

// Chaque écran glisse dans le sens de la navigation, puis ses blocs apparaissent l'un après l'autre.
const stepVariants: Variants = {
  initial: (direction: number) => ({ opacity: 0, x: direction * 18 }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.22, ease: "easeOut", staggerChildren: 0.05, delayChildren: 0.04 },
  },
  exit: (direction: number) => ({ opacity: 0, x: direction * -18, transition: { duration: 0.12 } }),
};

const rise: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.24, ease: "easeOut" } },
};

/** Date locale au format AAAA-MM-JJ, décalée de `offset` jours. */
const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
/*  Pièces visuelles                                                           */
/* -------------------------------------------------------------------------- */

function HeroLayer() {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[var(--hero-h)] overflow-hidden"
      style={{ background: HERO_BG }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <motion.span
        className="absolute -left-16 -top-20 h-[320px] w-[320px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(247,209,30,.55), transparent 65%)" }}
        animate={{ x: [0, 40, 0], y: [0, 24, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className="absolute -bottom-16 -right-20 h-[300px] w-[300px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(255,255,255,.55), transparent 65%)" }}
        animate={{ x: [0, -36, 0], y: [0, -20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
}

// Aperçu du produit : trois abonnements qui flottent doucement.
function IntroVisual() {
  return (
    <div aria-hidden="true" className="flex h-full flex-col items-center justify-center gap-2">
      {PREVIEW_ROWS.map((row, index) => (
        <motion.div
          key={row.name}
          style={{ x: row.x }}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.25 + index * 0.12 }}
        >
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4 + index * 0.7, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-11 w-[272px] max-w-[78vw] items-center gap-3 rounded-[13px] bg-white px-3 shadow-[0_10px_28px_rgba(0,0,0,.28)]"
          >
            <SubscriptionLogo name={row.name} className="h-7 w-7 shrink-0 rounded-[8px]" />
            <span className="flex-1 text-[14px] font-medium text-[#1a1a1a]">{row.name}</span>
            <span className="text-[14px] tabular-nums text-[#5c5c5c]">{row.price}</span>
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}

function SavedVisual({ name, reduce }: { name: string; reduce: boolean }) {
  return (
    <div aria-hidden="true" className="relative grid h-full place-items-center">
      {!reduce && (
        <>
          <motion.span
            className="absolute left-1/2 top-1/2 -ml-12 -mt-12 h-24 w-24 rounded-full border-2 border-white/70"
            initial={{ scale: 0.6, opacity: 0.9 }}
            animate={{ scale: 2.4, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          />
          {PARTICLES.map((particle, index) => (
            <motion.span
              key={index}
              className={`absolute left-1/2 top-1/2 ${particle.round ? "rounded-full" : "rounded-[2px]"}`}
              style={{
                width: particle.size,
                height: particle.size,
                marginLeft: -particle.size / 2,
                marginTop: -particle.size / 2,
                background: particle.color,
              }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{ x: particle.x, y: particle.y, scale: [0, 1, 0.6], opacity: [1, 1, 0] }}
              transition={{ duration: 0.9, delay: 0.28, ease: "easeOut" }}
            />
          ))}
        </>
      )}
      <motion.div
        initial={{ scale: 0, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.08 }}
        className="relative grid h-[88px] w-[88px] place-items-center rounded-[24px] bg-white shadow-[0_14px_36px_rgba(0,0,0,.32)]"
      >
        <SubscriptionLogo name={name} className="h-14 w-14 rounded-[16px]" />
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 24, delay: 0.4 }}
          className="absolute -bottom-2 -right-2 grid h-8 w-8 place-items-center rounded-full border-[3px] border-white bg-[#2d2d2d] text-white"
        >
          <Check size={14} strokeWidth={3} />
        </motion.span>
      </motion.div>
    </div>
  );
}

function CountUp({ to, currency, reduce }: { to: number; currency: string; reduce: boolean }) {
  const [shown, setShown] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) {
      setShown(to);
      return;
    }
    const controls = animate(0, to, { duration: 0.9, delay: 0.25, ease: "easeOut", onUpdate: setShown });
    return () => controls.stop();
  }, [to, reduce]);
  return <>{formatMoney(shown, currency)}</>;
}

function ServiceTile({
  item,
  selected,
  onSelect,
  onOpen,
}: {
  item: Item;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  const custom = item.id === CUSTOM_ID;
  return (
    <motion.button
      layout="position"
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      onDoubleClick={onOpen}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={`relative flex h-[104px] flex-col items-center justify-center gap-2.5 rounded-[14px] border-2 px-2 text-center transition-colors ${selected ? "border-[#f7d11e] bg-[#f7d11e]/25" : "border-transparent bg-[var(--cb-well)]/60 hover:bg-[var(--cb-well)]"} ${focusRing}`}
    >
      <motion.span animate={{ scale: selected ? 1.08 : 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
        {custom ? (
          <span className="grid h-11 w-11 place-items-center rounded-[12px] border border-dashed border-[var(--cb-line-2)] text-[var(--cb-muted)]">
            <Plus size={18} />
          </span>
        ) : (
          <SubscriptionLogo name={item.name} className="h-11 w-11 rounded-[12px]" />
        )}
      </motion.span>
      <span
        className={`line-clamp-2 w-full break-words text-[12px] leading-[1.25] ${selected ? "font-medium text-[var(--cb-text)]" : "text-[var(--cb-muted)]"}`}
      >
        {custom ? `Ajouter «\u00a0${item.name}\u00a0»` : item.name}
      </span>
      <AnimatePresence>
        {selected && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 24 }}
            className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[#f7d11e] text-[#171717]"
          >
            <Check size={11} strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal                                                                      */
/* -------------------------------------------------------------------------- */

export function CorbelAddSubscriptionModal({
  open,
  onClose,
  triggerRef,
  onSave,
  intro = "auto",
  editing = null,
}: CorbelAddSubscriptionModalProps) {
  const reduce = useReducedMotion() ?? false;
  const panel = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();
  const [withIntro, setWithIntro] = useState(() => decideIntro(intro));
  const [step, setStep] = useState<Step>(() => (withIntro ? "intro" : "pick"));
  const [direction, setDirection] = useState(1);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [serviceName, setServiceName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [note, setNote] = useState("");
  const [lastPayment, setLastPayment] = useState("");
  const [startDate, setStartDate] = useState(isoDay());
  const [endDate, setEndDate] = useState("");
  const [calendarColor, setCalendarColor] = useState("#F7D11E");
  const [result, setResult] = useState<{ entry: SavedSubscription; replaced: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  // Ouverture en mode modification : on saute le choix du service et on pré-remplit les champs.
  useLayoutEffect(() => {
    if (!open || !editing) return;
    setEditMode(true);
    setWithIntro(false);
    setStep("price");
    setDirection(1);
    setSelectedId(editing.name);
    setServiceName(editing.name);
    setAmount(String(editing.amount).replace(".", ","));
    setCurrency(editing.currency);
    setFrequency(FREQUENCIES.some((f) => f.value === editing.frequency) ? (editing.frequency as Frequency) : "monthly");
    setNote(editing.note);
    setLastPayment(editing.lastPaymentDate ?? "");
    setStartDate(editing.startDate ?? "");
    setEndDate(editing.endDate ?? "");
    setCalendarColor(editing.calendarColor ?? calendarColorFor(editing.name));
  }, [open, editing]);

  const q = normalize(query);
  const items = useMemo<Item[]>(() => {
    const found = (q ? SERVICES.filter((name) => normalize(name).includes(q)) : [...SERVICES]).map((name) => ({
      id: name as string,
      name: name as string,
    }));
    const exact = SERVICES.some((name) => normalize(name) === q);
    return q && !exact ? [{ id: CUSTOM_ID, name: cleanName(query) }, ...found] : found;
  }, [q, query]);
  const selectedItem = items.find((item) => item.id === selectedId) ?? null;

  const value = parseAmount(amount);
  const invalidAmount = amount.trim() !== "" && value === null;
  const monthlyEquivalent =
    value === null ? null : frequency === "weekly" ? (value * 52) / 12 : frequency === "yearly" ? value / 12 : null;
  const priceSummary = value !== null ? `${formatMoney(value, currency)} ${frequencyLabel(frequency)}` : "";

  const barSteps: Step[] = editMode ? ["price", "date", "note"] : ["pick", "price", "date", "note"];
  const invalidDate = lastPayment !== "" && (lastPayment < "2000-01-01" || lastPayment > isoDay());
  const invalidPeriod = Boolean(startDate && endDate && endDate < startDate);
  const barIndex = barSteps.indexOf(step);
  const progress = ((barIndex + 1) / (barSteps.length + 1)) * 100;
  const onDark = step === "intro" || step === "saved";
  const showBack = (step === "price" && !editMode) || step === "date" || step === "note" || (step === "pick" && withIntro);
  const canContinue = step === "pick" ? selectedItem !== null : step === "price" ? value !== null : step === "date" ? lastPayment !== "" && !invalidDate : step === "note" ? !invalidPeriod : true;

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
    setSelectedId(null);
    setServiceName("");
    setAmount("");
    setCurrency("EUR");
    setFrequency("monthly");
    setNote("");
    setLastPayment("");
    setStartDate(isoDay());
    setEndDate("");
    setCalendarColor("#F7D11E");
    setResult(null);
    setSaving(false);
    setSaveError(null);
    setEditMode(false);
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

  // Échap pour fermer, Tab piégé dans le modal.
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

  // Bloque le scroll de la page derrière le modal.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const advance = (item: Item) => {
    const name = cleanName(item.name);
    if (!name) return;
    setSelectedId(item.id);
    setServiceName(name);
    setCalendarColor(calendarColorFor(name));
    setStartDate(isoDay());
    setEndDate("");
    setDirection(1);
    setStep("price");
  };

  const save = async () => {
    if (value === null || !serviceName || saving || invalidPeriod) return;

    const entry: SavedSubscription = {
      name: serviceName,
      amount: value,
      currency,
      note: note.trim(),
      frequency,
      // En modification, on n'envoie la date que si elle a changé.
      lastPaymentDate: editMode
        ? lastPayment === (editing?.lastPaymentDate ?? "") ? undefined : lastPayment || null
        : lastPayment || undefined,
      // Les dates de période et la couleur se règlent depuis le formulaire de modification.
      startDate: editMode
        ? startDate === (editing?.startDate ?? "") ? undefined : startDate || null
        : undefined,
      endDate: editMode
        ? endDate === (editing?.endDate ?? "") ? undefined : endDate || null
        : undefined,
      calendarColor: editMode
        ? calendarColor === (editing?.calendarColor ?? calendarColorFor(editing?.name ?? serviceName)) ? undefined : calendarColor
        : undefined,
    };

    setSaving(true);
    setSaveError(null);
    try {
      const { replaced } = await onSave(entry);
      setResult({ entry, replaced });
      setDirection(1);
      setStep("saved");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Impossible d'enregistrer cet abonnement. Réessaie.");
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (step === "intro") {
      setDirection(1);
      setStep("pick");
    } else if (step === "pick") {
      if (selectedItem) advance(selectedItem);
    } else if (step === "price") {
      if (value === null) {
        if (!reduce) shake.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.35 } });
        amountRef.current?.focus();
        return;
      }
      setDirection(1);
      setStep("date");
    } else if (step === "date") {
      if (invalidDate) return;
      setDirection(1);
      setStep("note");
    } else if (step === "note") {
      save();
    }
  };

  const back = () => {
    setDirection(-1);
    setStep(step === "note" ? "date" : step === "date" ? "price" : step === "price" ? "pick" : "intro");
  };

  const skipDate = () => {
    setLastPayment(editMode ? editing?.lastPaymentDate ?? "" : "");
    setDirection(1);
    setStep("note");
  };

  const startAnother = () => {
    setWithIntro(false);
    setStep("pick");
    setDirection(-1);
    setQuery("");
    setSelectedId(null);
    setServiceName("");
    setAmount("");
    setFrequency("monthly");
    setNote("");
    setLastPayment("");
    setStartDate(isoDay());
    setEndDate("");
    setCalendarColor("#F7D11E");
    setResult(null);
  };

  const addTag = (tag: string) => {
    if (note.toLowerCase().includes(tag.toLowerCase())) return;
    const joined = note.trim() ? `${note.trim()}, ${tag.toLowerCase()}` : tag;
    setNote(joined.slice(0, 240));
  };

  const stepMotion = {
    custom: direction,
    variants: stepVariants,
    initial: "initial",
    animate: "animate",
    exit: "exit",
  } as const;

  const titleClass = "text-[26px] font-semibold leading-[1.15] tracking-[-.035em]";
  const descClass = "mt-2.5 text-[15px] leading-relaxed text-[var(--cb-muted)]";
  const pad = "px-6 sm:px-8";
  const iconBtn = `grid h-9 w-9 place-items-center rounded-full transition-colors ${focusRing} ${
    onDark
      ? "bg-white/15 text-white hover:bg-white/25"
      : "text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
  }`;
  const hint =
    step === "pick" || step === "price" ? "Entrée ↵" : step === "note" ? "Ctrl + Entrée" : "";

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
              transition={{ duration: 0.2 }}
            />

            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label={editMode ? "Modifier un abonnement" : "Ajouter un abonnement"}
              tabIndex={-1}
              className="relative flex h-[min(660px,calc(100dvh-24px))] w-full max-w-[480px] flex-col overflow-hidden rounded-[22px] border border-[var(--cb-line)] bg-[var(--cb-float)] text-[var(--cb-text)] shadow-[0_28px_90px_rgba(0,0,0,.32)] outline-none [--hero-h:clamp(216px,36dvh,290px)]"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            >
              <AnimatePresence>{onDark && <HeroLayer key="hero" />}</AnimatePresence>

              <header className="relative z-10 flex h-16 shrink-0 items-center gap-3 px-4">
                <div className="h-9 w-9 shrink-0">
                  {showBack && (
                    <button type="button" onClick={back} aria-label="Retour" className={iconBtn}>
                      <ArrowLeft size={19} />
                    </button>
                  )}
                </div>
                <motion.div
                  role="progressbar"
                  aria-label={`Étape ${Math.max(barIndex, 0) + 1} sur ${barSteps.length}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  animate={{ opacity: onDark ? 0 : 1 }}
                  transition={{ duration: 0.2 }}
                  className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--cb-well)]"
                >
                  <motion.div
                    className="relative h-full rounded-full bg-[#f7d11e]"
                    animate={{ width: `${progress}%` }}
                    transition={{ type: "spring", stiffness: 220, damping: 28 }}
                  >
                    <span className="absolute inset-x-2 top-[3px] h-[3px] rounded-full bg-white/30" />
                  </motion.div>
                </motion.div>
                <button type="button" onClick={close} aria-label="Fermer" className={iconBtn}>
                  <X size={18} />
                </button>
              </header>

              <div className="relative z-10 min-h-0 flex-1">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  {step === "intro" && (
                    <motion.div key="intro" {...stepMotion} className="h-full overflow-y-auto">
                      <motion.div variants={rise} className="h-[calc(var(--hero-h)-64px)]">
                        <IntroVisual />
                      </motion.div>
                      <div className={`${pad} pb-4 pt-6`}>
                        <motion.h2 variants={rise} className={titleClass}>
                          Garde un œil sur tous tes abonnements
                        </motion.h2>
                        <motion.p variants={rise} className={descClass}>
                          Ajoute un service, son prix et sa fréquence de paiement. Tu sauras toujours ce que tu dépenses.
                        </motion.p>
                        <motion.p variants={rise} className="mt-4 flex items-center gap-2 text-[13px] text-[var(--cb-muted)]">
                          <Lock size={14} aria-hidden="true" />
                          Tes abonnements sont enregistrés dans ton compte SubWatch.
                        </motion.p>
                      </div>
                    </motion.div>
                  )}

                  {step === "pick" && (
                    <motion.div key="pick" {...stepMotion} className={`flex h-full flex-col pt-2 ${pad}`}>
                      <motion.div variants={rise} className="shrink-0">
                        <h2 className={titleClass}>Quel abonnement veux-tu ajouter ?</h2>
                        <div className="relative mt-5">
                          <Search
                            size={17}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--cb-muted)]"
                          />
                          <input
                            // Sur écran tactile on laisse la grille visible au lieu d'ouvrir le clavier.
                            autoFocus={prefersFinePointer()}
                            aria-label="Rechercher un service ou saisir un autre nom"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter") return;
                              event.preventDefault();
                              const item = selectedItem ?? items[0];
                              if (item) advance(item);
                            }}
                            maxLength={60}
                            autoComplete="off"
                            placeholder="Rechercher ou saisir un autre service"
                            className="h-12 w-full rounded-[12px] border-2 border-transparent bg-[var(--cb-well)]/60 pl-11 pr-4 text-[15px] outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#f7d11e] focus:bg-transparent"
                          />
                        </div>
                      </motion.div>
                      <motion.div
                        variants={rise}
                        className="-mx-2 mt-4 min-h-0 flex-1 overflow-y-auto px-2 pt-1"
                        style={{
                          maskImage: "linear-gradient(to bottom, black calc(100% - 28px), transparent)",
                          WebkitMaskImage: "linear-gradient(to bottom, black calc(100% - 28px), transparent)",
                        }}
                      >
                        <div role="radiogroup" aria-label="Services" className="relative grid grid-cols-3 gap-2.5 pb-7">
                          <AnimatePresence mode="popLayout" initial={false}>
                            {items.map((item) => (
                              <ServiceTile
                                key={item.id}
                                item={item}
                                selected={item.id === selectedId}
                                onSelect={() => setSelectedId(item.id)}
                                onOpen={() => advance(item)}
                              />
                            ))}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}

                  {step === "price" && (
                    <motion.div key="price" {...stepMotion} className={`h-full overflow-y-auto pt-2 text-center ${pad}`}>
                      <motion.div variants={rise} className="mx-auto grid h-14 w-14 place-items-center">
                        <SubscriptionLogo name={serviceName} className="h-14 w-14 rounded-[16px]" />
                      </motion.div>
                      <motion.h2 variants={rise} className={`${titleClass} mt-5`}>
                        Combien coûte {serviceName} ?
                      </motion.h2>

                      <motion.div variants={rise}>
                        <motion.div
                          animate={shake}
                          className="mx-auto mt-7 flex w-fit max-w-full items-end justify-center gap-3 border-b-2 border-[var(--cb-line-2)] pb-2 transition-colors focus-within:border-[#f7d11e]"
                        >
                          <label htmlFor="subwatch-amount" className="sr-only">Montant</label>
                          <input
                            ref={amountRef}
                            id="subwatch-amount"
                            autoFocus
                            inputMode="decimal"
                            autoComplete="off"
                            value={amount}
                            onChange={(event) => {
                              // Chiffres, une virgule ou un point, deux décimales maximum.
                              if (/^\d*[.,]?\d{0,2}$/.test(event.target.value)) setAmount(event.target.value);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                next();
                              }
                            }}
                            aria-invalid={invalidAmount ? true : undefined}
                            aria-describedby={invalidAmount ? "subwatch-amount-error" : undefined}
                            placeholder="0,00"
                            style={{ width: `${Math.min(Math.max(amount.length, 4), 9)}ch` }}
                            className="max-w-[260px] bg-transparent text-center text-[56px] font-semibold leading-none tabular-nums tracking-[-.04em] outline-none placeholder:text-[var(--cb-faint)]"
                          />
                          <select
                            value={currency}
                            onChange={(event) => setCurrency(event.target.value)}
                            aria-label="Devise"
                            className={`mb-1 h-9 rounded-full bg-[var(--cb-well)] px-3 text-[13px] font-medium ${focusRing}`}
                          >
                            {CURRENCIES.map((item) => (
                              <option key={item.code} value={item.code}>{item.symbol} {item.code}</option>
                            ))}
                          </select>
                        </motion.div>
                        {invalidAmount && (
                          <p id="subwatch-amount-error" role="alert" className="mt-3 text-[13px] font-medium text-[var(--cb-down)]">
                            Saisis un montant supérieur à 0.
                          </p>
                        )}
                      </motion.div>

                      <motion.fieldset variants={rise} className="mt-8">
                        <legend className="sr-only">Fréquence de paiement</legend>
                        <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-[var(--cb-well)] p-1">
                          {FREQUENCIES.map((item) => {
                            const active = frequency === item.value;
                            return (
                              <label key={item.value} className="relative cursor-pointer">
                                <input
                                  type="radio"
                                  name="subwatch-frequency"
                                  value={item.value}
                                  checked={active}
                                  onChange={() => setFrequency(item.value)}
                                  className="peer sr-only"
                                />
                                {active && (
                                  <motion.span
                                    layoutId="subwatch-frequency-pill"
                                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                    className="absolute inset-0 rounded-[9px] bg-[var(--cb-float)] shadow-[0_1px_3px_rgba(0,0,0,.16)]"
                                  />
                                )}
                                <span className="pointer-events-none absolute inset-0 rounded-[9px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--cb-text)]" />
                                <span
                                  className={`relative flex h-10 items-center justify-center text-[14px] font-medium transition-colors ${active ? "text-[var(--cb-text)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]"}`}
                                >
                                  {item.label}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <div aria-live="polite">
                          <AnimatePresence initial={false}>
                            {monthlyEquivalent !== null && (
                              <motion.p
                                key="equivalent"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden pt-3 text-[14px] text-[var(--cb-muted)]"
                              >
                                Soit environ {formatMoney(monthlyEquivalent, currency)} par mois.
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.fieldset>
                    </motion.div>
                  )}

                  {step === "date" && (
                    <motion.div key="date" {...stepMotion} className={`h-full overflow-y-auto pt-2 ${pad}`}>
                      <motion.div variants={rise} className="inline-flex max-w-full items-center gap-2.5 rounded-full bg-[var(--cb-well)] py-1.5 pl-1.5 pr-4">
                        <SubscriptionLogo name={serviceName} className="h-7 w-7 shrink-0 rounded-full" />
                        <span className="truncate text-[14px] font-medium">{serviceName}</span>
                        <span className="shrink-0 text-[14px] tabular-nums text-[var(--cb-muted)]">{priceSummary}</span>
                      </motion.div>
                      <motion.h2 variants={rise} className={`${titleClass} mt-5`}>
                        Quand a eu lieu ton dernier paiement ?
                      </motion.h2>
                      <motion.p variants={rise} className={descClass}>
                        Il sert à placer les paiements dans le calendrier. Tu peux passer cette question.
                      </motion.p>
                      <motion.div variants={rise}>
                        <Calendar
                          value={lastPayment}
                          onChange={setLastPayment}
                          minDate="2000-01-01"
                          maxDate={isoDay()}
                        />
                        {invalidDate && <p role="alert" className="mt-3 text-[13px] font-medium text-[var(--cb-down)]">Choisis une date passée ou celle d’aujourd’hui.</p>}
                      </motion.div>
                    </motion.div>
                  )}

                  {step === "note" && (
                    <motion.div key="note" {...stepMotion} className={`h-full overflow-y-auto pt-2 ${pad}`}>
                      <motion.div
                        variants={rise}
                        className="inline-flex max-w-full items-center gap-2.5 rounded-full bg-[var(--cb-well)] py-1.5 pl-1.5 pr-4"
                      >
                        <SubscriptionLogo name={serviceName} className="h-7 w-7 shrink-0 rounded-full" />
                        <span className="truncate text-[14px] font-medium">{serviceName}</span>
                        <span className="shrink-0 text-[14px] tabular-nums text-[var(--cb-muted)]">{priceSummary}</span>
                      </motion.div>
                      {editMode && (
                        <motion.section variants={rise} className="mt-5 rounded-[14px] bg-[var(--cb-well)]/55 p-3.5 text-left">
                          <div className="flex items-center justify-between gap-3">
                            <h3 className="text-[13px] font-semibold">Période de l’abonnement</h3>
                            <span className="text-[11px] text-[var(--cb-muted)]">Fin facultative</span>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2.5">
                            <label className="min-w-0 text-[11px] font-medium text-[var(--cb-muted)]">
                              Début
                              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-[9px] border border-[var(--cb-line-2)] bg-[var(--cb-float)] px-2 text-[12px] text-[var(--cb-text)]" />
                            </label>
                            <label className="min-w-0 text-[11px] font-medium text-[var(--cb-muted)]">
                              Fin
                              <input type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-[9px] border border-[var(--cb-line-2)] bg-[var(--cb-float)] px-2 text-[12px] text-[var(--cb-text)]" />
                            </label>
                          </div>
                          {invalidPeriod && <p role="alert" className="mt-2 text-[11px] font-medium text-[var(--cb-down)]">La date de fin doit être après la date de début.</p>}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[var(--cb-muted)]">Couleur dans le calendrier</span>
                            <div className="flex items-center gap-1.5">
                              {CALENDAR_COLORS.map((color) => (
                                <button key={color} type="button" aria-label={`Choisir la couleur ${color}`} aria-pressed={calendarColor === color} onClick={() => setCalendarColor(color)} className={`grid size-6 place-items-center rounded-full border-2 transition ${calendarColor === color ? "border-[var(--cb-text)] scale-110" : "border-transparent"}`} style={{ backgroundColor: color }}>
                                  {calendarColor === color && <Check size={11} className="text-white drop-shadow" strokeWidth={3} />}
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.section>
                      )}
                      <motion.h2 variants={rise} className={`${titleClass} mt-5`}>
                        Un détail à retenir ?
                      </motion.h2>
                      <motion.p variants={rise} className={descClass}>
                        C’est facultatif. Une note t’aidera à te souvenir pourquoi tu paies ce service.
                      </motion.p>
                      <motion.div variants={rise}>
                        <label htmlFor="subwatch-note" className="sr-only">Note</label>
                        <textarea
                          id="subwatch-note"
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                              event.preventDefault();
                              next();
                            }
                          }}
                          rows={3}
                          maxLength={240}
                          placeholder="Ex. partagé à deux, engagement jusqu’en mars"
                          className="mt-5 w-full resize-none rounded-[14px] border-2 border-transparent bg-[var(--cb-well)]/60 px-4 py-3 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-[var(--cb-muted)] focus:border-[#f7d11e] focus:bg-transparent"
                        />
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {TAGS.map((tag) => {
                            const used = note.toLowerCase().includes(tag.toLowerCase());
                            return (
                              <motion.button
                                key={tag}
                                type="button"
                                onClick={() => addTag(tag)}
                                disabled={used}
                                whileTap={{ scale: 0.94 }}
                                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${used ? "border-[#f7d11e] bg-[#f7d11e]/25 text-[var(--cb-text)]" : "border-[var(--cb-line-2)] text-[var(--cb-muted)] hover:border-[var(--cb-text)]/40 hover:text-[var(--cb-text)]"} ${focusRing}`}
                              >
                                {used ? <Check size={13} strokeWidth={3} /> : <Plus size={13} />}
                                {tag}
                              </motion.button>
                            );
                          })}
                          {note.length >= 200 && (
                            <span className="ml-auto text-[12px] tabular-nums text-[var(--cb-muted)]">{note.length}/240</span>
                          )}
                        </div>
                      </motion.div>
                    </motion.div>
                  )}

                  {step === "saved" && result && (
                    <motion.div key="saved" {...stepMotion} role="status" className="h-full overflow-y-auto">
                      <motion.div variants={rise} className="h-[calc(var(--hero-h)-64px)]">
                        <SavedVisual name={result.entry.name} reduce={reduce} />
                      </motion.div>
                      <div className={`${pad} pb-4 pt-6 text-center`}>
                        <motion.h2 variants={rise} className={titleClass}>
                          {result.entry.name} {result.replaced ? "mis à jour" : "ajouté"}
                        </motion.h2>
                        <motion.p variants={rise} className={descClass}>
                          <span className="tabular-nums">
                            <CountUp to={result.entry.amount} currency={result.entry.currency} reduce={reduce} />
                          </span>{" "}
                          {frequencyLabel(result.entry.frequency)}.
                          {result.replaced && " L’ancienne entrée a été remplacée."}
                        </motion.p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <footer className={`relative z-10 min-h-[116px] shrink-0 pb-5 pt-3 ${pad}`}>
                {step === "saved" ? (
                  <>
                    <button type="button" onClick={close} className={ctaClass(true)}>
                      Terminer
                    </button>
                    {!editMode && (
                      <button
                        type="button"
                        onClick={startAnother}
                        className={`mt-2 h-7 w-full rounded-[8px] text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] ${focusRing}`}
                      >
                        Ajouter un autre
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {saveError && <p className="mb-2 text-[12px] leading-snug text-[#c6533f]" role="alert">{saveError}</p>}
                    <motion.button
                      type="button"
                      onClick={next}
                      disabled={!canContinue || saving}
                      whileTap={canContinue && !saving ? { scale: 0.985 } : undefined}
                      className={ctaClass(canContinue && !saving)}
                    >
                      {saving ? "Enregistrement…" : step === "intro" ? "Commencer" : step === "note" ? (editMode ? "Enregistrer" : "Ajouter") : "Continuer"}
                    </motion.button>
                    {step === "date" ? (
                      <button type="button" onClick={skipDate} className={`mt-2 h-7 w-full rounded-[8px] text-[14px] font-medium text-[var(--cb-muted)] transition-colors hover:text-[var(--cb-text)] ${focusRing}`}>
                        Passer cette question
                      </button>
                    ) : (
                    <p
                      aria-hidden="true"
                      className="mt-2 hidden h-5 items-center justify-center gap-1.5 text-[12px] text-[var(--cb-muted)] [@media(pointer:fine)]:flex"
                    >
                      {hint && (
                        <>
                          ou appuie sur
                          <kbd className="rounded-[5px] border border-[var(--cb-line-2)] px-1.5 py-0.5 font-sans text-[12px] font-medium">
                            {hint}
                          </kbd>
                        </>
                      )}
                    </p>
                    )}
                  </>
                )}
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

function ctaClass(enabled: boolean) {
  return `h-12 w-full rounded-[14px] text-[15px] font-semibold transition-colors ${focusRing} ${
    enabled
      ? "bg-[#f7d11e] text-[#171717] hover:brightness-95 active:brightness-90 [.cb[data-theme=dark]_&]:bg-[#f7d11e]"
      : "cursor-not-allowed bg-[var(--cb-well)] text-[var(--cb-muted)]"
  }`;
}
