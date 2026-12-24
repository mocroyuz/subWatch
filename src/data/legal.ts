/**
 * Single source of truth for every fact that appears in the Terms of Service,
 * the Privacy Policy and the Help & Support page.
 *
 * These pages are legal documents: what they say about who runs Banana Sub, how to
 * reach us and who hosts the data must be true. Fill in every field marked
 * REQUIRED before the site goes live. Empty optional fields are simply left out
 * of the pages.
 */
export const legal = {
  productName: 'Banana Sub',

  /** Date of the last substantive change to the Terms and the Privacy Policy. Update it whenever either text changes. */
  lastUpdated: '24 December 2026',

  /** Stored with each acceptance. Change it when the Terms change, to ask users to accept again. */
  termsVersion: '2026-12-23',

  /** The publisher of the site and controller of personal data (GDPR art. 4(7)). */
  editor: {
    /**
     * The publisher is a private individual without a business: their address and phone number stay off the site (LCEN, art. 1-1, II).
     * Two conditions: the host must hold their full identity, and nothing may be sold. The pages ignore this once `paymentMode` is `live`.
     */
    privateIndividual: true,
    /** REQUIRED. Legal name of the person or company. A trading handle is not enough once paid plans are sold. */
    name: 'Bouchaib Nasmour',
    /** REQUIRED for paid plans. e.g. "Sole proprietor (entrepreneur individuel)", "SAS with a share capital of €1,000". */
    status: '',
    /** REQUIRED. Country where the editor is established; it also sets the governing law and the supervisory authority below. */
    country: 'France',
    /** REQUIRED for a business. Postal address (may be omitted by a private individual, see LCEN art. 6-III). */
    address: '',
    /** REQUIRED. Public telephone contact required for the applicable legal notice. */
    phone: '',
    /** Company registration number (SIRET / RCS) and VAT number, if any. */
    registration: '',
    /** VAT identification number, where applicable. */
    vatNumber: '',
    /** Share capital, if the publisher is a company (e.g. "€1,000"). */
    shareCapital: '',
    /** Director of publication, if different from the editor. */
    publicationDirector: '',
  },

  /** REQUIRED. Public contact for support and for exercising data protection rights. Use a dedicated mailbox. */
  supportEmail: 'bananasub1@protonmail.com',

  /** REQUIRED. Company that hosts the website (name, address, website). */
  hosting: {
    name: 'Render Services, Inc.',
    // Provider legal address as stated in Render's Data Processing Addendum.
    address: '525 Brannan St, San Francisco, CA 94131, United States',
    url: 'https://render.com',
  },

  /** Authority where users can lodge a complaint (GDPR art. 77). Adjust if the editor is established elsewhere. */
  supervisoryAuthority: {
    name: 'the CNIL (Commission Nationale de l’Informatique et des Libertés)',
    url: 'https://www.cnil.fr',
  },

  /** Payment provider for paid plans. */
  paymentProvider: 'Stripe',

  /** Current checkout environment. Update only when Stripe Live is actually configured and tested. */
  paymentMode: 'test' as 'test' | 'live',

  /** Law that governs the Terms. Consumers always keep the mandatory protections of the country where they live. */
  governingLaw: 'French law',

  /**
   * Consumer mediator the editor has designated. Traders selling to consumers in France must offer one
   * (Code de la consommation, art. L612-1). Leave empty until one is chosen.
   */
  consumerMediator: {
    name: '',
    url: '',
  },
}

/** True while the address and the phone number of the publisher may stay off the site: never once something is sold. */
export const privatePublisher = legal.editor.privateIndividual && legal.paymentMode === 'test'

if (import.meta.env.DEV) {
  const missing: string[] = []
  if (!legal.editor.name) missing.push('editor.name')
  if (!legal.editor.status) missing.push('editor.status')
  if (!legal.editor.address) missing.push('editor.address')
  if (!legal.editor.phone) missing.push('editor.phone')
  if (!legal.editor.registration) missing.push('editor.registration')
  if (!legal.editor.shareCapital) missing.push('editor.shareCapital (if a company)')
  if (!legal.supportEmail) missing.push('supportEmail')
  if (!legal.hosting.name) missing.push('hosting.name')
  if (!legal.consumerMediator.name) missing.push('consumerMediator.name')
  if (missing.length > 0) {
    console.warn(
      `[legal] src/data/legal.ts is incomplete. Fill in before going live: ${missing.join(', ')}.`,
    )
  }
}
