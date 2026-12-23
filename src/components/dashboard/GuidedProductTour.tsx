import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";

type TourStep = 0 | 1 | 2 | 3;
type Side = "bottom" | "top" | "right" | "center";

/** Gap between the target and the card (the arrow sits inside it). */
const GAP = 16;
/** Minimum space kept between the card and the edges of the screen. */
const EDGE = 12;

const ROW = "flex h-8 items-center rounded-[10px] px-3";

/* Rows: spending compared across months. */
function OverviewArt() {
  return (
    <div className="grid w-full gap-3">
      {[
        { width: "62%", active: false },
        { width: "84%", active: true },
        { width: "48%", active: false },
      ].map((bar, i) => (
        <div key={i} className={`${ROW} ${bar.active ? "bg-[#171717]" : "bg-[#918ae6]"}`} style={{ width: bar.width }}>
          <span className="text-[13px] font-bold text-white">€</span>
        </div>
      ))}
    </div>
  );
}

/* A list of services, each with its price. */
function SubscriptionsArt() {
  return (
    <div className="grid w-full gap-3">
      {[false, true, false].map((active, i) => (
        <div key={i} className={`${ROW} justify-between gap-3 ${active ? "bg-[#171717]" : "bg-[#918ae6]"}`}>
          <span className="h-4 w-4 rounded-full bg-white" />
          <span className="h-2 flex-1 rounded-full bg-white/35" />
          <span className="h-4 w-12 rounded-full bg-white/70" />
        </div>
      ))}
    </div>
  );
}

/* A few weeks, with the payment days marked. */
function CalendarArt() {
  return (
    <div className="grid w-full grid-cols-7 gap-2">
      {Array.from({ length: 28 }, (_, day) => (
        <span
          key={day}
          className={`h-7 rounded-[8px] ${day === 10 ? "bg-[#171717]" : day === 3 || day === 19 || day === 23 ? "bg-white" : "bg-[#918ae6]"}`}
        />
      ))}
    </div>
  );
}

/* The add button, with the new line it creates. */
function AddArt() {
  return (
    <div className="flex w-full items-center gap-4">
      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#171717] text-white">
        <Plus size={28} />
      </span>
      <div className="grid flex-1 gap-3">
        <span className="h-8 rounded-[10px] bg-[#918ae6]" />
        <span className="h-8 w-3/4 rounded-[10px] border-2 border-dashed border-[#918ae6]" />
      </div>
    </div>
  );
}

const STEPS: Array<{
  title: string;
  target: string;
  text: string;
  art: ReactNode;
  action: string;
}> = [
  {
    title: "Ta vue d’ensemble",
    target: '[data-tab="overview"]',
    text: "Suis tes dépenses mensuelles, tes abonnements actifs et tes prochains paiements.",
    art: <OverviewArt />,
    action: "Suivant",
  },
  {
    title: "Tes abonnements",
    target: '[data-tab="subscriptions"]',
    text: "Repère les services qui pèsent le plus et anticipe les prélèvements à venir.",
    art: <SubscriptionsArt />,
    action: "Suivant",
  },
  {
    title: "Ton calendrier",
    target: '[data-tab="calendar"]',
    text: "Vois quand tombe chaque paiement et complète les dates manquantes.",
    art: <CalendarArt />,
    action: "Suivant",
  },
  {
    title: "Ton premier abonnement",
    target: '[data-onboarding-target="add-subscription"]',
    text: "Choisis un service, son prix et la date de ton dernier paiement. C’est tout.",
    art: <AddArt />,
    action: "Ouvrir le formulaire",
  },
];

