export type TourPage = "overview" | "subscriptions" | "calendar";
export type ArtKind = "add" | TourPage;

type Step = {
  page: TourPage;
  /** Kept sharp; the card points at it. */
  target: string;
  title: string;
  text: string;
  art: ArtKind;
};

/** The first step creates a subscription, then each page shows two of its blocks. */
export const TOUR_STEPS: Step[] = [
  {
    page: "overview",
    target: '[data-onboarding-target="add-subscription"]',
    title: "Ajoute ton premier abonnement",
    text: "C’est le point de départ. Ce bouton + ouvre le formulaire : je te guide, question par question.",
    art: "add",
  },
  {
    page: "overview",
    target: '[aria-label="Active subscriptions"], [aria-label="Abonnements actifs"]',
    title: "Overview · Tes applications",
    text: "La liste de tes abonnements actifs. Le petit + permet d’en ajouter un autre.",
    art: "overview",
  },
  {
    page: "overview",
    target: '[aria-label="Spending forecast"], [aria-label="Prévision des dépenses"]',
    title: "Overview · Tes prévisions",
    text: "Ce graphique cumule ce que tu vas dépenser sur les 12 prochains mois.",
    art: "overview",
  },
  {
    page: "subscriptions",
    target: '[data-onboarding-target="subscriptions-summary"]',
    title: "Subscriptions · Le résumé",
    text: "Tes chiffres clés : ce que tu paies régulièrement et ce qui sera bientôt prélevé.",
    art: "subscriptions",
  },
  {
    page: "subscriptions",
    target: 'section[aria-labelledby="subscription-list-title"]',
    title: "Subscriptions · La liste",
    text: "Tous tes abonnements. Tu peux chercher, filtrer, modifier ou supprimer chacun d’eux.",
    art: "subscriptions",
  },
  {
    page: "calendar",
    target: '[data-onboarding-target="calendar-summary"]',
    title: "Calendar · La frise",
    text: "Une barre par abonnement, de son début à sa fin. Clique sur une ligne pour voir ou changer ses dates.",
    art: "calendar",
  },
  {
    page: "calendar",
    target: '[data-onboarding-target="calendar-content"]',
    title: "Calendar · Les 7 prochains jours",
    text: "Ce qui sera prélevé ou se terminera cette semaine, jour par jour.",
    art: "calendar",
  },
];
