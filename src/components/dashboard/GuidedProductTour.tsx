import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus, X } from "lucide-react";
import { TOUR_STEPS, type ArtKind } from "./tourSteps";

type Side = "bottom" | "top" | "right" | "left" | "none";
type Box = { top: number; left: number; width: number; height: number; radius: number };
type Layout = { width: number; height: number; holes: Box[]; top: number; left: number; side: Side; arrow: number };

const CARD =
  "fixed z-[130] w-[min(288px,calc(100vw-24px))] rounded-[16px] bg-[#171717] text-white shadow-[0_20px_48px_-12px_rgba(0,0,0,.5),0_0_0_1px_rgba(255,255,255,.08)]";
const GAP = 14;
const EDGE = 12;
const PAD = 6;
/** Below this width the card sits at the bottom of the screen. */
const PHONE = 768;

/* -------------------------------------------------------------------------- */
/*  Illustrations                                                              */
/* -------------------------------------------------------------------------- */

function Art({ kind }: { kind: ArtKind }) {
  let content: ReactNode;
  if (kind === "add") {
    content = (
      <div className="flex w-full items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#171717]">
          <Plus size={20} />
        </span>
        <div className="grid flex-1 gap-2">
          <span className="h-4 rounded-md bg-[#918ae6]" />
          <span className="h-4 w-3/4 rounded-md border-2 border-dashed border-[#918ae6]" />
        </div>
      </div>
    );
  } else if (kind === "calendar") {
    content = (
      <div className="grid w-full grid-cols-7 gap-1.5">
        {Array.from({ length: 21 }, (_, day) => (
          <span key={day} className={`h-3.5 rounded-[4px] ${day === 9 ? "bg-[#171717]" : day === 3 || day === 18 ? "bg-white" : "bg-[#918ae6]"}`} />
        ))}
      </div>
    );
  } else {
    content = (
      <div className="grid w-full gap-2">
        {["62%", "86%", "46%"].map((width, i) => (
          <span key={width} className={`h-3.5 rounded-md ${i === 1 ? "bg-[#171717]" : "bg-[#918ae6]"}`} style={{ width: kind === "overview" ? width : "100%" }} />
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="mt-2.5 flex h-[76px] items-center rounded-[10px] bg-[#bfb8fc] px-4 [@media(max-height:640px)]:hidden">
      {content}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Placement                                                                  */
/* -------------------------------------------------------------------------- */

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/** First element matching the selector that is really displayed (the tabs exist twice). */
const findVisible = (selector: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(selector)).find((node) => node.offsetWidth > 0 && node.offsetHeight > 0);

function toBox(element: HTMLElement, radius: number): Box {
  const r = element.getBoundingClientRect();
  return { top: Math.round(r.top) - PAD, left: Math.round(r.left) - PAD, width: Math.round(r.width) + PAD * 2, height: Math.round(r.height) + PAD * 2, radius };
}

/** Scrolls the page, or the dashboard's own scroll area, so the target can be seen. */
function reveal(target: HTMLElement, cardHeight: number) {
  const main = target.closest("main");
  const scroller = main && getComputedStyle(main).overflowY === "auto" && main.scrollHeight > main.clientHeight ? main : null;
  const phone = window.innerWidth < PHONE;
  const floor = window.innerHeight - (phone ? cardHeight + EDGE + GAP : EDGE);
  const { top, bottom, height } = target.getBoundingClientRect();
  if (top >= EDGE && bottom <= floor) return;
  /* A block taller than the free space shows its top. */
  const delta = height > floor - EDGE * 2 || top < EDGE ? top - EDGE * 2 : bottom - floor;
  if (Math.abs(delta) > 2) (scroller ?? window).scrollBy({ top: delta, behavior: "instant" });
}

/** Position of the card around the main hole, and where its arrow points. */
function placeCard(hole: Box | null, width: number, height: number, viewW: number, viewH: number) {
  const maxLeft = viewW - width - EDGE;
  const maxTop = Math.max(EDGE, viewH - height - EDGE);
  if (!hole) return { side: "none" as Side, left: clamp((viewW - width) / 2, EDGE, maxLeft), top: clamp((viewH - height) / 2, EDGE, maxTop), arrow: 0 };

  const centerX = hole.left + hole.width / 2;
  const right = hole.left + hole.width;
  const bottom = hole.top + hole.height;
  const across = () => {
    const left = clamp(centerX - width / 2, EDGE, maxLeft);
    return { left, arrow: clamp(centerX - left, 24, width - 24) };
  };
  const along = () => {
    const centerY = clamp(hole.top + hole.height / 2, EDGE + 24, viewH - EDGE - 24);
    const top = clamp(centerY - height / 2, EDGE, maxTop);
    return { top, arrow: clamp(centerY - top, 24, height - 24) };
  };

  const isDock = hole.left < 120 && hole.width < 80 && viewW >= PHONE;
  if (isDock) return { side: "right" as Side, left: right + GAP, ...along() };
  if (viewW < PHONE) {
    /* A target low on the screen (the phone's +, a last block) gets the card above it. */
    if (bottom > maxTop - GAP && hole.top - GAP - height >= EDGE) return { side: "top" as Side, top: hole.top - GAP - height, ...across() };
    return { side: "bottom" as Side, top: maxTop, ...across() };
  }
  if (bottom + GAP + height + EDGE <= viewH) return { side: "bottom" as Side, top: bottom + GAP, ...across() };
  if (right + GAP + width + EDGE <= viewW) return { side: "right" as Side, left: right + GAP, ...along() };
  if (hole.left - GAP - width - EDGE >= 0) return { side: "left" as Side, left: hole.left - GAP - width, ...along() };
  if (hole.top - GAP - height - EDGE >= 0) return { side: "top" as Side, top: hole.top - GAP - height, ...across() };
  return { side: "none" as Side, left: maxLeft, top: maxTop, arrow: 0 };
}

/* -------------------------------------------------------------------------- */
/*  Movement                                                                   */
/* -------------------------------------------------------------------------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** Time constant of the glide, in ms: about half a second to settle. */
const GLIDE = 110;

/** One frame closer to the target. Returns the target itself once the difference cannot be seen. */
function glide(from: Layout, to: Layout, elapsed: number): Layout {
  const part = 1 - Math.exp(-elapsed / GLIDE);
  let moving = false;
  const mix = (a: number, b: number) => {
    if (Math.abs(b - a) < 0.4) return b;
    moving = true;
    return a + (b - a) * part;
  };
  const holes = to.holes.map((hole, index) => {
    /* A new hole opens from its own centre. */
    const start = from.holes[index] ?? { top: hole.top + hole.height / 2, left: hole.left + hole.width / 2, width: 0, height: 0, radius: hole.radius };
    return { top: mix(start.top, hole.top), left: mix(start.left, hole.left), width: mix(start.width, hole.width), height: mix(start.height, hole.height), radius: mix(start.radius, hole.radius) };
  });
  const next = { ...to, holes, top: mix(from.top, to.top), left: mix(from.left, to.left), arrow: mix(from.arrow, to.arrow) };
  return moving ? next : to;
}

/** The whole screen minus a rounded rectangle for each hole. */
function cutout({ width, height, holes }: Layout) {
  const shapes = holes.map(({ top, left, width: w, height: h, radius }) => {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    return `M${left + r} ${top}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  });
  return `path(evenodd, "M0 0H${width}V${height}H0Z ${shapes.join(" ")}")`;
}

/* -------------------------------------------------------------------------- */
/*  Tour                                                                       */
/* -------------------------------------------------------------------------- */

export function GuidedProductTour({
  step,
  onNext,
  onLater,
  onSkip,
  finishLabel,
  locationKey,
  language = "en",
}: {
  step: number;
  onNext: () => void;
  /** Skips the creation of a subscription but keeps the visit of the pages. */
  onLater: () => void;
  onSkip: () => void;
  finishLabel: string;
  locationKey: string;
  language?: "en" | "fr";
}) {
  const card = useRef<HTMLElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const shown = useRef<Layout | null>(null);
  const reduce = useReducedMotion();
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const current = TOUR_STEPS[step]!;
  const creating = step === 0;
  const englishCopy = [
    { title: "Add your first subscription", text: "This is where you start. The + button opens the form, and I’ll guide you through it step by step." },
    { title: "Overview · Your services", text: "Your list of active subscriptions. Use the small + to add another one." },
    { title: "Overview · Your forecast", text: "This chart adds up what you are expected to spend over the next 12 months." },
    { title: "Subscriptions · Summary", text: "Your key figures: recurring costs and payments coming up soon." },
    { title: "Subscriptions · List", text: "All your subscriptions. Search, filter, edit or delete each one." },
    { title: "Calendar · Timeline", text: "One bar per subscription, from its start to its end. Select a row to see or change its dates." },
    { title: "Calendar · Next 7 days", text: "What will be charged or will end this week, day by day." },
  ][step]!;
  const copy = language === "fr" ? current : englishCopy;
  const action = creating ? (language === "fr" ? "Créer mon abonnement" : "Create my subscription") : step === TOUR_STEPS.length - 1 ? finishLabel : (language === "fr" ? "Suivant" : "Next");

  /* The card grows or shrinks with its text instead of jumping. */
  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    let frame = 0;
    let last = performance.now();
    const since = last;
    let scrollUntil = 0;
    let previous = "";

    /* Pages animate in and move, so the targets are followed frame by frame. */
    const update = () => {
      const now = performance.now();
      const elapsed = Math.min(64, now - last);
      last = now;
      const element = card.current;
      const target = findVisible(current.target);
      /* While the next page is loading, everything waits where it is. */
      const waiting = !target && shown.current !== null && now - since < 900;
      if (element && !waiting) {
        const tab = creating ? undefined : findVisible(`[data-tab="${current.page}"]`);
        if (target && !scrollUntil) scrollUntil = performance.now() + 1200;
        /* The + of the first step is fixed on the screen: there is nothing to scroll to. */
        if (target && !creating && performance.now() < scrollUntil) reveal(target, element.offsetHeight);

        const viewW = document.documentElement.clientWidth;
        const viewH = window.innerHeight;
        const hole = target ? toBox(target, creating ? 999 : 20) : null;
        const placed = placeCard(hole, element.offsetWidth, element.offsetHeight, viewW, viewH);
        /* On phones a card pinned to the bottom must not cover the sharp area. */
        if (hole && viewW < PHONE && placed.side === "bottom") {
          hole.height = Math.max(0, Math.min(hole.height, placed.top - GAP - hole.top));
        }
        const next: Layout = {
          width: viewW,
          height: viewH,
          holes: [...(hole ? [hole] : []), ...(tab ? [toBox(tab, 999)] : [])],
          ...placed,
        };
        const moved = shown.current && !reduce ? glide(shown.current, next, elapsed) : next;
        shown.current = moved;
        const key = JSON.stringify(moved);
        if (key !== previous) {
          previous = key;
          setLayout(moved);
        }
      }
      frame = window.requestAnimationFrame(update);
    };

    update();
    return () => window.cancelAnimationFrame(frame);
  }, [current, creating, locationKey, reduce]);

  const arrow =
    layout?.side === "bottom"
      ? { top: -5, left: layout.arrow - 7 }
      : layout?.side === "top"
        ? { bottom: -5, left: layout.arrow - 7 }
        : layout?.side === "right"
          ? { left: -5, top: layout.arrow - 7 }
          : layout?.side === "left"
            ? { right: -5, top: layout.arrow - 7 }
            : null;
  const path = layout ? cutout(layout) : undefined;

  return (
    <>
      {/* blur and dim everything except the holes; clicks stop here */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 z-[120] bg-black/30 backdrop-blur-[6px]"
        style={{ clipPath: path }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
      {/* only the + of the first step stays clickable */}
      {!creating && <div aria-hidden="true" className="fixed inset-0 z-[121]" />}
      {layout?.holes.map((hole, index) => (
        <motion.span
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          aria-hidden="true"
          className="pointer-events-none fixed z-[122] shadow-[0_0_0_2px_rgba(255,255,255,.9)]"
          style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height, borderRadius: hole.radius }}
        />
      ))}

      <motion.section
        ref={card}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
        transition={{ duration: 0.5, ease: EASE }}
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        aria-describedby="guided-tour-text"
        className={CARD}
        style={{ top: layout?.top ?? 0, left: layout?.left ?? 0, visibility: layout ? "visible" : "hidden" }}
      >
        {arrow && <span aria-hidden="true" className="absolute h-3.5 w-3.5 rotate-45 rounded-[3px] bg-[#171717]" style={arrow} />}

        <motion.div initial={false} animate={{ height }} transition={{ duration: 0.45, ease: EASE }} className="relative max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden">
        <div ref={content} className="relative p-3.5">
          <button
            type="button"
            onClick={onSkip}
            aria-label={language === "fr" ? "Fermer le guide" : "Close the guide"}
            className="absolute right-2.5 top-3 z-10 grid h-7 w-7 place-items-center rounded-full pointer-coarse:right-0.5 pointer-coarse:top-0.5 pointer-coarse:size-11 text-[#a3a3a3] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} aria-hidden="true" />
          </button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0, transition: { duration: 0.42, ease: EASE } }}
              exit={{ opacity: 0, x: -14, transition: { duration: 0.16, ease: "easeIn" } }}
            >
              <h2 id="guided-tour-title" className="pr-8 pt-0.5 text-[13.5px] font-semibold leading-snug">{copy.title}</h2>
              <Art kind={current.art} />
              <p id="guided-tour-text" className="mt-2.5 text-[12.5px] leading-[1.55] text-[#b4b4b4]">{copy.text}</p>
            </motion.div>
          </AnimatePresence>

          <div aria-hidden="true" className="mt-3 h-[3px] overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full origin-left rounded-full bg-[#bfb8fc]" initial={false} animate={{ scaleX: (step + 1) / TOUR_STEPS.length }} transition={{ duration: 0.6, ease: EASE }} />
          </div>

          <button
            type="button"
            onClick={onNext}
            className="mt-3 flex h-9 pointer-coarse:h-11 w-full items-center justify-center gap-2.5 rounded-[9px] border border-[#474747] bg-[#2c2c2c] text-[12.5px] font-semibold transition-colors hover:bg-[#363636]"
          >
            {action}
            <span className="font-medium text-[#a3a3a3]">{step + 1}/{TOUR_STEPS.length}</span>
          </button>

          {creating && (
            <button type="button" onClick={onLater} className="mt-2 h-6 pointer-coarse:mt-1 pointer-coarse:h-9 pointer-coarse:text-[12.5px] w-full text-[11.5px] font-medium text-[#8f8f8f] transition-colors hover:text-white">
              {language === "fr" ? "Je le ferai plus tard" : "I’ll do this later"}
            </button>
          )}
        </div>
        </motion.div>
      </motion.section>
    </>
  );
}
