/** Titles and descriptions of the public pages whose text lives elsewhere. */
import { productDefinition, productFeatures } from '../data/product'
import type { PageSeo } from './seo'

type Language = 'en' | 'fr'
const at = (language: Language) => (language === 'fr' ? 1 : 0)
export const definition = (language: Language) => productDefinition[at(language)]

export const homeSeo = (language: Language): PageSeo => ({
  path: language === 'fr' ? '/' : '/en', language,
  title: language === 'fr' ? 'Banana Sub : suivre et gérer ses abonnements en ligne' : 'Banana Sub: track and manage your subscriptions',
  description: language === 'fr'
    ? 'Rassemblez vos abonnements sur une page, voyez ce que vous payez, soyez alerté avant chaque prélèvement et repérez les offres moins chères.'
    : 'Bring your subscriptions together, see what you pay, get an alert before each payment and find cheaper offers.',
  alternates: { fr: '/', en: '/en', 'x-default': '/' },
  product: { description: definition(language) },
})

export const featuresSeo = (language: Language): PageSeo => ({
  path: '/features', language,
  title: language === 'fr' ? 'Fonctionnalités : suivi, alertes, économies | Banana Sub' : 'Features: tracking, alerts, savings | Banana Sub',
  description: language === 'fr'
    ? 'Ce que Banana Sub fait aujourd’hui : liste et calendrier des abonnements, alertes, import de relevé, offres moins chères, aide à la résiliation. Et ce qui arrive.'
    : 'What Banana Sub does today: list and calendar of subscriptions, alerts, statement import, cheaper offers, help to cancel. And what is coming.',
  product: { description: definition(language), features: productFeatures.map(({ title }) => title[at(language)]) },
})

export const aboutSeo = (language: Language): PageSeo => ({
  path: '/about', language,
  title: language === 'fr' ? 'À propos de Banana Sub' : 'About Banana Sub',
  description: language === 'fr'
    ? 'Pourquoi Banana Sub existe, à qui s’adresse ce gestionnaire d’abonnements, comment il traite vos données et où en est le produit.'
    : 'Why Banana Sub exists, who this subscription manager is for, how it handles your data and where the product stands.',
  product: { description: definition(language) },
})
