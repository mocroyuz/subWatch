/** Options of the Custom plan. The billing function applies the same prices: keep both in step. */
export type CustomFeatureKey =
  | "cheaper_alternatives"
  | "savings_calculations"
  | "spending_analytics"
  | "verified_cancellation"
  | "cost_per_use_rotation"
  | "cost_splitting_report"
  | "shared_household_workspace";

export const BASE_PRICE_CENTS = 699;

export const featureOptions: {
  key: CustomFeatureKey;
  priceCents: number;
  name: { en: string; fr: string };
  source: "Pro" | "Premium";
}[] = [
  { key: "cheaper_alternatives", priceCents: 30, name: { en: "Cheaper alternatives", fr: "Alternatives moins chères" }, source: "Pro" },
  { key: "savings_calculations", priceCents: 30, name: { en: "Savings calculations from saved alternatives", fr: "Calcul des économies à partir des alternatives enregistrées" }, source: "Pro" },
  { key: "spending_analytics", priceCents: 50, name: { en: "Spending analytics", fr: "Analyses des dépenses" }, source: "Pro" },
  { key: "verified_cancellation", priceCents: 75, name: { en: "Verified cancellation with claim file", fr: "Résiliation vérifiée avec dossier de preuve" }, source: "Pro" },
  { key: "cost_per_use_rotation", priceCents: 50, name: { en: "Cost per use and rotation planner", fr: "Coût par utilisation et planificateur de rotation" }, source: "Pro" },
  { key: "cost_splitting_report", priceCents: 50, name: { en: "Cost splitting and savings report", fr: "Répartition des coûts et rapport d’économies" }, source: "Pro" },
  { key: "shared_household_workspace", priceCents: 75, name: { en: "Shared household workspace", fr: "Espace partagé pour le foyer" }, source: "Premium" },
];
