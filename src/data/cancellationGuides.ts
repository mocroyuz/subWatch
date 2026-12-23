/**
 * How to cancel each service the app offers, written from the provider's own help pages (France).
 * When a provider changes its page, correct the guide and GUIDES_CHECKED_ON together.
 */
export const GUIDES_CHECKED_ON = '2026-12-23'

export type GuideText = readonly [en: string, fr: string]

export interface CancellationGuide {
  id: string
  name: string
  match: RegExp
  /** Where the cancellation starts. */
  open: string
  /** The official page these steps come from. */
  source: string
  steps: GuideText[]
  /** Days to ask before the next payment, when the provider sets one. */
  noticeDays?: number
  /** What costs money or data when it is missed. */
  warnings?: GuideText[]
  /** Sold only by the provider, or only through Apple: no need to ask who bills. */
  soldBy?: 'provider' | 'apple'
}

const GYM_NOTICE: GuideText = ['You usually still pay during the four weeks of notice.', 'Vous payez en général encore pendant les quatre semaines de préavis.']
const COMMITMENT: GuideText = ['With a 52-week commitment, you can only leave at its end, except for a legitimate reason such as a move or a health problem. Check your contract.', 'Avec un engagement de 52 semaines, vous ne pouvez partir qu’à son terme, sauf motif légitime comme un déménagement ou un problème de santé. Vérifiez votre contrat.']

