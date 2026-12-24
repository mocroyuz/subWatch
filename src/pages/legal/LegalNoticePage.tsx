import { useLanguage } from '../../context/LanguageContext'
import { privatePublisher, legal } from '../../data/legal'
import { ContactEmail, LegalDocument, LegalLink, type LegalSectionDef } from './LegalDocument'

const { editor, hosting } = legal
const missing = (value: string, label: string) => value || label

export function LegalNoticePage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const sections: LegalSectionDef[] = [
    {
      id: 'publisher',
      title: fr ? 'Éditeur du site' : 'Website publisher',
      body: privatePublisher ? (
        <>
          <p>{fr
            ? <>{legal.productName} est édité par {legal.editor.name}, un particulier, à titre non professionnel. Son adresse et son téléphone ne sont pas publiés, comme le permet l’article 1-1, II de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique.</>
            : <>{legal.productName} is published by {legal.editor.name}, a private individual, on a non-professional basis. Their address and phone number are not published, as allowed by article 1-1, II of French law no. 2004-575 of 21 June 2004.</>}</p>
          <p>{fr ? 'Contact : ' : 'Contact: '}<ContactEmail /></p>
          <p className="text-ink-3">{fr
            ? 'Aucune offre n’est vendue pour le moment : les paiements sont en mode test.'
            : 'Nothing is sold at the moment: payments are in test mode.'}</p>
        </>
      ) : (
        <>
          <p>
            {legal.productName} est édité par {missing(editor.name, fr ? 'IDENTITÉ LÉGALE À COMPLÉTER AVANT PUBLICATION' : 'LEGAL IDENTITY TO BE COMPLETED BEFORE PUBLICATION')}.
          </p>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[190px_minmax(0,1fr)]">
            <dt className="text-ink-3">{fr ? 'Statut / forme juridique' : 'Legal status / form'}</dt>
            <dd className="text-ink">{missing(editor.status, fr ? 'À compléter' : 'To be completed')}</dd>
            <dt className="text-ink-3">{fr ? 'Adresse' : 'Address'}</dt>
            <dd className="text-ink">{missing(editor.address, fr ? 'À compléter' : 'To be completed')}</dd>
            <dt className="text-ink-3">{fr ? 'Téléphone' : 'Telephone'}</dt>
            <dd className="text-ink">{missing(editor.phone, fr ? 'À compléter' : 'To be completed')}</dd>
            <dt className="text-ink-3">{fr ? 'SIRET / RCS' : 'Business registration'}</dt>
            <dd className="text-ink">{missing(editor.registration, fr ? 'À compléter si applicable' : 'To be completed if applicable')}</dd>
            <dt className="text-ink-3">{fr ? 'TVA intracommunautaire' : 'VAT number'}</dt>
            <dd className="text-ink">{missing(editor.vatNumber, fr ? 'À compléter si applicable' : 'To be completed if applicable')}</dd>
            <dt className="text-ink-3">{fr ? 'Capital social' : 'Share capital'}</dt>
            <dd className="text-ink">{missing(editor.shareCapital, fr ? 'À compléter si société' : 'To be completed if a company')}</dd>
            <dt className="text-ink-3">{fr ? 'Directeur de publication' : 'Publication director'}</dt>
            <dd className="text-ink">{missing(editor.publicationDirector || editor.name, fr ? 'À compléter' : 'To be completed')}</dd>
            <dt className="text-ink-3">E-mail</dt>
            <dd className="text-ink"><ContactEmail fallback={fr ? 'Adresse à publier avant le lancement' : 'Address to be published before launch'} /></dd>
          </dl>
          <p className="text-ink-3">
            {fr
              ? 'Les mentions signalées « à compléter » doivent être renseignées selon le statut réel de l’éditeur avant publication.'
              : 'Fields marked “to be completed” must be filled in according to the publisher’s actual legal status before publication.'}
          </p>
        </>
      ),
    },
    {
      id: 'hosting',
      title: fr ? 'Hébergement et infrastructure' : 'Hosting and infrastructure',
      body: (
        <p>
          {fr ? 'Hébergement du site : ' : 'Website host: '}{hosting.name}, {hosting.address} · {hosting.url}.
          <br />
          {fr
            ? 'Base de données, authentification et stockage de fichiers : Supabase. Région de la base de données : Paris (eu-west-3).'
            : 'Database, authentication and file storage: Supabase. Database region: Paris (eu-west-3).'}
        </p>
      ),
    },
    {
      id: 'documents',
      title: fr ? 'Documents contractuels' : 'Legal documents',
      body: (
        <p>
          <LegalLink to="/terms">{fr ? 'Conditions générales d’utilisation' : 'Terms of Service'}</LegalLink>
          {' · '}
          <LegalLink to="/sales-terms">{fr ? 'Conditions générales de vente' : 'Terms of Sale'}</LegalLink>
          {' · '}
          <LegalLink to="/privacy">{fr ? 'Politique de confidentialité' : 'Privacy Policy'}</LegalLink>
        </p>
      ),
    },
  ]

  return (
    <LegalDocument
      title={fr ? 'Mentions légales' : 'Legal notice'}
      intro={fr ? 'Informations relatives à l’éditeur et à l’hébergement de ' + legal.productName + '.' : 'Information about the publisher and hosting of ' + legal.productName + '.'}
      sections={sections}
    />
  )
}
