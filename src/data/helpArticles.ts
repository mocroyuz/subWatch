/**
 * The help center, in English and French. Button and page names must match the app:
 * when a label or a rule changes there, change it here too.
 */
export type HelpText = readonly [en: string, fr: string]

export interface HelpArticle {
  id: string
  category: HelpCategoryId
  title: HelpText
  summary: HelpText
  /** Other words people type for this, in both languages. */
  keywords: string
  steps?: HelpText[]
  details?: HelpText[]
  /** The thing people get wrong. */
  warning?: HelpText
  /** Opens the page that the article is about, for signed-in readers. */
  action?: { to: string; label: HelpText }
  /** Public pages worth opening from here. */
  links?: { to: string; label: HelpText }[]
  related: string[]
}

export const helpCategories = [
  { id: 'start', title: ['Getting started', 'Premiers pas'] },
  { id: 'dates', title: ['Dates, payments and alerts', 'Dates, paiements et alertes'] },
  { id: 'save', title: ['Save money and cancel', 'Économiser et résilier'] },
  { id: 'share', title: ['Household and bills', 'Foyer et factures'] },
  { id: 'plan', title: ['Your Banana Sub plan', 'Votre offre Banana Sub'] },
  { id: 'account', title: ['Account and data', 'Compte et données'] },
] as const satisfies readonly { id: string; title: HelpText }[]

export type HelpCategoryId = (typeof helpCategories)[number]['id']

/** Shown first: what blocks people, or costs them money. */
export const popularArticles = ['paid-but-blocked', 'cancel-a-service', 'add-a-subscription', 'no-alert', 'change-or-cancel-plan', 'sign-in-problem']

