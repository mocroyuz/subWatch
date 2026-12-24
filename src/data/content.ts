import type { InfoContent } from '../pages/info/InfoPage'

/** The About page. What it says about the product must stay true of the app (see product.ts). */
export const aboutContent: Record<'en' | 'fr', InfoContent> = {
  en: {
    title: 'About Banana Sub',
    intro: 'Banana Sub is an online subscription manager. It helps people see the subscriptions they pay for, stay aware of the next payments and spot cheaper offers.',
    sections: [
      { heading: 'Why it exists', body: 'Recurring payments are easy to start and easy to forget. Renewals arrive unnoticed. Banana Sub puts everything in one place so you can decide what is worth keeping.' },
      { heading: 'Who it is for', body: 'People who pay for several services, such as streaming, music, storage, software or a gym, and want a clear total without giving access to their bank account. Price comparisons and cancellation guides are written for France.' },
      { heading: 'What sets it apart', body: 'It never connects to your bank: you enter your subscriptions, or import a statement file that is read in your browser. It also goes further than a list, with cheaper offers, steps to cancel and a check that the charge really stopped.' },
      { heading: 'What it does not do', body: 'It does not cancel on your behalf, does not move money and does not send emails or text messages: alerts show inside the app.' },
      { heading: 'Where the product is today', body: 'Banana Sub is in early development and new features are added regularly. See the Privacy Policy for how your data is handled.' },
    ],
  },
  fr: {
    title: 'À propos de Banana Sub',
    intro: 'Banana Sub est un gestionnaire d’abonnements en ligne. Il aide à voir les abonnements que l’on paie, à anticiper les prochains prélèvements et à repérer des offres moins chères.',
    sections: [
      { heading: 'Pourquoi Banana Sub existe', body: 'Un paiement récurrent se lance en un instant et s’oublie aussi vite. Les renouvellements passent inaperçus. Banana Sub réunit tout au même endroit pour que vous décidiez de ce qui mérite d’être gardé.' },
      { heading: 'À qui il s’adresse', body: 'Aux personnes qui paient plusieurs services, comme le streaming, la musique, le stockage, des logiciels ou une salle de sport, et qui veulent un total clair sans donner accès à leur compte bancaire. Les comparaisons de prix et les guides de résiliation sont rédigés pour la France.' },
      { heading: 'Ce qui le différencie', body: 'Il ne se connecte jamais à votre banque : vous saisissez vos abonnements, ou vous importez un relevé qui est lu dans votre navigateur. Il va aussi plus loin qu’une liste, avec des offres moins chères, les étapes pour résilier et une vérification que le prélèvement s’est bien arrêté.' },
      { heading: 'Ce qu’il ne fait pas', body: 'Il ne résilie pas à votre place, ne déplace pas d’argent et n’envoie ni e-mail ni SMS : les alertes s’affichent dans l’application.' },
      { heading: 'Où en est le produit', body: 'Banana Sub est en début de développement et de nouvelles fonctionnalités arrivent régulièrement. La politique de confidentialité explique comment vos données sont traitées.' },
    ],
  },
}
