import { useLayoutEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";

type TourStep = 0 | 1 | 2 | 3;

const STEPS: Array<{
  tab?: "overview" | "subscriptions" | "calendar";
  title: string;
  tips: string[];
  action: string;
}> = [
  {
    tab: "overview",
    title: "Overview",
    tips: ["Dépenses mensuelles : repère le coût global de tes services.", "Abonnements actifs : vois rapidement ce qui est encore en cours.", "Prochains paiements : anticipe les échéances à venir."],
    action: "Suivant",
  },
  {
    tab: "subscriptions",
    title: "Subscriptions",
    tips: ["Prix et fréquence : compare le coût de chaque service.", "Statut : distingue les abonnements actifs, en pause ou annulés.", "Prochaine échéance : vérifie ou modifie la date du prélèvement."],
    action: "Suivant",
  },
  {
    tab: "calendar",
    title: "Calendar",
    tips: ["Vue par dates : repère les jours où plusieurs paiements arrivent.", "Sélection d’un jour : affiche les abonnements concernés.", "Progression : suis la période de chaque abonnement."],
    action: "Suivant",
  },
  {
    title: "Ajoute ton premier abonnement",
    tips: ["Service : choisis une marque ou saisis un nom personnalisé.", "Prix : indique le montant et la fréquence de facturation.", "Date et note : ajoute ton dernier paiement ; la note reste facultative."],
    action: "Ouvrir le formulaire",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

export function GuidedProductTour({
  step,
  onNext,
  onSkip,
}: {
  step: TourStep;
  onNext: () => void;
  onSkip: () => void;
}) {
  const [rect, setRect] = useState<Rect | null>(null);
  const current = STEPS[step];

  useLayoutEffect(() => {
    const selector = current.tab
      ? `[data-tab="${current.tab}"]`
      : '[data-onboarding-target="add-subscription"]';

    let observer: ResizeObserver | null = null;
    let target: HTMLElement | null = null;

    const update = () => {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
      target = candidates.find((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 && window.getComputedStyle(element).visibility !== "hidden";
      }) ?? null;

      if (!target) {
        setRect(null);
        return;
      }

      const bounds = target.getBoundingClientRect();
      setRect({
        top: bounds.top,
        left: bounds.left,
        width: bounds.width,
        height: bounds.height,
      });
    };

    const frame = window.requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(update);
      const root = document.querySelector(".cb");
      if (root) observer.observe(root);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      observer?.disconnect();
    };
  }, [current.tab, step]);

  const tooltipWidth = Math.min(344, Math.max(260, window.innerWidth - 32));
  const tooltipLeft = rect
    ? Math.max(16, Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, window.innerWidth - tooltipWidth - 16))
    : Math.max(16, (window.innerWidth - tooltipWidth) / 2);
  const roomBelow = rect ? window.innerHeight - (rect.top + rect.height) : 0;
  const tooltipTop = rect
    ? roomBelow > 230
      ? Math.min(window.innerHeight - 190, rect.top + rect.height + 16)
      : Math.max(16, rect.top - 188)
    : Math.max(24, window.innerHeight / 2 - 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-[130]" aria-label="Guide de démarrage">
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[14px] border-2 border-[#f7d11e] shadow-[0_0_0_9999px_rgba(0,0,0,.68)]"
          style={{
            top: rect.top - 7,
            left: rect.left - 7,
            width: rect.width + 14,
            height: rect.height + 14,
          }}
        />
      )}

      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        className="pointer-events-auto fixed w-[min(344px,calc(100vw-32px))] rounded-[20px] border border-[var(--cb-line-2)] bg-[var(--cb-float)] p-4 text-[var(--cb-text)] shadow-[0_24px_70px_rgba(0,0,0,.28)]"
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