export const helpArticles: HelpArticle[] = [
  // Getting started
  {
    id: 'add-a-subscription', category: 'start',
    title: ['Add a subscription', 'Ajouter un abonnement'],
    summary: ['Four short questions: the service, its price, the last payment and a note.', 'Quatre questions rapides : le service, son prix, le dernier paiement et une note.'],
    keywords: 'new create first netflix spotify nouveau créer premier enregistrer plus bouton +',
    steps: [
      ['Select the + button above the sidebar. On a phone, it is above the bar at the bottom.', 'Cliquez sur le bouton + au-dessus de la barre latérale. Sur téléphone, il est au-dessus de la barre du bas.'],
      ['Choose the service, or type its name in the search and select Add if it is not in the list.', 'Choisissez le service. S’il n’est pas dans la liste, tapez son nom dans la recherche et sélectionnez « Ajouter ».'],
      ['Enter the amount charged each time, then weekly, monthly or yearly.', 'Saisissez le montant prélevé à chaque fois, puis la fréquence : par semaine, par mois ou par an.'],
      ['Pick the day of the last payment. It places the next ones in the calendar. You can skip it and add it later.', 'Choisissez le jour du dernier paiement. Il sert à placer les suivants dans le calendrier. Vous pouvez passer cette question et y revenir plus tard.'],
      ['Add a note if it helps, then select Add.', 'Ajoutez une note si besoin, puis cliquez sur « Ajouter ».'],
    ],
    warning: ['Enter the real amount on your statement, not the advertised price: every total and saving is worked out from it.', 'Saisissez le montant réel de votre relevé, pas le prix affiché en publicité : tous les totaux et les économies en dépendent.'],
    action: { to: '/app/subscriptions', label: ['Open Subscriptions', 'Ouvrir Abonnements'] },
    related: ['edit-or-delete', 'start-and-end-dates', 'import-bank-file'],
  },
  {
    id: 'edit-or-delete', category: 'start',
    title: ['Change or delete a subscription', 'Modifier ou supprimer un abonnement'],
    summary: ['Correct a price, a date or a name, or remove a service from your list.', 'Corriger un prix, une date ou un nom, ou retirer un service de votre liste.'],
    keywords: 'edit update price wrong remove erase confirm corriger erreur prix changer retirer effacer crayon confirmer',
    steps: [
      ['Open Subscriptions and find the service. The search and the filters help when the list is long.', 'Ouvrez « Abonnements » et trouvez le service. La recherche et les filtres aident quand la liste est longue.'],
      ['Select the pencil to edit it, or the bin to delete it.', 'Cliquez sur le crayon pour le modifier, ou sur la corbeille pour le supprimer.'],
      ['To delete, type “confirm” in the window that opens. This stops deletions by accident.', 'Pour supprimer, écrivez « confirmer » dans la fenêtre qui s’ouvre. Cela évite les suppressions par erreur.'],
    ],
    warning: ['Deleting a subscription here does not cancel it with the provider. You will still be charged until you cancel with them.', 'Supprimer un abonnement ici ne le résilie pas chez le fournisseur. Vous serez encore prélevé tant que vous n’aurez pas résilié chez lui.'],
    action: { to: '/app/subscriptions', label: ['Open Subscriptions', 'Ouvrir Abonnements'] },
    related: ['cancel-a-service', 'start-and-end-dates', 'understand-totals'],
  },
  {
    id: 'subscription-limit', category: 'start',
    title: ['I cannot add another subscription', 'Je ne peux plus ajouter d’abonnement'],
    summary: ['Your plan sets how many subscriptions you can follow.', 'Votre offre fixe le nombre d’abonnements que vous pouvez suivre.'],
    keywords: 'limit maximum reached 3 5 unlimited blocked limite maximum atteint bloqué illimité trop',
    details: [
      ['Pro follows up to 3 subscriptions, Custom up to 5, and Premium has no limit.', 'Pro suit jusqu’à 3 abonnements, Custom jusqu’à 5, et Premium n’a pas de limite.'],
      ['At the limit, delete one that you no longer use or move to a larger plan. The ones already saved can always be edited, even if you change to a smaller plan.', 'Une fois la limite atteinte, supprimez un abonnement qui ne sert plus ou passez à une offre plus grande. Ceux déjà enregistrés restent toujours modifiables, même si vous passez à une offre plus petite.'],
    ],
    action: { to: '/app/settings', label: ['Change plan in Settings', 'Changer d’offre dans Paramètres'] },
    related: ['choose-a-plan', 'change-or-cancel-plan', 'edit-or-delete'],
  },
  {
    id: 'understand-totals', category: 'start',
    title: ['How the totals are worked out', 'Comment les totaux sont calculés'],
    summary: ['Why the amount of the month and the monthly average are different.', 'Pourquoi le montant du mois et la moyenne mensuelle sont différents.'],
    keywords: 'total amount wrong sum average forecast currency euro dollar yearly montant faux somme moyenne prévision devise annuel statistiques analyses csv',
    details: [
      ['Payments this month adds up what is really charged this month. A yearly subscription counts in full in its month, and not at all in the others.', '« Paiements ce mois-ci » additionne ce qui est réellement prélevé ce mois-ci. Un abonnement annuel compte en entier le mois de son paiement, et pas du tout les autres mois.'],
      ['The monthly average spreads everything out: a yearly price is divided by 12, and a weekly price is multiplied by 52, then divided by 12.', 'La moyenne mensuelle étale tout : un prix annuel est divisé par 12, et un prix hebdomadaire est multiplié par 52 puis divisé par 12.'],
      ['Amounts in different currencies are shown side by side. They are never converted.', 'Les montants en devises différentes sont affichés côte à côte. Ils ne sont jamais convertis.'],
      ['A subscription without a payment date is left out of the forecast. The page tells you which ones are missing a date.', 'Un abonnement sans date de paiement est absent des prévisions. La page vous indique lesquels n’ont pas de date.'],
    ],
    action: { to: '/app/analytics', label: ['Open Analytics', 'Ouvrir Analyses'] },
    related: ['start-and-end-dates', 'edit-or-delete', 'cheaper-offers'],
  },
  {
    id: 'install-on-phone', category: 'start',
    title: ['Put Banana Sub on your phone', 'Mettre Banana Sub sur votre téléphone'],
    summary: ['There is nothing to download from a store: add the site to your home screen.', 'Rien à télécharger dans une boutique : ajoutez le site à votre écran d’accueil.'],
    keywords: 'app mobile iphone android install home screen application installer écran accueil télécharger store',
    steps: [
      ['Open Banana Sub in Safari on an iPhone, or in Chrome on Android, and sign in.', 'Ouvrez Banana Sub dans Safari sur iPhone, ou dans Chrome sur Android, et connectez-vous.'],
      ['On an iPhone, open the Share menu and choose Add to Home Screen. On Android, open the browser menu and choose Install app or Add to Home screen.', 'Sur iPhone, ouvrez le menu Partager et choisissez « Sur l’écran d’accueil ». Sur Android, ouvrez le menu du navigateur et choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».'],
      ['Open it from its banana icon, like any other app.', 'Ouvrez-la avec son icône banane, comme les autres applications.'],
    ],
    details: [['It needs an internet connection to load and save your subscriptions.', 'Une connexion Internet est nécessaire pour charger et enregistrer vos abonnements.']],
    related: ['add-a-subscription', 'language-and-theme', 'sign-in-problem'],
  },

  // Dates, payments and alerts
  {
    id: 'start-and-end-dates', category: 'dates',
    title: ['Set when a subscription starts, renews and ends', 'Régler le début, le renouvellement et la fin d’un abonnement'],
    summary: ['The calendar draws one bar per subscription, from its start to its end.', 'Le calendrier dessine une barre par abonnement, de son début à sa fin.'],
    keywords: 'calendar date renewal next payment end start missing calendrier prochain paiement début fin échéance date manquante frise barre',
    steps: [
      ['Open Calendar and select the line of the subscription.', 'Ouvrez « Calendrier » et cliquez sur la ligne de l’abonnement.'],
      ['Choose the start, the next payment and, if you know it, the end date.', 'Choisissez le début, le prochain paiement et, si vous la connaissez, la date de fin.'],
      ['Remove the end date with the cross if the subscription finally goes on.', 'Retirez la date de fin avec la croix si l’abonnement continue finalement.'],
    ],
    details: [
      ['Solid colour is the time gone by, light colour the time to come. Each cut in the bar is a payment and the circle is the next one.', 'La couleur pleine est le temps écoulé, la couleur claire le temps à venir. Chaque coupure de la barre est un paiement, et le rond est le prochain.'],
      ['Without a start date, the bar begins at the first payment we know of.', 'Sans date de début, la barre commence au premier paiement connu.'],
    ],
    action: { to: '/app/calendar', label: ['Open Calendar', 'Ouvrir Calendrier'] },
    related: ['renewal-alerts', 'no-alert', 'understand-totals'],
  },
  {
    id: 'renewal-alerts', category: 'dates',
    title: ['Which alerts you receive, and when', 'Quelles alertes vous recevez, et quand'],
    summary: ['Alerts show in the bell, starting three days before a payment.', 'Les alertes s’affichent dans la cloche, à partir de trois jours avant un paiement.'],
    keywords: 'notification reminder bell email push rappel cloche prévenir renouvellement hausse prix mail',
    details: [
      ['Renewals and household bills: an alert when the date falls within the next three days. The check runs once a day.', 'Renouvellements et factures du foyer : une alerte quand la date tombe dans les trois prochains jours. La vérification a lieu une fois par jour.'],
      ['Price increases and decreases: an alert when a bank file you import shows a different amount from the one saved.', 'Hausses et baisses de prix : une alerte quand un relevé bancaire que vous importez montre un montant différent de celui enregistré.'],
      ['Cheaper offers: an alert when a lower public price matches one of your services.', 'Offres moins chères : une alerte quand un prix public plus bas correspond à l’un de vos services.'],
    ],
    warning: ['Alerts appear inside Banana Sub only. No email and no text message is sent, so open the app now and then.', 'Les alertes s’affichent seulement dans Banana Sub. Aucun e-mail ni SMS n’est envoyé : pensez à ouvrir l’app de temps en temps.'],
    action: { to: '/app/notifications', label: ['See my notifications', 'Voir mes notifications'] },
    related: ['no-alert', 'start-and-end-dates', 'import-bank-file'],
  },
  {
    id: 'no-alert', category: 'dates',
    title: ['I did not get an alert', 'Je n’ai pas reçu d’alerte'],
    summary: ['Four things to check, the most common first.', 'Quatre points à vérifier, le plus fréquent en premier.'],
    keywords: 'notification missing nothing not working reminder alerte manquante rien ne marche pas rappel pas prévenu',
    steps: [
      ['Check that the subscription has a next payment date: without one, no alert is possible. Set it in Calendar.', 'Vérifiez que l’abonnement a une date de prochain paiement : sans elle, aucune alerte n’est possible. Réglez-la dans « Calendrier ».'],
      ['Check that the date is within the next three days. Before that, it is too early.', 'Vérifiez que la date est dans les trois prochains jours. Avant, c’est trop tôt.'],
      ['Open Settings, then Notifications, and check that the alert is on. Select Save changes if you turn one on.', 'Ouvrez « Paramètres », puis « Notifications », et vérifiez que l’alerte est activée. Cliquez sur « Enregistrer les modifications » si vous en activez une.'],
      ['Wait until tomorrow if you have just entered the date: the check runs once a day.', 'Attendez le lendemain si vous venez de saisir la date : la vérification a lieu une fois par jour.'],
    ],
    details: [['Paused and cancelled subscriptions do not create renewal alerts.', 'Les abonnements en pause ou résiliés ne créent pas d’alerte de renouvellement.']],
    action: { to: '/app/calendar', label: ['Check my dates', 'Vérifier mes dates'] },
    related: ['renewal-alerts', 'start-and-end-dates'],
  },
  {
    id: 'import-bank-file', category: 'dates',
    title: ['Find subscriptions in a bank statement', 'Retrouver vos abonnements dans un relevé bancaire'],
    summary: ['Import a file from your bank to spot the payments that come back.', 'Importez un fichier de votre banque pour repérer les paiements qui reviennent.'],
    keywords: 'bank csv ofx qfx statement import transactions connect relevé banque importer fichier opérations connexion récurrent format',
    steps: [
      ['On your bank’s website, download your transactions as CSV, OFX or QFX. Two or three months or more give better results.', 'Sur le site de votre banque, téléchargez vos opérations au format CSV, OFX ou QFX. Deux ou trois mois au minimum donnent de meilleurs résultats.'],
      ['Open Bank import and choose the file. Check the default currency.', 'Ouvrez « Import bancaire » et choisissez le fichier. Vérifiez la devise par défaut.'],
      ['Read the preview, then select Save transactions. Lines imported before are skipped.', 'Relisez l’aperçu, puis cliquez sur « Enregistrer les opérations ». Les lignes déjà importées sont ignorées.'],
      ['Under Recurring payments detected, add the ones that really are subscriptions.', 'Dans « Paiements récurrents détectés », ajoutez ceux qui sont vraiment des abonnements.'],
    ],
    details: [
      ['File refused? It needs at least a date, a label and an amount (or debit and credit) column.', 'Fichier refusé ? Il doit contenir au moins une colonne date, une colonne libellé et une colonne montant (ou débit et crédit).'],
      ['Expenses shown as income? Tick “Positive amounts are expenses”.', 'Vos dépenses apparaissent comme des revenus ? Cochez « Les montants positifs correspondent à des dépenses ».'],
      ['Banana Sub never connects to your bank. The file is read in your browser, and only the date, label, amount and currency are saved.', 'Banana Sub ne se connecte jamais à votre banque. Le fichier est lu dans votre navigateur, et seuls la date, le libellé, le montant et la devise sont enregistrés.'],
    ],
    action: { to: '/app/import', label: ['Open Bank import', 'Ouvrir Import bancaire'] },
    related: ['still-charged', 'renewal-alerts', 'privacy'],
  },

  // Save money and cancel
  {
    id: 'cancel-a-service', category: 'save',
    title: ['Cancel a service such as Netflix or a gym', 'Résilier un service, comme Netflix ou une salle de sport'],
    summary: ['Banana Sub guides you, but you cancel with the provider.', 'Banana Sub vous guide, mais la résiliation se fait chez le fournisseur.'],
    keywords: 'cancel stop unsubscribe terminate spotify résilier annuler arrêter désabonner stopper assistant guide préavis',
    steps: [
      ['Open Cancellation assistant and choose the service. It shows the last day to avoid the next payment.', 'Ouvrez « Assistant de résiliation » et choisissez le service. Vous y voyez le dernier jour pour éviter le prochain paiement.'],
      ['Say who charges you: the provider, Apple, Google Play or someone else. The way to cancel depends on it.', 'Indiquez qui vous prélève : le fournisseur, Apple, Google Play ou quelqu’un d’autre. La démarche en dépend.'],
      ['Follow the steps, with the button that opens the official page.', 'Suivez les étapes, avec le bouton qui ouvre la page officielle.'],
      ['Keep the confirmation, then come back, enter the end date and select “I have cancelled”.', 'Gardez la confirmation, puis revenez indiquer la date de fin et cliquer sur « J’ai résilié ».'],
    ],
    details: [['No guide for your service? You still get general steps and a message ready to send. Guides are written for France only.', 'Pas de guide pour votre service ? Vous aurez quand même une marche à suivre générale et un message prêt à envoyer. Les guides sont rédigés pour la France uniquement.']],
    warning: ['Do this a few days before the next payment, and check whether you have a commitment period.', 'Faites-le quelques jours avant le prochain paiement, et vérifiez si vous avez une période d’engagement.'],
    action: { to: '/app/cancellation-assistant', label: ['Open Cancellation assistant', 'Ouvrir l’Assistant de résiliation'] },
    related: ['still-charged', 'edit-or-delete', 'change-or-cancel-plan'],
  },
  {
    id: 'still-charged', category: 'save',
    title: ['I cancelled but I am still charged', 'J’ai résilié mais je suis encore prélevé'],
    summary: ['Prove it with your statements and get a claim letter ready to send.', 'Prouvez-le avec vos relevés et obtenez une réclamation prête à envoyer.'],
    keywords: 'charged after cancellation refund claim proof verified prélèvement après résiliation remboursement réclamation preuve lettre vérifiée',
    steps: [
      ['Open Verified cancellation. If the service is not listed yet, record it with the date of your request and the confirmation reference.', 'Ouvrez « Résiliation vérifiée ». Si le service n’y est pas encore, enregistrez-le avec la date de votre demande et la référence de confirmation.'],
      ['Import your next bank statement in Bank import.', 'Importez votre relevé bancaire suivant dans « Import bancaire ».'],
      ['Come back: the check says Verified if the charge stopped, or Still charged if it did not.', 'Revenez voir : la vérification indique « Vérifié » si le prélèvement s’est arrêté, ou « Toujours prélevé » sinon.'],
      ['If you are still charged, select Download claim, read the letter again and send it to the provider.', 'Si vous êtes toujours prélevé, cliquez sur « Télécharger la réclamation », relisez la lettre et envoyez-la au fournisseur.'],
    ],
    warning: ['A last payment can be normal: many services run until the end of the period already started. Compare it with the end date they confirmed.', 'Un dernier prélèvement peut être normal : beaucoup de services vont jusqu’à la fin de la période en cours. Comparez avec la date de fin qu’ils vous ont confirmée.'],
    action: { to: '/app/cancellation-check', label: ['Open Verified cancellation', 'Ouvrir Résiliation vérifiée'] },
    related: ['cancel-a-service', 'import-bank-file'],
  },
  {
    id: 'cheaper-offers', category: 'save',
    title: ['Find a cheaper offer', 'Trouver une offre moins chère'],
    summary: ['Suggestions appear by themselves for the services you follow.', 'Les suggestions apparaissent toutes seules pour les services que vous suivez.'],
    keywords: 'alternative cheaper save switch price compare alternatives économies moins cher changer comparer prix baisse',
    details: [
      ['They are at the bottom of the Subscriptions page, with the saving over a year. The Savings page keeps the best one for each subscription and adds them up.', 'Elles sont en bas de la page « Abonnements », avec l’économie sur un an. La page « Économies » garde la meilleure pour chaque abonnement et fait le total.'],
      ['Nothing shown? Either no cheaper offer is known for your services, or the amount you entered is already low.', 'Rien ne s’affiche ? Soit aucune offre moins chère n’est connue pour vos services, soit le montant que vous avez saisi est déjà bas.'],
    ],
    warning: ['Prices are public prices in France, without promotions, on the date shown under the list. Check the price on the provider’s site before you switch.', 'Les prix sont des prix publics en France, hors promotions, à la date indiquée sous la liste. Vérifiez le prix sur le site du fournisseur avant de changer.'],
    action: { to: '/app/savings', label: ['Open Savings', 'Ouvrir Économies'] },
    related: ['pay-only-when-used', 'cancel-a-service', 'understand-totals'],
  },
  {
    id: 'pay-only-when-used', category: 'save',
    title: ['Find out what you really use', 'Savoir ce que vous utilisez vraiment'],
    summary: ['See the cost of each use, and plan the months when you can do without.', 'Voyez le coût de chaque utilisation, et prévoyez les mois où vous pouvez vous en passer.'],
    keywords: 'cost per use rotation pause months unused streaming coût par utilisation rotation inutilisé mois planificateur ics',
    steps: [
      ['Open Cost per use and enter how many times you used a service today. After a few weeks, you see what each use costs you over 30 days.', 'Ouvrez « Coût par utilisation » et saisissez combien de fois vous avez utilisé un service aujourd’hui. Après quelques semaines, vous voyez ce que vous coûte chaque utilisation sur 30 jours.'],
      ['Open Rotation planner and untick the months when you will not need a service. The saving over six months updates.', 'Ouvrez « Planificateur de rotation » et décochez les mois où vous n’aurez pas besoin d’un service. L’économie sur six mois se met à jour.'],
      ['Select Export reminders and open the file with your usual calendar app.', 'Cliquez sur « Exporter les rappels » et ouvrez le fichier avec votre agenda habituel.'],
    ],
    warning: ['The planner only reminds you. You pause or cancel each service with its provider.', 'Le planificateur ne fait que vous le rappeler. C’est à vous de suspendre ou de résilier chaque service chez son fournisseur.'],
    action: { to: '/app/usage', label: ['Open Cost per use', 'Ouvrir Coût par utilisation'] },
    related: ['cancel-a-service', 'cheaper-offers'],
  },

  // Household and bills
  {
    id: 'share-with-household', category: 'share',
    title: ['Share subscriptions with your household', 'Partager des abonnements avec votre foyer'],
    summary: ['Invite someone by link. They only see what you choose to share.', 'Invitez une personne par lien. Elle ne voit que ce que vous choisissez de partager.'],
    keywords: 'family household invite member link premium famille foyer inviter membre lien partager couple colocation',
    steps: [
      ['Open Family sharing and create your household.', 'Ouvrez « Partage familial » et créez votre foyer.'],
      ['Enter the person’s email address and select Create invite.', 'Saisissez l’adresse e-mail de la personne et cliquez sur « Créer l’invitation ».'],
      ['Copy the link and send it to them yourself: Banana Sub does not email it.', 'Copiez le lien et envoyez-le-lui vous-même : Banana Sub ne l’envoie pas par e-mail.'],
      ['Choose the subscriptions to share with the Share button.', 'Choisissez les abonnements à partager avec le bouton « Partager ».'],
    ],
    details: [
      ['The link works for seven days, and only for the address you entered. If it has expired, create another one.', 'Le lien est valable sept jours, et seulement pour l’adresse saisie. S’il a expiré, créez-en un autre.'],
      ['This page comes with Premium, or with Custom when you add the option.', 'Cette page est comprise dans Premium, ou dans Custom si vous ajoutez l’option.'],
    ],
    action: { to: '/app/family', label: ['Open Family sharing', 'Ouvrir Partage familial'] },
    related: ['split-costs', 'choose-a-plan', 'household-bills'],
  },
  {
    id: 'split-costs', category: 'share',
    title: ['Get paid back by people you share with', 'Vous faire rembourser par ceux avec qui vous partagez'],
    summary: ['Note each person’s share and who has paid this month.', 'Notez la part de chacun et qui a payé ce mois-ci.'],
    keywords: 'split share owe friend roommate payback partage frais rembourser part ami colocataire doit rappel',
    steps: [
      ['Open Split costs and add a person, the subscription and their monthly share.', 'Ouvrez « Partage des coûts » et ajoutez une personne, l’abonnement et sa part mensuelle.'],
      ['Select Copy reminder to get a ready-made message, and send it the way you like.', 'Cliquez sur « Copier le rappel » pour obtenir un message tout prêt, et envoyez-le comme vous voulez.'],
      ['Select Mark paid once the money has arrived.', 'Cliquez sur « Marquer comme payé » quand l’argent est arrivé.'],
    ],
    details: [['No money goes through Banana Sub: it only keeps track. The person does not need an account.', 'Aucun argent ne passe par Banana Sub : l’app garde seulement le compte. La personne n’a pas besoin d’avoir un compte.']],
    action: { to: '/app/split', label: ['Open Split costs', 'Ouvrir Partage des coûts'] },
    related: ['share-with-household', 'household-bills'],
  },
  {
    id: 'household-bills', category: 'share',
    title: ['Follow rent, electricity and other bills', 'Suivre le loyer, l’électricité et les autres factures'],
    summary: ['Keep recurring bills next to your subscriptions, with their due dates.', 'Gardez vos factures récurrentes à côté de vos abonnements, avec leurs échéances.'],
    keywords: 'bill rent electricity insurance due loyer électricité assurance facture échéance payer eau internet',
    steps: [
      ['Open Bills and select Add a bill.', 'Ouvrez « Factures » et cliquez sur « Ajouter une facture ».'],
      ['Enter its name, amount, frequency and next due date. The due date is what creates the alert.', 'Saisissez son nom, son montant, sa fréquence et sa prochaine échéance. C’est l’échéance qui crée l’alerte.'],
      ['Mark the bill as paid when it is done: the due date moves on to the next period.', 'Marquez la facture comme payée une fois réglée : l’échéance passe à la période suivante.'],
    ],
    details: [['Marking a bill as paid pays nothing. You still pay it the usual way.', 'Marquer une facture comme payée ne paie rien. Vous la réglez toujours comme d’habitude.']],
    action: { to: '/app/bills', label: ['Open Bills', 'Ouvrir Factures'] },
    related: ['renewal-alerts', 'split-costs'],
  },

  // Your Banana Sub plan
  {
    id: 'paid-but-blocked', category: 'plan',
    title: ['I paid but I am still on the pricing page', 'J’ai payé mais je reste sur la page des offres'],
    summary: ['Do not pay again. Most of the time, reloading the page is enough.', 'Ne payez pas une deuxième fois. Le plus souvent, recharger la page suffit.'],
    keywords: 'payment stuck blocked access pricing stripe twice paiement bloqué accès refusé payé deux fois carte offre rien',
    steps: [
      ['Wait a minute, then reload the pricing page. Banana Sub asks Stripe about your payment and opens the app.', 'Attendez une minute, puis rechargez la page des offres. Banana Sub interroge Stripe sur votre paiement et ouvre l’app.'],
      ['Check that you are signed in with the account you used to pay. A Google account and an email account can be two different ones.', 'Vérifiez que vous êtes connecté avec le compte utilisé pour payer. Un compte Google et un compte par e-mail peuvent être deux comptes différents.'],
      ['Look for the Stripe receipt or the charge at your bank. If there is neither, the payment did not go through and you can try again.', 'Cherchez le reçu Stripe ou le débit sur votre compte bancaire. S’il n’y a ni l’un ni l’autre, le paiement n’est pas passé et vous pouvez réessayer.'],
    ],
    warning: ['If you paid twice by mistake, open Settings, then Your plan: a message tells you. Changing plan keeps only one subscription.', 'Si vous avez payé deux fois par erreur, ouvrez « Paramètres », puis « Votre offre » : un message vous le signale. Changer d’offre ne garde qu’un seul abonnement.'],
    action: { to: '/pricing', label: ['Go back to the plans', 'Revenir aux offres'] },
    related: ['change-or-cancel-plan', 'sign-in-problem', 'card-and-invoices'],
  },
  {
    id: 'choose-a-plan', category: 'plan',
    title: ['Choose between Pro, Premium and Custom', 'Choisir entre Pro, Premium et Custom'],
    summary: ['What changes from one plan to another.', 'Ce qui change d’une offre à l’autre.'],
    keywords: 'price plan compare free trial difference prix tarif offre comparer gratuit essai différence',
    details: [
      ['Pro, €4.99 a month: up to 3 subscriptions and every tool except the shared household.', 'Pro, 4,99 € par mois : jusqu’à 3 abonnements et tous les outils, sauf l’espace partagé du foyer.'],
      ['Premium, €8.99 a month: unlimited subscriptions and every tool, including the shared household.', 'Premium, 8,99 € par mois : abonnements illimités et tous les outils, y compris l’espace partagé du foyer.'],
      ['Custom, from €6.99 a month: up to 5 subscriptions, and you add only the tools you want.', 'Custom, à partir de 6,99 € par mois : jusqu’à 5 abonnements, et vous ajoutez seulement les outils que vous voulez.'],
      ['There is no free plan: a paid plan is needed to open the app. You can change plan later.', 'Il n’y a pas d’offre gratuite : une offre payante est nécessaire pour ouvrir l’app. Vous pourrez changer d’offre plus tard.'],
    ],
    action: { to: '/pricing', label: ['Compare the plans', 'Comparer les offres'] },
    related: ['change-or-cancel-plan', 'subscription-limit', 'card-and-invoices'],
  },
  {
    id: 'change-or-cancel-plan', category: 'plan',
    title: ['Change or cancel your Banana Sub plan', 'Changer ou annuler votre offre Banana Sub'],
    summary: ['Everything is in Settings, under Your plan.', 'Tout se passe dans Paramètres, sous « Votre offre ».'],
    keywords: 'upgrade downgrade stop resume banana sub unsubscribe annuler résilier passer premium pro reprendre arrêter abonnement offre',
    steps: [
      ['Open Settings and go to Your plan. You see the plan, when it started and when the current period ends.', 'Ouvrez « Paramètres » et allez à « Votre offre ». Vous y voyez l’offre, sa date de début et la fin de la période en cours.'],
      ['Select Change plan: the plans page opens. Choose another one and confirm. It applies at once: Stripe charges the difference for the days left, or keeps it as credit.', 'Cliquez sur « Changer d’offre » : la page des offres s’ouvre. Choisissez-en une autre et confirmez. C’est immédiat : Stripe débite la différence pour les jours restants, ou la garde en crédit.'],
      ['Select Cancel my plan to stop. You keep your access until the end date shown, and nothing more is charged.', 'Cliquez sur « Annuler mon offre » pour arrêter. Vous gardez votre accès jusqu’à la date de fin affichée, et plus rien n’est débité ensuite.'],
      ['Changed your mind? Select Resume my plan before that date.', 'Vous changez d’avis ? Cliquez sur « Reprendre mon offre » avant cette date.'],
    ],
    details: [['After the end date, the app closes until you choose a plan again.', 'Après la date de fin, l’app se ferme jusqu’à ce que vous repreniez une offre.']],
    action: { to: '/app/settings', label: ['Open Settings', 'Ouvrir Paramètres'] },
    related: ['card-and-invoices', 'export-or-delete', 'choose-a-plan'],
  },
  {
    id: 'card-and-invoices', category: 'plan',
    title: ['Change card, get an invoice, ask for a refund', 'Changer de carte, obtenir une facture, demander un remboursement'],
    summary: ['Cards and invoices are kept by Stripe, our payment provider.', 'Les cartes et les factures sont gérées par Stripe, notre prestataire de paiement.'],
    keywords: 'payment method declined receipt refund withdraw 14 days moyen paiement refusé reçu rembourser rétractation 14 jours facture carte',
    steps: [
      ['Open Settings, go to Your plan and select Card and invoices.', 'Ouvrez « Paramètres », allez à « Votre offre » et cliquez sur « Carte et factures ».'],
      ['On the Stripe page, change your card or download an invoice.', 'Sur la page Stripe, changez de carte ou téléchargez une facture.'],
    ],
    details: [
      ['Payment refused? Check the date and the limit of the card, then confirm the payment in your bank’s app if it asks you to.', 'Paiement refusé ? Vérifiez la date et le plafond de la carte, puis validez le paiement dans l’application de votre banque si elle vous le demande.'],
      ['Consumers in the European Union can withdraw within 14 days of subscribing. Use the withdrawal form below.', 'Les consommateurs de l’Union européenne peuvent se rétracter dans les 14 jours qui suivent la souscription. Utilisez le formulaire de rétractation ci-dessous.'],
    ],
    action: { to: '/app/settings', label: ['Open Settings', 'Ouvrir Paramètres'] },
    links: [{ to: '/withdraw', label: ['Withdrawal form', 'Formulaire de rétractation'] }],
    related: ['change-or-cancel-plan', 'paid-but-blocked'],
  },

  // Account and data
  {
    id: 'sign-in-problem', category: 'account',
    title: ['I cannot sign in', 'Je n’arrive pas à me connecter'],
    summary: ['Forgotten password, Google account or missing email.', 'Mot de passe oublié, compte Google ou e-mail introuvable.'],
    keywords: 'login password forgot google email reset confirmation connexion mot de passe oublié réinitialiser identifiant incorrect mail spam',
    steps: [
      ['If you signed up with Google, use Continue with Google: that account has no password here.', 'Si vous vous êtes inscrit avec Google, utilisez « Continue with Google » : ce compte n’a pas de mot de passe ici.'],
      ['Otherwise, select Forgot password? on the login page, enter your address and open the link you receive.', 'Sinon, cliquez sur « Forgot password? » sur la page de connexion, saisissez votre adresse et ouvrez le lien reçu.'],
      ['No email after a few minutes? Look in your spam folder and check the spelling of the address.', 'Pas d’e-mail après quelques minutes ? Regardez dans les indésirables et vérifiez l’orthographe de l’adresse.'],
      ['Avoid asking many times in a row: after too many requests, you have to wait before another email can leave.', 'Évitez de recommencer plusieurs fois de suite : après trop de demandes, il faut attendre avant qu’un nouvel e-mail puisse partir.'],
    ],
    warning: ['Nobody from Banana Sub will ever ask you for your password.', 'Personne chez Banana Sub ne vous demandera jamais votre mot de passe.'],
    links: [{ to: '/forgot-password', label: ['Reset my password', 'Réinitialiser mon mot de passe'] }],
    related: ['profile-and-email', 'paid-but-blocked'],
  },
  {
    id: 'profile-and-email', category: 'account',
    title: ['Change your name, photo or email', 'Changer votre nom, votre photo ou votre e-mail'],
    summary: ['In Settings, under Profile.', 'Dans Paramètres, sous « Profil ».'],
    keywords: 'profile picture avatar address name photo profil adresse prénom image',
    steps: [
      ['Open Settings. For the photo, select Change photo: JPG, PNG or WebP, up to 5 MB.', 'Ouvrez « Paramètres ». Pour la photo, cliquez sur « Changer la photo » : JPG, PNG ou WebP, 5 Mo au maximum.'],
      ['Change your name or address, then select Save profile.', 'Modifiez votre nom ou votre adresse, puis cliquez sur « Enregistrer le profil ».'],
      ['For a new address, open the confirmation message in both your old and new inboxes. Until then, the old address stays active.', 'Pour une nouvelle adresse, ouvrez le message de confirmation dans l’ancienne et la nouvelle boîte. En attendant, l’ancienne adresse reste active.'],
    ],
    action: { to: '/app/settings', label: ['Open Settings', 'Ouvrir Paramètres'] },
    related: ['sign-in-problem', 'export-or-delete'],
  },
  {
    id: 'language-and-theme', category: 'account',
    title: ['Change the language or the theme', 'Changer la langue ou le thème'],
    summary: ['French or English, light or dark.', 'Français ou anglais, clair ou sombre.'],
    keywords: 'french english dark mode light langue français anglais mode sombre clair nuit apparence',
    details: [
      ['Both are at the bottom of Settings, under Language and Appearance. The moon or sun in the sidebar also switches the theme.', 'Les deux sont dans « Paramètres », sous « Langue » et « Apparence ». La lune ou le soleil de la barre latérale change aussi le thème.'],
      ['The choice is kept in your browser, so set it once on each device.', 'Le choix est gardé dans votre navigateur : réglez-le une fois sur chaque appareil.'],
      ['The login and legal pages are in English for now.', 'Les pages de connexion et les pages légales sont en anglais pour le moment.'],
    ],
    action: { to: '/app/settings', label: ['Open Settings', 'Ouvrir Paramètres'] },
    related: ['profile-and-email', 'install-on-phone'],
  },
  {
    id: 'export-or-delete', category: 'account',
    title: ['Download your data or delete your account', 'Télécharger vos données ou supprimer votre compte'],
    summary: ['At the bottom of Settings, under Account and data.', 'En bas de Paramètres, sous « Compte et données ».'],
    keywords: 'gdpr export erase close account rgpd exporter effacer fermer compte données personnelles',
    steps: [
      ['Select Export my data first if you want to keep a copy.', 'Cliquez d’abord sur « Exporter mes données » si vous voulez garder une copie.'],
      ['Select Delete my account, then type “confirm” in the window.', 'Cliquez sur « Supprimer mon compte », puis écrivez « confirm » dans la fenêtre.'],
    ],
    warning: ['Deletion is final: your subscriptions, dates and settings are erased, and your paid plan stops at once, even if days are left.', 'La suppression est définitive : vos abonnements, vos dates et vos réglages sont effacés, et votre offre payante s’arrête aussitôt, même s’il reste des jours.'],
    action: { to: '/app/settings', label: ['Open Settings', 'Ouvrir Paramètres'] },
    related: ['change-or-cancel-plan', 'privacy'],
  },
  {
    id: 'privacy', category: 'account',
    title: ['What Banana Sub knows about you', 'Ce que Banana Sub sait de vous'],
    summary: ['What you enter, and nothing from your bank unless you import it.', 'Ce que vous saisissez, et rien de votre banque sauf si vous l’importez.'],
    keywords: 'security privacy bank data sell safe sécurité confidentialité vie privée banque vendre données sûr',
    details: [
      ['Banana Sub has no access to your bank account, your card number or your accounts with other services.', 'Banana Sub n’a accès ni à votre compte bancaire, ni à votre numéro de carte, ni à vos comptes chez d’autres services.'],
      ['Your card details are entered on Stripe’s page and stay with Stripe.', 'Vos données de carte sont saisies sur la page de Stripe et restent chez Stripe.'],
      ['Your data is not sold and not used for advertising. The Privacy Policy lists the providers that process it.', 'Vos données ne sont ni vendues, ni utilisées pour de la publicité. La politique de confidentialité liste les prestataires qui les traitent.'],
    ],
    links: [{ to: '/privacy', label: ['Privacy Policy', 'Politique de confidentialité'] }],
    related: ['export-or-delete', 'import-bank-file'],
  },
]