/** First match wins. */
export const cancellationGuides: CancellationGuide[] = [
  {
    id: 'netflix', name: 'Netflix', match: /\bnetflix\b/, open: 'https://www.netflix.com/cancelplan', source: 'https://help.netflix.com/fr/node/407',
    steps: [
      ['Sign in to the Netflix account you pay for.', 'Connectez-vous au compte Netflix que vous payez.'],
      ['On the cancellation page, choose Cancel, then finish the cancellation.', 'Sur la page de résiliation, choisissez « Annuler », puis finalisez l’annulation.'],
      ['Check that the confirmation email has arrived.', 'Vérifiez que l’e-mail de confirmation est arrivé.'],
    ],
    warnings: [['Deleting the app or signing out cancels nothing.', 'Supprimer l’application ou se déconnecter ne résilie rien.']],
  },
  {
    id: 'crunchyroll', name: 'Crunchyroll', match: /\bcrunchyroll\b/, open: 'https://www.crunchyroll.com/', source: 'https://help.crunchyroll.com/hc/fr/articles/17931128982164-Comment-r%C3%A9silier-mon-abonnement',
    steps: [
      ['In a browser, sign in, then open your profile, Settings and the subscription information.', 'Dans un navigateur, connectez-vous, puis ouvrez votre profil, « Paramètres » et « Infos d’abonnement ».'],
      ['Choose to cancel the subscription and refuse the offers to stay.', 'Choisissez d’annuler l’abonnement et refusez les offres pour rester.'],
      ['Go to the last screen: until then, nothing is cancelled.', 'Allez jusqu’au dernier écran : avant, rien n’est résilié.'],
    ],
    warnings: [['Removing your card does not cancel the subscription.', 'Retirer votre carte ne résilie pas l’abonnement.']],
  },
  {
    id: 'spotify', name: 'Spotify', match: /\bspotify\b/, open: 'https://www.spotify.com/account/', source: 'https://support.spotify.com/us/article/cancel-premium/',
    steps: [
      ['Sign in to your account page on the Spotify website.', 'Connectez-vous à la page de votre compte, sur le site de Spotify.'],
      ['Open the management of your plan and select Cancel subscription.', 'Ouvrez la gestion de votre abonnement et choisissez de l’annuler.'],
      ['Continue until the confirmation message.', 'Continuez jusqu’au message de confirmation.'],
    ],
    warnings: [
      ['During a free trial, Premium stops at once.', 'Pendant un essai gratuit, Premium s’arrête tout de suite.'],
      ['On Family or Duo, only the plan manager can cancel, and everyone loses Premium.', 'Avec Famille ou Duo, seul le gestionnaire peut résilier, et tout le monde perd Premium.'],
    ],
  },
  {
    id: 'deezer', name: 'Deezer', match: /\bdeezer\b/, open: 'https://www.deezer.com/', source: 'https://support.deezer.com/hc/fr/articles/214349245-R%C3%A9silier-votre-abonnement-Deezer',
    steps: [
      ['On the site or in the app, open your profile, then the account settings.', 'Sur le site ou dans l’app, ouvrez votre profil, puis les paramètres du compte.'],
      ['Choose to manage your subscription, then to cancel it at the bottom of the page.', 'Choisissez de gérer votre abonnement, puis de le résilier, en bas de la page.'],
      ['Give a reason and confirm.', 'Indiquez un motif et confirmez.'],
    ],
    warnings: [['Downloaded music can no longer be played offline afterwards.', 'La musique téléchargée ne pourra plus être écoutée hors connexion ensuite.']],
  },
  {
    id: 'youtube', name: 'YouTube Premium', match: /\byoutube\b/, open: 'https://www.youtube.com/paid_memberships', source: 'https://support.google.com/youtube/answer/6308278?hl=fr',
    steps: [
      ['Open your paid memberships on YouTube and select the one to stop.', 'Ouvrez vos abonnements payants sur YouTube et choisissez celui à arrêter.'],
      ['Select Deactivate, then continue to cancel.', 'Cliquez sur « Désactiver », puis continuez pour annuler.'],
      ['Give a reason and confirm.', 'Indiquez un motif et confirmez.'],
    ],
    warnings: [['YouTube also offers to pause: a pause ends by itself and payments start again.', 'YouTube propose aussi une pause : elle se termine toute seule et les paiements reprennent.']],
  },
  {
    id: 'disney', name: 'Disney+', match: /\bdisney\b/, open: 'https://www.disneyplus.com/account', source: 'https://help.disneyplus.com/fr/article/disneyplus-fr-ht-account-management-faq',
    steps: [
      ['In a browser, open the account page of Disney+ and sign in.', 'Dans un navigateur, ouvrez la page « Compte » de Disney+ et connectez-vous.'],
      ['In the subscription section, select your plan, then choose to cancel it.', 'Dans la partie abonnement, choisissez votre offre, puis sa résiliation.'],
      ['Confirm until the end date is shown.', 'Confirmez jusqu’à voir la date de fin.'],
    ],
    warnings: [['If your phone or internet operator includes Disney+, you cancel with the operator.', 'Si votre opérateur mobile ou Internet inclut Disney+, la résiliation se fait chez lui.']],
  },
  {
    id: 'prime', name: 'Amazon Prime', match: /\b(amazon prime|prime video|amazon)\b/, open: 'https://www.amazon.fr/gp/primecentral', source: 'https://www.amazon.fr/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y',
    steps: [
      ['Open your Prime membership page and sign in.', 'Ouvrez la page de votre inscription Prime et connectez-vous.'],
      ['Select the option to update or cancel, then follow the screens.', 'Choisissez l’option pour mettre à jour ou annuler, puis suivez les écrans.'],
      ['Stop only when you see the end date of your membership.', 'Ne vous arrêtez que lorsque la date de fin de votre inscription s’affiche.'],
    ],
    warnings: [['If you have not used any Prime benefit in this period, Amazon may refund you. Look at the offer before you confirm.', 'Si vous n’avez utilisé aucun avantage Prime pendant cette période, Amazon peut vous rembourser. Regardez ce qui est proposé avant de confirmer.']],
  },
  {
    id: 'icloud', name: 'iCloud+', match: /\bicloud\b/, open: 'https://support.apple.com/fr-fr/108318', source: 'https://support.apple.com/fr-fr/108318', soldBy: 'apple',
    steps: [
      ['On your iPhone, open Settings, touch your name, then Subscriptions.', 'Sur votre iPhone, ouvrez « Réglages », touchez votre nom, puis « Abonnements ».'],
      ['Touch iCloud+, then Cancel Subscription. On older versions, choose the free 5 GB plan in the iCloud storage settings.', 'Touchez « iCloud+ », puis « Résilier l’abonnement ». Sur les anciennes versions, choisissez l’offre gratuite de 5 Go dans les réglages de stockage iCloud.'],
    ],
    warnings: [['Above 5 GB, your photos stop syncing and your iPhone stops backing up. Copy your files elsewhere first.', 'Au-delà de 5 Go, vos photos ne se synchronisent plus et votre iPhone ne se sauvegarde plus. Copiez d’abord vos fichiers ailleurs.']],
  },
  {
    id: 'gemini', name: 'Gemini Advanced', match: /\b(gemini|google ai)\b/, open: 'https://one.google.com/', source: 'https://support.google.com/googleone/answer/9056360?hl=fr',
    steps: [
      ['Gemini’s paid plan belongs to Google One: open Google One with the right Google account.', 'L’offre payante de Gemini fait partie de Google One : ouvrez Google One avec le bon compte Google.'],
      ['Open the settings and choose to cancel the plan.', 'Ouvrez les paramètres et choisissez d’annuler l’abonnement.'],
      ['Confirm, and wait for the confirmation message.', 'Confirmez, et attendez le message de confirmation.'],
    ],
    warnings: [['The storage included in the plan goes too. Check how much space you use.', 'Le stockage compris dans l’offre disparaît aussi. Vérifiez l’espace que vous utilisez.']],
  },
  {
    id: 'google-one', name: 'Google One', match: /\bgoogle one\b/, open: 'https://one.google.com/', source: 'https://support.google.com/googleone/answer/9056360?hl=fr',
    steps: [
      ['Open Google One with the Google account that pays.', 'Ouvrez Google One avec le compte Google qui paie.'],
      ['Open the settings and choose to cancel the plan.', 'Ouvrez les paramètres et choisissez d’annuler l’abonnement.'],
      ['Confirm, and wait for the confirmation message.', 'Confirmez, et attendez le message de confirmation.'],
    ],
    warnings: [['Above the free storage, Gmail can stop receiving messages. Make room first.', 'Au-delà du stockage gratuit, Gmail peut cesser de recevoir des messages. Faites d’abord de la place.']],
  },
  {
    id: 'dropbox', name: 'Dropbox', match: /\bdropbox\b/, open: 'https://www.dropbox.com/', source: 'https://help.dropbox.com/plans/downgrade-dropbox-individual-plans',
    steps: [
      ['Sign in on dropbox.com, select your picture and open the management of your account.', 'Connectez-vous sur dropbox.com, cliquez sur votre photo et ouvrez la gestion du compte.'],
      ['Choose to cancel the plan, at the bottom of the page.', 'Choisissez d’annuler l’offre, en bas de la page.'],
      ['Give a reason and continue until the end.', 'Indiquez un motif et continuez jusqu’au bout.'],
    ],
    warnings: [['You go back to 2 GB. Your files stay, but they stop syncing if there are too many.', 'Vous revenez à 2 Go. Vos fichiers restent, mais ne se synchronisent plus s’il y en a trop.']],
  },
  {
    id: 'chatgpt', name: 'ChatGPT', match: /\b(chat ?gpt|openai)\b/, open: 'https://chatgpt.com/', source: 'https://help.openai.com/en/articles/7232927-canceling-your-chatgpt-subscription', noticeDays: 1,
    steps: [
      ['Sign in on chatgpt.com and open Settings from your account menu.', 'Connectez-vous sur chatgpt.com et ouvrez les paramètres depuis le menu du compte.'],
      ['Open Billing.', 'Ouvrez la partie facturation (Billing).'],
      ['Under Cancel plan, select Cancel and confirm.', 'Sous l’annulation de l’offre (Cancel plan), cliquez sur annuler et confirmez.'],
    ],
    warnings: [['Deleting the app does not stop the payments.', 'Supprimer l’application n’arrête pas les paiements.']],
  },
  {
    id: 'claude', name: 'Claude', match: /\b(claude|anthropic)\b/, open: 'https://claude.ai/settings/billing', source: 'https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription', noticeDays: 1,
    steps: [
      ['Sign in on claude.ai, select your name and open Settings.', 'Connectez-vous sur claude.ai, cliquez sur votre nom et ouvrez les paramètres.'],
      ['Open Billing and select Cancel.', 'Ouvrez la facturation (Billing) et cliquez sur annuler.'],
      ['Follow the screens until the confirmation.', 'Suivez les écrans jusqu’à la confirmation.'],
    ],
  },
  {
    id: 'adobe', name: 'Adobe Creative Cloud', match: /\b(adobe|creative cloud|photoshop|lightroom)\b/, open: 'https://account.adobe.com/plans', source: 'https://helpx.adobe.com/account/individual/terms-policies-and-regulations/adobe-subscription-terms.html',
    steps: [
      ['Sign in to your Adobe account and open the management of your plan.', 'Connectez-vous à votre compte Adobe et ouvrez la gestion de votre formule.'],
      ['Choose to cancel it. Read the amount shown before you confirm.', 'Choisissez de la résilier. Lisez le montant affiché avant de confirmer.'],
      ['Confirm only if this amount suits you.', 'Confirmez seulement si ce montant vous convient.'],
    ],
    warnings: [['An annual plan paid monthly has an exit fee: after 14 days, Adobe asks for half of the months left. Close to the yearly date, waiting can cost less.', 'Une formule annuelle payée au mois a des frais de sortie : après 14 jours, Adobe demande la moitié des mois restants. Près de la date anniversaire, attendre peut coûter moins cher.']],
  },
  {
    id: 'canva', name: 'Canva', match: /\bcanva\b/, open: 'https://www.canva.com/settings/', source: 'https://www.canva.com/help/cancel-canva-plan/',
    steps: [
      ['Sign in to the Canva account or team that pays, then open Settings.', 'Connectez-vous au compte ou à l’équipe Canva qui paie, puis ouvrez les paramètres.'],
      ['Open the billing section and choose to cancel the plan.', 'Ouvrez la partie facturation et choisissez d’annuler l’abonnement.'],
      ['Follow the screens until the confirmation email.', 'Suivez les écrans jusqu’à l’e-mail de confirmation.'],
    ],
    warnings: [['Canva may offer a three-month pause: payments start again afterwards.', 'Canva peut proposer une pause de trois mois : les paiements reprennent ensuite.']],
  },
  {
    id: 'xbox', name: 'Xbox Game Pass', match: /\b(xbox|game pass)\b/, open: 'https://account.microsoft.com/services', source: 'https://support.microsoft.com/fr-fr/accounts-billing/subscriptions/cancel-your-microsoft-subscription', noticeDays: 2, soldBy: 'provider',
    steps: [
      ['Open your Microsoft services with the account that pays for Game Pass.', 'Ouvrez vos services Microsoft avec le compte qui paie le Game Pass.'],
      ['Find Game Pass, select Manage, then cancel.', 'Trouvez le Game Pass, cliquez sur « Gérer », puis annulez.'],
      ['Follow the instructions to the end.', 'Suivez les instructions jusqu’au bout.'],
    ],
    warnings: [['If you see an option to turn recurring billing on, it is already cancelled.', 'Si vous voyez une option pour activer la facturation périodique, c’est déjà résilié.']],
  },
  {
    id: 'playstation', name: 'PlayStation Plus', match: /\b(playstation|ps plus|psn)\b/, open: 'https://www.playstation.com/en-us/support/subscriptions/cancel-playstation-plus/', source: 'https://www.playstation.com/en-us/support/subscriptions/cancel-playstation-plus/', soldBy: 'provider',
    steps: [
      ['On a PS5, open Settings, Users and Accounts, Account, then Payment and Subscriptions. On the web, sign in to the management of your account.', 'Sur PS5, ouvrez « Paramètres », « Utilisateurs et comptes », « Compte », puis « Paiement et abonnements ». Sur le web, connectez-vous à la gestion de votre compte.'],
      ['Open Subscriptions and choose PlayStation Plus.', 'Ouvrez « Abonnements » et choisissez PlayStation Plus.'],
      ['Cancel it and confirm.', 'Annulez-le et confirmez.'],
    ],
    warnings: [['At the end, you lose online play and access to the monthly games.', 'À la fin, vous perdez le jeu en ligne et l’accès aux jeux mensuels.']],
  },
  {
    id: 'notion', name: 'Notion', match: /\bnotion\b/, open: 'https://www.notion.so/', source: 'https://www.notion.com/help/upgrade-or-downgrade-your-plan',
    steps: [
      ['On a computer, open Settings from the sidebar, then Billing.', 'Sur ordinateur, ouvrez les paramètres depuis la barre latérale, puis la facturation (Billing).'],
      ['Select Change plan and choose the free plan.', 'Cliquez sur le changement d’offre et choisissez l’offre gratuite.'],
      ['Answer the question and confirm. Notion shows when the paid plan ends.', 'Répondez à la question et confirmez. Notion affiche la fin de l’offre payante.'],
    ],
    warnings: [['Only an owner of the workspace can do it.', 'Seul un propriétaire de l’espace de travail peut le faire.']],
  },
  {
    id: 'obsidian', name: 'Obsidian', match: /\bobsidian\b/, open: 'https://obsidian.md/account', source: 'https://obsidian.md/help/refunds', soldBy: 'provider',
    steps: [
      ['Sign in to your account on the Obsidian website.', 'Connectez-vous à votre compte sur le site d’Obsidian.'],
      ['Open Sync or Publish and stop the automatic renewal.', 'Ouvrez Sync ou Publish et arrêtez le renouvellement automatique.'],
    ],
    warnings: [
      ['Paid less than 7 days ago? You can ask for a full refund in the invoices section.', 'Payé il y a moins de 7 jours ? Vous pouvez demander un remboursement complet dans la partie factures.'],
      ['Keep a copy of your notes on your computer before Sync ends.', 'Gardez une copie de vos notes sur votre ordinateur avant la fin de Sync.'],
    ],
  },
  {
    id: 'audible', name: 'Audible', match: /\baudible\b/, open: 'https://www.audible.fr/contactus', source: 'https://aide.audible.fr/s/article/cancel-membership?language=fr',
    steps: [
      ['Use your remaining credits first.', 'Utilisez d’abord vos crédits restants.'],
      ['On the Audible website, in a browser, open the page to cancel and sign in.', 'Sur le site d’Audible, dans un navigateur, ouvrez la page de résiliation et connectez-vous.'],
      ['Follow the screens until the confirmation.', 'Suivez les écrans jusqu’à la confirmation.'],
    ],
    warnings: [['Unused credits are lost when you cancel. Books bought with a credit stay yours.', 'Les crédits non utilisés sont perdus à la résiliation. Les livres achetés avec un crédit restent à vous.']],
  },
  {
    id: 'storytel', name: 'Storytel', match: /\bstorytel\b/, open: 'https://www.storytel.com/', source: 'https://support.storytel.com/hc/en-001/articles/360010486719-Cancel-your-subscription',
    steps: [
      ['Sign in to your account on the Storytel website.', 'Connectez-vous à votre compte sur le site de Storytel.'],
      ['Open Subscription and choose to cancel under your current plan.', 'Ouvrez la partie abonnement et choisissez d’annuler sous votre offre actuelle.'],
      ['Confirm, then check the email you receive.', 'Confirmez, puis vérifiez l’e-mail reçu.'],
    ],
  },
  {
    id: 'fitness-park', name: 'Fitness Park', match: /\bfitness ?park\b/, open: 'https://www.fitnesspark.fr/', source: 'https://www.fitnesspark.fr/conditions-generales-de-ventes/', noticeDays: 28, soldBy: 'provider',
    steps: [
      ['Open your member area on the Fitness Park website.', 'Ouvrez votre espace adhérent sur le site de Fitness Park.'],
      ['Choose to cancel your subscription and fill in the request.', 'Choisissez de résilier votre abonnement et remplissez la demande.'],
      ['Keep the confirmation, with the date it takes effect.', 'Gardez la confirmation, avec la date de prise d’effet.'],
    ],
    warnings: [GYM_NOTICE, COMMITMENT],
  },
  {
    id: 'basic-fit', name: 'Basic-Fit', match: /\bbasic[ -]?fit\b/, open: 'https://www.basic-fit.com/fr-fr/service/cancellation', source: 'https://www.basic-fit.com/fr-fr/resilier', noticeDays: 28, soldBy: 'provider',
    steps: [
      ['Open the online cancellation form, or sign in to My Basic-Fit. The self-service terminal in the club works too.', 'Ouvrez le formulaire de résiliation en ligne, ou connectez-vous à Mon Basic-Fit. La borne du club fonctionne aussi.'],
      ['Have your membership number ready: it is under your name in the app.', 'Préparez votre numéro de membre : il est sous votre nom dans l’application.'],
      ['Send the request and keep the confirmation email.', 'Envoyez la demande et gardez l’e-mail de confirmation.'],
    ],
    warnings: [GYM_NOTICE, COMMITMENT],
  },
  {
    id: 'keepcool', name: 'Keepcool', match: /\bkeep ?cool\b/, open: 'https://www.keepcool.fr/faq#gerer-ton-abonnement', source: 'https://www.keepcool.fr/faq', noticeDays: 28, soldBy: 'provider',
    steps: [
      ['Send your request with the online cancellation form, by email to your club, or by registered letter.', 'Envoyez votre demande avec le formulaire de résiliation en ligne, par e-mail à votre club, ou en recommandé.'],
      ['Give your name, your club and your member number.', 'Indiquez votre nom, votre club et votre numéro d’adhérent.'],
      ['Ask for a written confirmation with the end date.', 'Demandez une confirmation écrite avec la date de fin.'],
    ],
    warnings: [GYM_NOTICE, COMMITMENT],
  },
]

