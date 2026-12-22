import { useId, useLayoutEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";

type TourStep = 0 | 1 | 2 | 3;

const STEPS: Array<{
  title: string;
  targets: string[];
  tips: string[];
  action: string;
}> = [
  {
    title: "Overview",
    targets: [
      '[data-onboarding-target="overview-spending"]',
      '[data-onboarding-target="overview-active"]',
      '[data-onboarding-target="overview-upcoming"]',
    ],
    tips: [
      "Dépenses mensuelles : visualise le coût de tes abonnements.",
      "Abonnements actifs : retrouve en un coup d’œil les services en cours.",
      "Prochains paiements : repère les prélèvements prévus dans les prochains jours.",
    ],
    action: "Suivant",
  },
  {
    title: "Subscriptions",
    targets: [
      '[data-onboarding-target="subscriptions-summary"]',
      '[data-onboarding-target="subscriptions-cost-breakdown"]',
      '[data-onboarding-target="subscriptions-upcoming"]',
    ],
    tips: [
      "Résumé : consulte tes dépenses mensuelles, annuelles et le prochain paiement.",
      "Coût par service : identifie les abonnements qui pèsent le plus dans ton budget.",
      "Paiements à venir : anticipe les prélèvements des 30 prochains jours.",
    ],
    action: "Suivant",
  },
  {
    title: "Calendar",
    targets: [
      '[data-onboarding-target="calendar-title"]',
      '[data-onboarding-target="calendar-summary"]',
      '[data-onboarding-target="calendar-content"]',
    ],
    tips: [
      "Calendar : retrouve ici la vue de tes paiements et de leurs périodes.",
      "Résumé : vérifie le total mensuel, le prochain prélèvement et tes abonnements actifs.",
      "Contenu du calendrier : consulte la période de chaque abonnement ou ajoute une date de paiement manquante.",
    ],
    action: "Suivant",
  },
  {
    title: "Ajoute ton premier abonnement",
    targets: ['[data-onboarding-target="add-subscription"]'],
    tips: [
      "Service : choisis une marque ou saisis un nom personnalisé.",
      "Prix : indique le montant et la fréquence de facturation.",
      "Date et note : ajoute la date de ton dernier paiement ; la note reste facultative.",
    ],
    action: "Ouvrir le formulaire",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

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
  const [rects, setRects] = useState<Rect[]>([]);
  const current = STEPS[step];
  const maskId = `guided-tour-mask-${useId().replace(/:/g, "")}`;

  useLayoutEffect(() => {
    let observer: ResizeObserver | null = null;

    const update = () => {
      const nextRects = current.targets.flatMap((selector) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return [];

        const bounds = element.getBoundingClientRect();
        const visible =
          bounds.width > 0 &&
          bounds.height > 0 &&
          window.getComputedStyle(element).visibility !== "hidden" &&
          bounds.bottom > 0 &&
          bounds.top < window.innerHeight;

        if (!visible) return [];
        observer?.observe(element);
        return [{
          top: bounds.top,
          left: bounds.left,
          width: bounds.width,
          height: bounds.height,
        }];
      });

      setRects(nextRects);
    };

    if (typeof ResizeObserver !== "undefined") observer = new ResizeObserver(update);
    const frame = window.requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    const root = document.querySelector(".cb");
    if (root) observer?.observe(root);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      observer?.disconnect();
    };
  }, [current.targets, locationKey, step]);

  const bounds = rects.length
    ? {
        top: Math.min(...rects.map((rect) => rect.top)),
        left: Math.min(...rects.map((rect) => rect.left)),
        right: Math.max(...rects.map((rect) => rect.left + rect.width)),
        bottom: Math.max(...rects.map((rect) => rect.top + rect.height)),
      }
    : null;
  const tooltipWidth = Math.min(344, Math.max(260, window.innerWidth - 32));
  const tooltipLeft = bounds
    ? Math.max(16, Math.min((bounds.left + bounds.right) / 2 - tooltipWidth / 2, window.innerWidth - tooltipWidth - 16))
    : Math.max(16, (window.innerWidth - tooltipWidth) / 2);
  const roomBelow = bounds ? window.innerHeight - bounds.bottom : 0;
  const tooltipTop = bounds
    ? roomBelow > 250
      ? Math.min(window.innerHeight - 230, bounds.bottom + 16)
      : Math.max(16, bounds.top - 230)
    : Math.max(24, window.innerHeight / 2 - 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-[130]" aria-label="Guide de démarrage">
      {rects.length > 0 && (
        <svg
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 h-full w-full"
          viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
          preserveAspectRatio="none"
        >
          <defs>
            <mask id={maskId} x="0" y="0" width="100%" height="100%" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
              <rect x="0" y="0" width={window.innerWidth} height={window.innerHeight} fill="white" />
              {rects.map((rect, index) => (
                <rect
                  key={index}
                  x={rect.left - 8}
                  y={rect.top - 8}
                  width={rect.width + 16}
                  height={rect.height + 16}
                  rx="14"
                  fill="black"
                />
              ))}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width={window.innerWidth}
            height={window.innerHeight}
            fill="rgba(0,0,0,.68)"
            mask={`url(#${maskId})`}
          />
          {rects.map((rect, index) => (
            <rect
              key={index}
              x={rect.left - 8}
              y={rect.top - 8}
              width={rect.width + 16}
              height={rect.height + 16}
              rx="14"
              fill="none"
              stroke="#f7d11e"
              strokeWidth="2"
            />
          ))}
        </svg>
      )}

      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        className="pointer-events-auto fixed w-[min(344px,calc(100vw-32px))] rounded-[20px] border border-[var(--cb-line-2)] bg-[var(--cb-float)] p-4 text-[var(--cb-text)] shadow-[0_24px_70px_rgba(0,0,.28)]"
        style={{ top: tooltipTop, left: tooltipLeft, width: tooltipWidth }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="cb-faint text-[10px] font-bold uppercase tracking-[0.16em]">
              Guide de démarrage · {step + 1}/4
            </p>
            <h2 id="guided-tour-title" className="mt-1.5 text-[16px] font-semibold tracking-[-0.025em]">
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Fermer le guide"
            className="cb-well grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <ul className="cb-muted mt-3 grid gap-2 text-[12px] leading-[1.55]">
          {current.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#f7d11e]" aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={onSkip} className="cb-faint text-[11.5px] font-semibold hover:text-[var(--cb-text)]">
            Passer
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-[#f7d11e] px-4 text-[12px] font-bold text-[#171717] transition hover:brightness-95"
          >
            {current.action}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
