import { useEffect } from 'react'

/** The width shared by the sections, the navbar and the footer of the public pages. */
export const shell = 'mx-auto w-full px-5 sm:px-10 lg:w-[min(100vw-80px,max(83.5vw,1120px))] lg:max-w-[1603px] lg:px-0'

/** The picture of the hero. index.html asks for the same one before anything else: keep both in step. */
export const phonePicture = (language: 'en' | 'fr') => ({ src: `/landing/phone-${language}.webp`, srcSet: `/landing/phone-${language}-900.webp 900w, /landing/phone-${language}.webp 1800w`, sizes: '(min-width: 1024px) 50vw, 108vw' })

export interface FooterGroup { title: string; links: [to: string, label: string][] }

/** The links at the foot of the public pages. The guides and the blog are only written in French. */
export const footerLinks = (text: (english: string, french: string) => string): FooterGroup[] => [
  ...(text('en', 'fr') === 'fr' ? [{ title: 'Guides', links: [
    ['/subscription-tracker', 'Suivi d’abonnements'], ['/manage-subscriptions', 'Gérer ses abonnements'], ['/best-subscription-trackers', 'Comparatif des outils'], ['/alternatives', 'Alternatives'],
  ] as [string, string][] }] : []),
  { title: text('Discover', 'Découvrir'), links: [['/features', text('Features', 'Fonctionnalités')], ...(text('en', 'fr') === 'fr' ? [['/blog', 'Blog'] as [string, string]] : []), ['/about', text('About', 'À propos')], ['/help', text('Help', 'Aide')]] },
  { title: text('Your contract', 'Votre contrat'), links: [['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')], ['/sales-terms', text('Terms of sale', 'Conditions de vente')]] },
  { title: text('Legal', 'Légal'), links: [['/terms', text('Terms of service', 'Conditions d’utilisation')], ['/privacy', text('Privacy', 'Confidentialité')], ['/legal-notice', text('Legal notice', 'Mentions légales')]] },
]

/** The app may be in its dark theme: the window around the public pages stays white. */
export function useLightPage() {
  useEffect(() => {
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'light'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
}

/** The cards: white, warmed by a drop of yellow. */
export const paper = 'bg-[#fffcf0] shadow-[inset_0_0_0_1px_rgba(214,158,10,.24)]'
