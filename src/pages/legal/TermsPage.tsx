import { useLanguage } from '../../context/LanguageContext'
import { legal } from '../../data/legal'
import { PAYMENTS_ENABLED } from '../../lib/pro'
import {
  ContactEmail,
  LegalDocument,
  LegalLink,
  LegalList,
  legalLinkClass,
  type LegalSectionDef,
} from './LegalDocument'

const { editor, productName } = legal
const editorName = editor.name || ''
const paymentInTestMode = legal.paymentMode === 'test'

export function TermsPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'

  const publisherSection: LegalSectionDef = {
    id: 'publisher',
    title: fr ? 'Éditeur et contact' : 'Publisher and contact',
    body: (
      <>
        <p>
          {fr
            ? <>Le service {productName} est édité par {editorName || 'l’éditeur dont l’identité légale doit être renseignée avant publication'}.</>
            : <>The {productName} service is published by {editorName || 'the publisher whose legal identity must be completed before publication'}.</>}
        </p>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[170px_minmax(0,1fr)]">
          <dt className="text-ink-3">{fr ? 'Statut juridique' : 'Legal status'}</dt>
          <dd className="text-ink">{editor.status || (fr ? 'À renseigner avant publication' : 'To be completed before publication')}</dd>
          <dt className="text-ink-3">{fr ? 'Adresse' : 'Address'}</dt>
          <dd className="text-ink">{editor.address || (fr ? 'À renseigner avant publication' : 'To be completed before publication')}</dd>
          <dt className="text-ink-3">{fr ? 'Téléphone' : 'Telephone'}</dt>
          <dd className="text-ink">{editor.phone || (fr ? 'À renseigner avant publication' : 'To be completed before publication')}</dd>
          <dt className="text-ink-3">{fr ? 'Immatriculation / TVA' : 'Registration / VAT'}</dt>
          <dd className="text-ink">{[editor.registration, editor.vatNumber].filter(Boolean).join(' · ') || (fr ? 'À renseigner si applicable' : 'To be completed if applicable')}</dd>
          <dt className="text-ink-3">{fr ? 'Directeur de publication' : 'Publication director'}</dt>
          <dd className="text-ink">{editor.publicationDirector || editorName || (fr ? 'À renseigner avant publication' : 'To be completed before publication')}</dd>
          <dt className="text-ink-3">{fr ? 'E-mail' : 'Email'}</dt>
          <dd className="text-ink"><ContactEmail subject={fr ? 'Question juridique' : 'Legal question'} fallback={fr ? 'Adresse de contact à publier avant lancement' : 'Contact address to be published before launch'} /></dd>
        </dl>
        <p className="text-ink-3">
          {fr
            ? <>Hébergement du site : {legal.hosting.name}, {legal.hosting.address}. Base de données, authentification et stockage de fichiers : Supabase, avec base de données dans la région Paris (eu-west-3).</>
            : <>Website hosting: {legal.hosting.name}, {legal.hosting.address}. Database, authentication and file storage: Supabase, with the database in the Paris (eu-west-3) region.</>}
        </p>
      </>
    ),
  }

  const sections: LegalSectionDef[] = fr ? [
    publisherSection,
    {
      id: 'agreement',
      title: 'Objet et acceptation',
      body: (
        <>
          <p>
            Les présentes Conditions générales d’utilisation (« CGU ») encadrent l’accès au site et à l’application {productName}.
            Elles s’appliquent aux visiteurs et aux titulaires d’un compte. La souscription à une offre payante est également
            encadrée par les <LegalLink to="/sales-terms">Conditions générales de vente</LegalLink>.
          </p>
          <p>
            En créant un compte et en cochant la case d’acceptation présentée lors de l’inscription par e-mail, vous
            acceptez les CGU et prenez connaissance de la <LegalLink to="/privacy">Politique de confidentialité</LegalLink>.
            Ne créez pas de compte si vous n’acceptez pas ces conditions.
          </p>
        </>
      ),
    },
    {
      id: 'service',
      title: 'Ce que fait Banana Sub',
      body: (
        <>
          <p>{productName} est un outil de suivi personnel des abonnements et dépenses récurrentes. Selon l’offre et les
            fonctions activées sur votre compte, il peut notamment permettre de :</p>
          <LegalList>
            <li>enregistrer vous-même vos abonnements, tarifs, devises, fréquences, dernières dates de paiement et prochaines échéances ;</li>
            <li>consulter un calendrier, des totaux et des analyses calculés à partir des informations que vous avez saisies ou importées ;</li>
            <li>recevoir des rappels de renouvellement et des alertes affichées dans l’application ;</li>
            <li>comparer des alternatives et enregistrer vos propres propositions de prix et liens sources ;</li>
            <li>importer un relevé bancaire CSV, OFX ou QFX : le fichier est lu dans votre navigateur. Si vous confirmez l’import, les lignes retenues (date, libellé, commerçant, montant, devise et sens débit/crédit) sont enregistrées dans votre compte. Le fichier original n’est pas envoyé ni conservé par l’application ;</li>
            <li>consulter des guides de résiliation, préparer un modèle de message et enregistrer une résiliation que vous avez effectuée ;</li>
            <li>utiliser, si votre offre le prévoit, les fonctions de foyer, de partage volontaire d’abonnements, de répartition de coûts et de suivi d’usage.</li>
          </LegalList>
          <p>
            {productName} ne se connecte pas à votre banque, ne récupère pas automatiquement vos opérations bancaires,
            ne détient pas vos identifiants bancaires, ne paie pas les fournisseurs d’abonnements à votre place et ne
            résilie aucun contrat auprès d’eux. Les messages, guides et liens vous aident à effectuer vous-même les démarches.
          </p>
        </>
      ),
    },
    {
      id: 'information',
      title: 'Fiabilité des informations et limites',
      body: (
        <>
          <p>
            Les montants, dates, fréquences, économies, comparaisons et alertes sont calculés à partir des informations
            que vous saisissez, des lignes que vous importez et/ou de données publiques intégrées à l’application. Les
            offres et tarifs tiers peuvent changer, être incomplets ou ne pas être disponibles dans votre pays. Les
            alternatives saisies par un utilisateur ne sont pas vérifiées par {productName} simplement parce qu’elles
            sont enregistrées.
          </p>
          <p>
            Vérifiez toujours le prix final, les conditions, l’éligibilité et les délais auprès du fournisseur concerné
            avant de prendre une décision. Les dates de renouvellement dépendent des informations fournies et ne
            remplacent pas les confirmations du fournisseur. Les alertes ne garantissent pas qu’un prélèvement sera
            détecté ou qu’un renouvellement sera évité.
          </p>
          <p>{productName} fournit un outil d’organisation et d’information. Il ne fournit pas de conseil financier,
            juridique, fiscal ou professionnel et ne garantit aucune économie.</p>
        </>
      ),
    },
    {
      id: 'account',
      title: 'Compte et sécurité',
      body: (
        <>
          <p>Vous devez fournir des informations exactes, garder votre adresse e-mail à jour et protéger vos moyens
            d’accès. Vous êtes responsable des actions réalisées depuis votre compte. Prévenez-nous rapidement si vous
            pensez qu’un tiers y a accédé.</p>
          <p>
            Le service n’est pas destiné aux enfants de moins de 15 ans. Si vous avez entre 15 et 17 ans, demandez à votre
            parent ou représentant légal de vérifier les conditions et d’autoriser toute souscription payante lorsque
            la loi l’exige. Ne saisissez pas de numéros de carte, mots de passe, identifiants bancaires ni d’autres
            informations sensibles dans les notes.
          </p>
        </>
      ),
    },
    {
      id: 'plans',
      title: 'Offres, prix et paiement',
      body: (
        <>
          <p>Les fonctions et limites de chaque offre sont indiquées sur la page <LegalLink to="/pricing">Pricing</LegalLink>
            et, pour les ventes, dans les <LegalLink to="/sales-terms">Conditions générales de vente</LegalLink>. Les
            options du plan Custom et leur prix total doivent être affichés avant toute commande. Le prix applicable est
            celui récapitulé avant la validation du paiement, avec les taxes applicables.</p>
          {PAYMENTS_ENABLED && paymentInTestMode ? (
            <p><strong className="font-medium text-ink">Mode de paiement à la date de mise à jour :</strong> le parcours
              Stripe est configuré en environnement de test. Aucun paiement réel ne doit être prélevé dans cet
              environnement. Les offres payantes ne doivent pas être considérées comme commercialisées tant que le
              paiement en mode réel, les prix, les factures et les conditions de vente n’ont pas été activés et vérifiés.</p>
          ) : PAYMENTS_ENABLED ? (
            <p>Les paiements des offres payantes sont traités par Stripe. Sauf indication différente au moment de la
              commande, l’abonnement est facturé mensuellement et se renouvelle automatiquement jusqu’à sa résiliation.
              Le montant, la périodicité, les taxes et la date de renouvellement sont présentés avant la commande.</p>
          ) : (
            <p>Les paiements en ligne ne sont pas actuellement activés ; aucune somme ne peut être prélevée via le site.</p>
          )}
          <p>Les coordonnées de carte sont saisies auprès de Stripe et ne sont pas stockées par {productName}. Les
            abonnements que vous suivez dans l’application sont indépendants de l’abonnement que vous pourriez souscrire
            à Banana Sub.</p>
        </>
      ),
    },
    {
      id: 'cancellation',
      title: 'Résiliation et rétractation',
      body: (
        <>
          <p>
            Lorsque des offres payantes sont commercialisées, vous pouvez demander la résiliation de votre abonnement
            Banana Sub en ligne depuis l’espace de facturation Stripe lorsqu’il est proposé, ou à l’aide du formulaire
            <LegalLink to="/cancel-subscription"> Résilier votre contrat</LegalLink>. Le formulaire enregistre votre
            demande et fournit un reçu téléchargeable ; il ne résilie pas automatiquement les abonnements que vous
            suivez dans Banana Sub ni les contrats conclus auprès de tiers. La date effective et les conséquences de
            la résiliation doivent vous être confirmées sur un support durable.
          </p>
          <p>
            Si vous êtes un consommateur, vous bénéficiez en principe d’un délai légal de rétractation de 14 jours à
            compter de la conclusion du contrat à distance. Vous pouvez utiliser le formulaire
            <LegalLink to="/withdraw"> Se rétracter</LegalLink>. Si vous avez expressément demandé que le service
            commence avant la fin du délai, une somme proportionnelle au service fourni peut être due dans les
            conditions prévues par la loi. Aucun droit légal de rétractation ne peut être supprimé par les présentes CGU.
          </p>
          <p>La suppression de votre compte Banana Sub est distincte de la résiliation de votre plan payant et des
            abonnements que vous avez chez des fournisseurs tiers. Pensez à résilier séparément les contrats concernés.</p>
        </>
      ),
    },
    {
      id: 'sharing',
      title: 'Partage et informations fournies',
      body: (
        <p>Vous choisissez les abonnements que vous partagez avec votre foyer. Avant d’ajouter l’adresse e-mail d’une
          autre personne ou de partager une information la concernant, assurez-vous d’être autorisé à le faire.
          Les membres invités ne voient que les informations volontairement partagées avec le foyer. Les noms et montants
          de répartition que vous saisissez sont enregistrés dans votre compte pour le suivi ; {productName} ne collecte
          pas les paiements et ne transfère pas d’argent entre les membres.</p>
      ),
    },
    {
      id: 'acceptable-use',
      title: 'Utilisation autorisée',
      body: (
        <>
          <p>Vous vous engagez à ne pas :</p>
          <LegalList>
            <li>utiliser le service en violation de la loi ou des droits d’autrui ;</li>
            <li>accéder au compte ou aux données d’une autre personne sans autorisation ;</li>
            <li>perturber le service, contourner ses mesures de sécurité ou effectuer des tests de sécurité sans accord écrit ;</li>
            <li>extraire massivement le contenu par robot, scraper ou tout autre moyen automatisé non autorisé ;</li>
            <li>téléverser un fichier malveillant ou un contenu que vous n’avez pas le droit de communiquer.</li>
          </LegalList>
          <p>Pour signaler un problème de sécurité, contactez-nous via <ContactEmail subject="Signalement de sécurité" fallback={<LegalLink to="/help">l’aide</LegalLink>} />.</p>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Services tiers et propriété intellectuelle',
      body: (
        <>
          <p>Les noms et logos des fournisseurs d’abonnements appartiennent à leurs titulaires. Ils servent uniquement
            à identifier les services suivis et ne signifient aucune affiliation, recommandation ou approbation.
            Les liens vers des sites tiers sont fournis pour faciliter vos démarches ; ces sites appliquent leurs
            propres conditions et politiques de confidentialité.</p>
          <p>Le logiciel {productName}, son interface, ses textes, ses éléments graphiques et son code sont protégés.
            Sous réserve du respect des CGU, nous vous accordons un droit personnel, limité, non exclusif et non
            transférable d’utiliser le service pendant la durée de votre accès.</p>
        </>
      ),
    },
    {
      id: 'availability',
      title: 'Disponibilité, évolution et garanties',
      body: (
        <>
          <p>Nous faisons des efforts raisonnables pour maintenir le service, mais ne garantissons pas une disponibilité
            continue et sans erreur. Des opérations de maintenance, incidents ou évolutions peuvent entraîner une
            interruption temporaire. Nous pouvons faire évoluer les fonctions ; les caractéristiques essentielles
            d’une offre payante restent soumises aux informations présentées lors de la commande et aux garanties légales.</p>
          <p>Rien dans les présentes CGU ne limite les garanties légales dont vous bénéficiez, notamment les règles
            françaises de conformité des services numériques prévues par le Code de la consommation.</p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Responsabilité',
      body: (
        <p>Nous répondons de nos obligations dans les conditions prévues par la loi. Aucune clause des présentes ne
          supprime ou ne limite une responsabilité qui ne peut légalement être exclue, ni les droits impératifs des
          consommateurs. Vous restez responsable de vérifier les informations communiquées par vos fournisseurs et
          d’effectuer vos démarches directement auprès d’eux.</p>
      ),
    },
    {
      id: 'termination',
      title: 'Suspension et fermeture du compte',
      body: (
        <p>Vous pouvez cesser d’utiliser le service et demander la fermeture de votre compte en contactant l’éditeur
          à l’adresse indiquée dans la rubrique Éditeur et contact. Nous pouvons suspendre l’accès en cas d’utilisation
          illicite, de risque sérieux pour la sécurité ou de manquement grave aux CGU, dans la mesure permise par la loi
          et après information lorsque cela est raisonnablement possible. Les données sont ensuite traitées conformément
          à la <LegalLink to="/privacy">Politique de confidentialité</LegalLink>.</p>
      ),
    },
    {
      id: 'changes',
      title: 'Modification des CGU',
      body: (
        <p>Nous pouvons mettre à jour les CGU pour tenir compte de l’évolution du service ou de la loi. En cas de
          modification importante, nous vous en informerons par e-mail ou dans l’application avant son entrée en vigueur.
          Si vous refusez une modification qui affecte votre contrat, vous pouvez cesser d’utiliser le service et
          résilier votre plan payant dans les conditions légales.</p>
      ),
    },
    {
      id: 'law',
      title: 'Droit applicable et litiges',
      body: (
        <>
          <p>Les CGU sont soumises au droit français, sans priver un consommateur des dispositions impératives plus
            protectrices du pays dans lequel il réside. En cas de difficulté, contactez d’abord l’éditeur afin de
            rechercher une solution amiable.</p>
          <p>Le professionnel doit désigner un médiateur de la consommation compétent et communiquer gratuitement ses
            coordonnées aux consommateurs avant toute vente. {legal.consumerMediator.name ? (
              <>Le médiateur désigné est <a href={legal.consumerMediator.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>{legal.consumerMediator.name}</a>.</>
            ) : (
              <strong className="font-medium text-ink">Les coordonnées du médiateur sont à compléter avant toute commercialisation en France.</strong>
            )}</p>
          <p>Vous pouvez également saisir les juridictions compétentes conformément aux règles applicables aux consommateurs.</p>
        </>
      ),
    },
  ] : [
    publisherSection,
    {
      id: 'agreement',
      title: 'Scope and acceptance',
      body: (
        <>
          <p>These Terms of Service (“Terms”) govern access to the {productName} website and application. They apply to
            visitors and account holders. Any purchase of a paid plan is also governed by the <LegalLink to="/sales-terms">Terms of Sale</LegalLink>.</p>
          <p>When you create an account using the email registration flow and tick the acceptance box, you agree to
            these Terms and acknowledge the <LegalLink to="/privacy">Privacy Policy</LegalLink>. Do not create an account
            if you do not accept them.</p>
        </>
      ),
    },
    {
      id: 'service',
      title: 'What Banana Sub does',
      body: (
        <>
          <p>{productName} is a personal subscription and recurring-expense organiser. Depending on your plan and the
            features enabled for your account, it may let you:</p>
          <LegalList>
            <li>enter subscriptions, prices, currencies, billing cycles, last payment dates and upcoming renewal dates;</li>
            <li>view a calendar, totals and analytics calculated from information you enter or import;</li>
            <li>receive renewal reminders and in-app alerts;</li>
            <li>compare alternatives and save your own alternative prices and source links;</li>
            <li>import a CSV, OFX or QFX bank export: the file is read in your browser. If you confirm the import, the selected rows (date, description, merchant, amount, currency and debit/credit direction) are saved to your account. The original file is not uploaded to or retained by the application;</li>
            <li>read cancellation guides, prepare a message template and record a cancellation you have made;</li>
            <li>use, where included in your plan, household sharing, voluntary subscription sharing, cost-splitting and usage-tracking tools.</li>
          </LegalList>
          <p>{productName} does not connect to your bank, retrieve bank transactions automatically, hold your banking
            credentials, pay subscription providers on your behalf or cancel contracts with them. Guides, messages and
            links are tools to help you complete those steps yourself.</p>
        </>
      ),
    },
    {
      id: 'information',
      title: 'Information accuracy and limitations',
      body: (
        <>
          <p>Amounts, dates, billing cycles, savings, comparisons and alerts are calculated from information you enter,
            rows you import and/or public data included in the application. Third-party prices and offers can change,
            be incomplete or be unavailable in your country. A user-entered alternative is not independently verified
            by {productName} merely because it has been saved.</p>
          <p>Always check the final price, terms, eligibility and deadlines with the relevant provider before acting.
            Renewal dates depend on the information supplied and do not replace the provider’s own confirmations.
            Alerts do not guarantee that a charge will be detected or a renewal prevented.</p>
          <p>{productName} is an organisational and informational tool. It does not provide financial, legal, tax or
            professional advice and does not guarantee savings.</p>
        </>
      ),
    },
    {
      id: 'account',
      title: 'Account and security',
      body: (
        <>
          <p>You must provide accurate information, keep your email address up to date and protect your sign-in details.
            You are responsible for activity carried out through your account. Tell us promptly if you believe someone
            else has accessed it.</p>
          <p>The service is not intended for children under 15. Users aged 15 to 17 should ask a parent or legal guardian
            to review the Terms and authorise any paid subscription where required by law. Do not put card numbers,
            passwords, bank credentials or other sensitive information in notes.</p>
        </>
      ),
    },
    {
      id: 'plans',
      title: 'Plans, prices and payment',
      body: (
        <>
          <p>The features and limits of each plan are shown on the <LegalLink to="/pricing">Pricing page</LegalLink> and,
            for purchases, in the <LegalLink to="/sales-terms">Terms of Sale</LegalLink>. Custom plan options and the
            resulting total must be displayed before an order is placed. The applicable price is the amount shown in
            the order summary before payment, including applicable taxes.</p>
          {PAYMENTS_ENABLED && paymentInTestMode ? (
            <p><strong className="font-medium text-ink">Payment status as of the update date:</strong> the Stripe
              checkout flow is configured in test mode. No real payment should be collected in this environment.
              Paid plans should not be treated as commercially available until live payments, prices, invoices and
              Terms of Sale have been activated and checked.</p>
          ) : PAYMENTS_ENABLED ? (
            <p>Paid plans are processed through Stripe. Unless the order summary says otherwise, plans are billed monthly
              and renew automatically until cancelled. The amount, billing period, taxes and renewal date are shown
              before you confirm the order.</p>
          ) : (
            <p>Online payment is not currently enabled; no amount can be collected through the website.</p>
          )}
          <p>Card details are entered with Stripe and are not stored by {productName}. Subscriptions that you track in
            the application are separate from any {productName} plan you may purchase.</p>
        </>
      ),
    },
    {
      id: 'cancellation',
      title: 'Cancellation and right of withdrawal',
      body: (
        <>
          <p>When paid plans are offered, you can request cancellation of your {productName} plan online through the
            Stripe billing portal when available, or through the <LegalLink to="/cancel-subscription">online cancellation form</LegalLink>.
            The form records your request and provides a downloadable receipt; it does not cancel the third-party
            subscriptions you track in {productName}. The effective cancellation date and consequences must be confirmed
            to you on a durable medium.</p>
          <p>If you are a consumer, you generally have a statutory 14-day right to withdraw from a distance contract,
            starting on the date the contract is concluded. You can use the <LegalLink to="/withdraw">withdrawal form</LegalLink>.
            Where you expressly asked for the service to start during the withdrawal period, a proportionate amount for
            the service already supplied may be due in the circumstances set by law. These Terms do not remove any
            statutory withdrawal right.</p>
          <p>Deleting your {productName} account is separate from cancelling a paid plan and from cancelling subscriptions
            you have with third-party providers. You must cancel each relevant contract separately.</p>
        </>
      ),
    },
    {
      id: 'sharing',
      title: 'Sharing and information you provide',
      body: (
        <p>You choose which subscriptions to share with your household. Before entering another person’s email address
          or sharing information about them, make sure you are authorised to do so. Invited members can see only the
          information intentionally shared with that household. Names and cost shares that you enter are stored in your
          account for tracking; {productName} does not collect payments or transfer money between members.</p>
      ),
    },
    {
      id: 'acceptable-use',
      title: 'Acceptable use',
      body: (
        <>
          <p>You agree not to:</p>
          <LegalList>
            <li>use the service unlawfully or infringe anyone’s rights;</li>
            <li>access another person’s account or data without permission;</li>
            <li>disrupt the service, bypass security measures or conduct security testing without written permission;</li>
            <li>extract content at scale using bots, scrapers or other unauthorised automated means;</li>
            <li>upload malware or content you do not have the right to share.</li>
          </LegalList>
          <p>To report a security issue, contact us through <ContactEmail subject="Security report" fallback={<LegalLink to="/help">Help &amp; Support</LegalLink>} />.</p>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Third-party services and intellectual property',
      body: (
        <>
          <p>The names and logos of subscription providers belong to their respective owners. They are used only to
            identify tracked services and do not imply affiliation, recommendation or endorsement. Links to third-party
            websites are provided for convenience; those websites have their own terms and privacy policies.</p>
          <p>The {productName} software, interface, text, graphics and code are protected by intellectual property laws.
            Subject to these Terms, we grant you a personal, limited, non-exclusive and non-transferable right to use
            the service for as long as your access remains available.</p>
        </>
      ),
    },
    {
      id: 'availability',
      title: 'Availability, changes and legal guarantees',
      body: (
        <>
          <p>We take reasonable steps to maintain the service, but cannot guarantee uninterrupted or error-free
            availability. Maintenance, incidents or changes may cause temporary interruptions. We may update features;
            the essential characteristics of a paid plan remain subject to the order information and applicable legal
            guarantees.</p>
          <p>Nothing in these Terms limits statutory consumer guarantees, including the French rules on conformity of
            digital services under the Consumer Code.</p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Liability',
      body: (
        <p>We are responsible for our obligations as provided by applicable law. Nothing in these Terms excludes or
          limits liability that cannot legally be excluded, or mandatory consumer rights. You remain responsible for
          checking information provided by subscription providers and completing any required action directly with them.</p>
      ),
    },
    {
      id: 'termination',
      title: 'Suspension and account closure',
      body: (
        <p>You may stop using the service and request account closure by contacting the publisher at the address listed
          under Publisher and contact. We may suspend access for unlawful use, a serious security risk or a material
          breach of these Terms, to the extent permitted by law and after giving notice where reasonably possible.
          Data will then be handled in accordance with the <LegalLink to="/privacy">Privacy Policy</LegalLink>.</p>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to these Terms',
      body: (
        <p>We may update these Terms to reflect changes to the service or the law. We will notify you by email or in
          the application before a material change takes effect. If you do not accept a material change affecting your
          contract, you may stop using the service and cancel your paid plan in accordance with applicable law.</p>
      ),
    },
    {
      id: 'law',
      title: 'Governing law and disputes',
      body: (
        <>
          <p>These Terms are governed by French law, without depriving consumers of mandatory protections available in
            their country of residence. Please contact the publisher first so that we can try to resolve a dispute amicably.</p>
          <p>A French trader must appoint a competent consumer mediator and provide consumers with the mediator’s
            contact details free of charge before sales begin. {legal.consumerMediator.name ? (
              <>The appointed mediator is <a href={legal.consumerMediator.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>{legal.consumerMediator.name}</a>.</>
            ) : (
              <strong className="font-medium text-ink">The consumer mediator’s details must be completed before any consumer sales begin.</strong>
            )}</p>
          <p>You may also bring a claim before the courts with jurisdiction under applicable consumer-protection rules.</p>
        </>
      ),
    },
  ]

  return (
    <LegalDocument
      title={fr ? 'Conditions générales d’utilisation' : 'Terms of Service'}
      intro={fr
        ? 'Les présentes conditions expliquent le fonctionnement de ' + productName + ', les règles d’utilisation du service et les droits des utilisateurs.'
        : 'These Terms explain how ' + productName + ' works, the rules for using the service and the rights of its users.'}
      sections={sections}
    />
  )
}