type Position = { side: Side; top: number; left: number; arrow: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/** Places the card under the target, above it, or beside the desktop dock, and aims the arrow. */
function place(target: DOMRect | null, width: number, height: number): Position {
  const viewW = document.documentElement.clientWidth;
  const viewH = window.innerHeight;
  const maxLeft = viewW - width - EDGE;
  const maxTop = Math.max(EDGE, viewH - height - EDGE);

  if (!target) {
    return { side: "center", left: clamp((viewW - width) / 2, EDGE, maxLeft), top: clamp((viewH - height) / 2, EDGE, maxTop), arrow: 0 };
  }

  const centerX = target.left + target.width / 2;
  const centerY = target.top + target.height / 2;
  const fitsBelow = target.bottom + GAP + height + EDGE <= viewH;

  if (target.left < 120 && target.right + GAP + width + EDGE <= viewW) {
    const top = clamp(centerY - height / 2, EDGE, maxTop);
    return { side: "right", left: target.right + GAP, top, arrow: clamp(centerY - top, 28, height - 28) };
  }

  const side: Side = fitsBelow || target.top < viewH / 2 ? "bottom" : "top";
  const left = clamp(centerX - width / 2, EDGE, maxLeft);
  return {
    side,
    left,
    top: side === "bottom" ? target.bottom + GAP : target.top - GAP - height,
    arrow: clamp(centerX - left, 28, width - 28),
  };
}

export function GuidedProductTour({
  step,
  onNext,
  onSkip,
  locationKey,
}: {
  step: TourStep;
  onNext: () => void;
  onSkip: () => void;
  locationKey: string;
}) {
  const card = useRef<HTMLElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const current = STEPS[step];

  useLayoutEffect(() => {
    let frame = 0;

    /* The page animates in and scrolls, so the target is followed frame by frame. */
    const update = () => {
      const element = card.current;
      if (element) {
        /* Tabs exist twice (desktop and phone): keep the one that is actually displayed. */
        const target = Array.from(document.querySelectorAll<HTMLElement>(current.target))
          .map((node) => node.getBoundingClientRect())
          .find((bounds) => bounds.width > 0 && bounds.height > 0);
        const next = place(target ?? null, element.offsetWidth, element.offsetHeight);
        setPosition((previous) =>
          previous && previous.side === next.side && previous.top === next.top && previous.left === next.left && previous.arrow === next.arrow
            ? previous
            : next,
        );
      }
      frame = window.requestAnimationFrame(update);
    };

    update();
    return () => window.cancelAnimationFrame(frame);
  }, [current.target, locationKey]);

  const arrow =
    position?.side === "bottom"
      ? { top: -6, left: position.arrow - 8 }
      : position?.side === "top"
        ? { bottom: -6, left: position.arrow - 8 }
        : position?.side === "right"
          ? { left: -6, top: position.arrow - 8 }
          : null;

  return (
    <section
      ref={card}
      role="dialog"
      aria-modal="false"
      aria-labelledby="guided-tour-title"
      aria-describedby="guided-tour-text"
      className="fixed z-[130] w-[min(360px,calc(100vw-24px))] rounded-[20px] bg-[#171717] text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,.45),0_0_0_1px_rgba(255,255,255,.08)]"
      style={{ top: position?.top ?? 0, left: position?.left ?? 0, visibility: position ? "visible" : "hidden" }}
    >
      {arrow && <span aria-hidden="true" className="absolute h-4 w-4 rotate-45 rounded-[3px] bg-[#171717]" style={arrow} />}

      <div className="relative max-h-[calc(100dvh-24px)] overflow-y-auto p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="guided-tour-title" className="text-[16px] font-semibold tracking-[-0.01em]">
            {current.title}
          </h2>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Fermer le guide"
            className="-mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#a3a3a3] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div aria-hidden="true" className="mt-3 flex h-[180px] items-center rounded-[14px] bg-[#bfb8fc] px-6 [@media(max-height:620px)]:hidden">
          {current.art}
        </div>

        <p id="guided-tour-text" className="mt-4 text-[14px] leading-[1.6] text-[#b4b4b4]">
          {current.text}
        </p>

        <button
          type="button"
          onClick={onNext}
          className="mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-[12px] border border-[#474747] bg-[#2c2c2c] text-[14px] font-semibold transition-colors hover:bg-[#363636]"
        >
          {current.action}
          <span className="font-medium text-[#a3a3a3]">{step + 1}/{STEPS.length}</span>
        </button>
      </div>
    </section>
  );
}