export type Biller = 'provider' | 'apple' | 'google' | 'partner'

/** When a store or an operator collects the money, the provider cannot cancel: the steps are the same for every service. */
export const billerGuides: Record<Exclude<Biller, 'provider'>, { open?: string; source?: string; steps: GuideText[]; warnings: GuideText[] }> = {
  apple: {
    open: 'https://account.apple.com/account/manage/section/subscriptions', source: 'https://support.apple.com/fr-fr/118428',
    steps: [
      ['On your iPhone, open Settings, touch your name, then Subscriptions. On a computer, use the button below.', 'Sur votre iPhone, ouvrez « Réglages », touchez votre nom, puis « Abonnements ». Sur ordinateur, utilisez le bouton ci-dessous.'],
      ['Choose the service, then cancel the subscription.', 'Choisissez le service, puis annulez l’abonnement.'],
      ['Check that an end date is shown.', 'Vérifiez qu’une date de fin s’affiche.'],
    ],
    warnings: [['Not in the list? It was bought with another Apple account, or you pay the provider directly.', 'Il n’est pas dans la liste ? Il a été pris avec un autre compte Apple, ou vous payez directement le fournisseur.']],
  },
  google: {
    open: 'https://play.google.com/store/account/subscriptions', source: 'https://support.google.com/googleplay/answer/7018481?hl=fr',
    steps: [
      ['Open your Google Play subscriptions with the Google account that pays.', 'Ouvrez vos abonnements Google Play avec le compte Google qui paie.'],
      ['Choose the service, then cancel the subscription.', 'Choisissez le service, puis annulez l’abonnement.'],
      ['Follow the instructions until the end date is shown.', 'Suivez les instructions jusqu’à voir la date de fin.'],
    ],
    warnings: [['Uninstalling the app does not stop the payments.', 'Désinstaller l’application n’arrête pas les paiements.']],
  },
  partner: {
    steps: [
      ['Find who charges you: the name is on your bank statement or on your phone or internet bill.', 'Trouvez qui vous prélève : son nom est sur votre relevé bancaire, ou sur votre facture mobile ou Internet.'],
      ['Sign in to your account with this company and open the options or services.', 'Connectez-vous à votre compte chez cette entreprise et ouvrez les options ou services.'],
      ['Remove the option, then ask for a written confirmation.', 'Retirez l’option, puis demandez une confirmation écrite.'],
    ],
    warnings: [['The provider cannot do it for you, and the notice depends on this company.', 'Le fournisseur ne peut pas le faire à votre place, et le préavis dépend de cette entreprise.']],
  },
}

