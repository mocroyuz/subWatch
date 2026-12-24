/**
 * What Banana Sub does today, in one place: the features page, the guides and the structured data all read it.
 * Each line must stay true of the app. When a feature changes there, change it here too.
 */
type Text = readonly [en: string, fr: string]
export interface ProductFeature { id: string; title: Text; text: Text; /** Article of the help center. */ help: string }

export const productDefinition: Text = [
  'Banana Sub is an online subscription manager. It brings everything you pay each month together, shows an alert before each payment and points out cheaper offers. It never connects to your bank.',
  'Banana Sub est un gestionnaire d’abonnements en ligne. Il rassemble ce que vous payez chaque mois, affiche une alerte avant chaque prélèvement et signale les offres moins chères. Il ne se connecte jamais à votre banque.',
]

export const productFeatures: ProductFeature[] = [
  { id: 'list', help: 'add-a-subscription', title: ['One list for every subscription', 'Une seule liste pour tous vos abonnements'], text: ['Service, amount, weekly, monthly or yearly billing, last payment and a note. The total of the month and the monthly average are worked out for you.', 'Service, montant, facturation par semaine, par mois ou par an, dernier paiement et une note. Le total du mois et la moyenne mensuelle sont calculés pour vous.'] },
  { id: 'calendar', help: 'start-and-end-dates', title: ['A calendar of payments', 'Un calendrier des prélèvements'], text: ['One bar per subscription, from its start to its end, with each past payment and the next one.', 'Une barre par abonnement, de son début à sa fin, avec chaque paiement passé et le prochain.'] },
  { id: 'alerts', help: 'renewal-alerts', title: ['Alerts before a payment', 'Des alertes avant un prélèvement'], text: ['They show inside the app, starting three days before the date. A price that goes up in an imported statement is reported too.', 'Elles s’affichent dans l’application, à partir de trois jours avant la date. Une hausse de prix repérée dans un relevé importé est aussi signalée.'] },
  { id: 'import', help: 'import-bank-file', title: ['Payments found in a bank statement', 'Les paiements récurrents retrouvés dans un relevé'], text: ['Import a CSV, OFX or QFX file from your bank: the payments that come back are listed. The file is read in your browser.', 'Importez un fichier CSV, OFX ou QFX de votre banque : les paiements qui reviennent sont listés. Le fichier est lu dans votre navigateur.'] },
  { id: 'cheaper', help: 'cheaper-offers', title: ['Cheaper offers', 'Des offres moins chères'], text: ['25 services are compared with public prices in France, with the saving over a year.', '25 services sont comparés à des prix publics en France, avec l’économie sur un an.'] },
  { id: 'cancel', help: 'cancel-a-service', title: ['Help to cancel', 'Une aide pour résilier'], text: ['24 step-by-step guides written for France, the last day to act and the link to the official page. You cancel with the provider yourself.', '24 guides pas à pas rédigés pour la France, le dernier jour pour agir et le lien vers la page officielle. Vous résiliez vous-même chez le fournisseur.'] },
  { id: 'verified', help: 'still-charged', title: ['Check that a cancellation worked', 'La vérification d’une résiliation'], text: ['Your next statement shows whether the charge stopped. If it did not, a claim letter is ready to download.', 'Votre relevé suivant montre si le prélèvement s’est arrêté. Sinon, une lettre de réclamation est prête à télécharger.'] },
  { id: 'usage', help: 'pay-only-when-used', title: ['Cost per use and rotation', 'Le coût par utilisation et la rotation'], text: ['Count your uses to see what each one costs, and plan the months when a service can wait.', 'Comptez vos utilisations pour voir ce que chacune vous coûte, et prévoyez les mois où un service peut attendre.'] },
  { id: 'analytics', help: 'understand-totals', title: ['Spending analysis', 'L’analyse de vos dépenses'], text: ['Where the money goes, what is coming, and what verified cancellations have saved.', 'Où part l’argent, ce qui arrive, et ce que vos résiliations vérifiées ont fait économiser.'] },
  { id: 'bills', help: 'household-bills', title: ['Household bills', 'Les factures du foyer'], text: ['Rent, electricity or insurance next to your subscriptions, with their due dates.', 'Loyer, électricité ou assurance à côté de vos abonnements, avec leurs échéances.'] },
]