/** For a service without a guide. In France, sites that sell online have had to offer online cancellation since 1 June 2023. */
export const generalGuide = {
  source: 'https://www.economie.gouv.fr/dgccrf/resiliation-des-contrats-quels-changements-pour-les-professionnels',
  steps: [
    ['On the company’s website, look for “Résilier votre contrat”, often at the bottom of the page or in your account.', 'Sur le site de l’entreprise, cherchez « Résilier votre contrat », souvent en bas de page ou dans votre compte.'],
    ['Fill in the request, check the summary and send it.', 'Remplissez la demande, vérifiez le récapitulatif et envoyez-la.'],
    ['Nothing on the site? Send the message below to customer service.', 'Rien sur le site ? Envoyez le message ci-dessous au service client.'],
  ] as GuideText[],
  warnings: [
    ['In France, a company that sells its subscriptions online must also let you cancel online, even if you signed up in a shop. The notice and commitment in your contract still apply.', 'En France, une entreprise qui vend ses abonnements en ligne doit aussi permettre de résilier en ligne, même si vous avez souscrit en boutique. Le préavis et l’engagement prévus au contrat restent valables.'],
  ] as GuideText[],
}

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const findCancellationGuide = (name: string) => cancellationGuides.find((guide) => guide.match.test(plain(name)))
