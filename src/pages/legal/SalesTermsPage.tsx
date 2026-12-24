import { useLanguage } from '../../context/LanguageContext'
import { privatePublisher, legal } from '../../data/legal'
import { PAYMENTS_ENABLED } from '../../lib/pro'
import { ContactEmail, LegalDocument, LegalLink, type LegalSectionDef } from './LegalDocument'

const liveSales = PAYMENTS_ENABLED && legal.paymentMode === 'live'

export function SalesTermsPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const sections: LegalSectionDef[] = fr ? [
    {
      id: 'status',
      title: 'Statut actuel des ventes',
      body: (
        <p>
          {liveSales
            ? 'Les offres payantes sont proposées sous réserve des informations et du prix final affichés avant validation de chaque commande.'
            : 'Banana Sub utilise actuellement Stripe en mode test. Le parcours de paiement peut servir aux essais techniques, mais aucun paiement réel ne doit être encaissé et aucune offre payante n’est actuellement commercialisée. Les montants éventuellement affichés sur la page Pricing sont des valeurs de test et ne constituent pas une offre de vente.'}
        </p>
      ),
    },
    {
      id: 'seller',
      title: 'Vendeur et contact',
      body: (
        <>
          {privatePublisher
            ? <p>Aucune offre n’est vendue pour le moment. L’identité complète du vendeur sera indiquée ici avant toute vente.</p>
            : <p>Le vendeur est {legal.editor.name || 'l’éditeur dont l’identité légale doit être renseignée avant toute vente'}, {legal.editor.status || 'statut juridique à compléter'}, {legal.editor.address || 'adresse à compléter'}.</p>}
          <p>Contact : <ContactEmail subject="Question sur une commande" fallback="adresse e-mail de contact à publier avant toute vente" />.</p>
          <p>Les <LegalLink to="/terms">Conditions générales d’utilisation</LegalLink> et la <LegalLink to="/privacy">Politique de confidentialité</LegalLink> complètent les présentes conditions.</p>
        </>
      ),
    },
    {
      id: 'plans',
      title: 'Offres et prix',
      body: (
        <>
          <p>
            Les offres disponibles et leurs fonctions sont présentées sur la page <LegalLink to="/pricing">Pricing</LegalLink>.
            Le prix applicable doit être indiqué en euros, toutes taxes comprises lorsque la TVA est applicable, avant
            validation de la commande. Le plan Custom est calculé à partir du tarif de base et des options sélectionnées ;
            le récapitulatif doit afficher le total mensuel et chaque option avant le paiement.
          </p>
          {!liveSales && <p>À la date de mise à jour, les montants présentés dans l’environnement de test ne sont pas des prix de vente et ne peuvent pas être facturés.</p>}
        </>
      ),
    },
    {
      id: 'order',
      title: 'Commande et paiement',
      body: (
        <p>
          {liveSales
            ? <>Avant de confirmer, vous devez pouvoir vérifier les caractéristiques essentielles de l’offre, sa durée, le prix total, la périodicité, les modalités de renouvellement, les moyens de paiement et les modalités de résiliation. La commande doit être confirmée par un bouton indiquant sans ambiguïté l’obligation de paiement. Le paiement est traité par {legal.paymentProvider}. Une confirmation de commande et les conditions contractuelles doivent être transmises sur un support durable.</>
            : 'Les commandes en mode réel sont désactivées. Le parcours Stripe actuellement configuré est un environnement de test : aucune somme réelle ne doit être débitée.'}
        </p>
      ),
    },
    {
      id: 'duration',
      title: 'Durée et renouvellement',
      body: (
        liveSales
          ? <p>Les offres sont mensuelles et sans engagement. L’abonnement se renouvelle automatiquement chaque mois, au prix affiché avant le paiement, jusqu’à sa résiliation. La date du prochain renouvellement est indiquée dans les réglages du compte.</p>
          : <p>
          Lorsque les ventes réelles seront activées, les plans seront proposés selon la périodicité affichée avant
          commande. Si l’offre est mensuelle avec reconduction tacite, le prix et la date du prochain renouvellement
          devront être visibles avant le paiement et rappelés dans la confirmation de commande.
        </p>
      ),
    },
    {
      id: 'cancellation',
      title: 'Résiliation',
      body: (
        <>
          {liveSales
            ? <p>Vous pouvez résilier à tout moment depuis les réglages de votre compte ou l’espace de facturation Stripe : l’accès reste ouvert jusqu’à la fin de la période déjà payée. La résiliation d’un abonnement Banana Sub ne résilie pas les abonnements tiers que vous suivez dans l’application.</p>
            : <p>
            Pour un abonnement Banana Sub effectivement souscrit, les modalités de résiliation applicables devront
            être accessibles depuis le site et l’espace de facturation Stripe lorsqu’il est disponible. La résiliation
            d’un abonnement Banana Sub ne résilie pas les abonnements tiers que vous suivez dans l’application.
          </p>}
          {liveSales
            ? <p>Sans vous connecter, vous pouvez aussi envoyer votre demande avec le formulaire <LegalLink to="/cancel-subscription">Résilier votre contrat</LegalLink>, qui fournit un reçu téléchargeable. Cette demande est traitée par le vendeur : elle n’arrête pas le prélèvement à elle seule.</p>
            : <p>
            Important : le formulaire <LegalLink to="/cancel-subscription">Résilier votre contrat</LegalLink> actuellement
            présent sur le site enregistre une demande dans la base et génère un reçu téléchargeable. Il ne déclenche
            pas à lui seul l’annulation de l’abonnement Stripe, ne confirme pas automatiquement une date de fin et
            n’envoie pas encore de confirmation par e-mail. En attendant que ce processus soit relié à un traitement
            effectif et à une confirmation sur support durable, utilisez l’espace de facturation Stripe lorsqu’il est
            accessible et contactez le vendeur pour toute demande.
          </p>}
        </>
      ),
    },
    {
      id: 'withdrawal',
      title: 'Droit de rétractation',
      body: (
        <>
          <p>
            Le consommateur dispose en principe d’un délai de 14 jours à compter de la conclusion du contrat à distance
            pour exercer son droit de rétractation, sans avoir à motiver sa décision, sous réserve des exceptions
            prévues par la loi. La demande peut être adressée au vendeur ou au moyen du formulaire
            <LegalLink to="/withdraw"> Se rétracter</LegalLink>.
          </p>
          <p>
            Le formulaire actuellement disponible enregistre une demande et génère un reçu ; il ne déclenche pas
            automatiquement un remboursement. Le vendeur doit accuser réception de la demande, vérifier les conditions
            légales et effectuer tout remboursement dû dans le délai légal. Si le consommateur a expressément demandé
            le commencement immédiat du service pendant le délai de rétractation, une somme proportionnelle au service
            fourni peut être due lorsque la loi le prévoit.
          </p>
        </>
      ),
    },
    {
      id: 'conformity',
      title: 'Garanties légales',
      body: (
        <p>
          Les garanties légales applicables aux contenus et services numériques, notamment la garantie légale de
          conformité prévue par le Code de la consommation, s’appliquent sans limitation des droits impératifs du
          consommateur. Les présentes conditions ne réduisent pas ces droits.
        </p>
      ),
    },
    {
      id: 'complaints',
      title: 'Réclamations et médiation',
      body: (
        <>
          <p>Pour toute réclamation, contactez le vendeur à l’adresse <ContactEmail subject="Réclamation" fallback="adresse de contact à publier avant vente" />.</p>
          <p>
            Avant toute vente à des consommateurs en France, le vendeur doit désigner un médiateur de la consommation
            compétent et communiquer ses coordonnées ainsi que son site Internet. {legal.consumerMediator.name ? (
              <>Médiateur désigné : {legal.consumerMediator.name} — <a href={legal.consumerMediator.url} target="_blank" rel="noopener noreferrer">{legal.consumerMediator.url}</a>.</>
            ) : (
              <strong className="font-medium text-ink">Médiateur non encore renseigné : les ventes aux consommateurs ne doivent pas commencer avant sa désignation et la publication de ses coordonnées.</strong>
            )}
          </p>
        </>
      ),
    },
  ] : [
    {
      id: 'status',
      title: 'Current sales status',
      body: (
        <p>
          {liveSales
            ? 'Paid plans are offered subject to the features and final price shown before each order is confirmed.'
            : 'Banana Sub currently uses Stripe in test mode. The checkout flow may be used for technical testing, but no real payment should be collected and no paid plan is currently marketed. Any amounts shown on the Pricing page in the test environment are test values and are not an offer for sale.'}
        </p>
      ),
    },
    {
      id: 'seller',
      title: 'Seller and contact',
      body: (
        <>
          {privatePublisher
            ? <p>Nothing is sold at the moment. The full identity of the seller will be given here before any sale.</p>
            : <p>The seller is {legal.editor.name || 'the publisher whose legal identity must be completed before any sale'}, {legal.editor.status || 'legal status to be completed'}, {legal.editor.address || 'address to be completed'}.</p>}
          <p>Contact: <ContactEmail subject="Order question" fallback="contact email to be published before any sale" />.</p>
          <p>The <LegalLink to="/terms">Terms of Service</LegalLink> and <LegalLink to="/privacy">Privacy Policy</LegalLink> also apply.</p>
        </>
      ),
    },
    {
      id: 'plans',
      title: 'Plans and prices',
      body: (
        <>
          <p>
            Available plans and their features are shown on the <LegalLink to="/pricing">Pricing page</LegalLink>.
            The applicable price must be shown in euros, including applicable taxes, before the order is confirmed.
            The Custom plan is calculated from a base price and selected options; the order summary must show the
            monthly total and each option before payment.
          </p>
          {!liveSales && <p>As of the update date, amounts displayed in the test environment are not sale prices and cannot be charged.</p>}
        </>
      ),
    },
    {
      id: 'order',
      title: 'Order and payment',
      body: (
        <p>
          {liveSales
            ? <>Before confirming, you must be able to review the essential features, duration, total price, billing period, renewal terms, payment methods and cancellation method. The final button must clearly state that the order creates an obligation to pay. Payment is processed by {legal.paymentProvider}. Order confirmation and contractual terms must be provided on a durable medium.</>
            : 'Real orders are disabled. The currently configured Stripe checkout is a test environment; no real amount should be charged.'}
        </p>
      ),
    },
    {
      id: 'duration',
      title: 'Duration and renewal',
      body: (
        liveSales
          ? <p>Plans are monthly, with no minimum term. The subscription renews automatically each month, at the price shown before payment, until it is cancelled. The next renewal date is shown in the account settings.</p>
          : <p>
          When real sales are enabled, plans will follow the billing period shown before the order. If a plan is monthly
          and renews automatically, the price and next renewal date must be visible before payment and repeated in the
          order confirmation.
        </p>
      ),
    },
    {
      id: 'cancellation',
      title: 'Cancellation',
      body: (
        <>
          {liveSales
            ? <p>You can cancel at any time from your account settings or the Stripe billing portal: access stays open until the end of the period already paid. Cancelling a Banana Sub plan does not cancel third-party subscriptions you track in the application.</p>
            : <p>
            For a Banana Sub plan actually purchased, the applicable cancellation method must be accessible from the
            website and through the Stripe billing portal where available. Cancelling a Banana Sub plan does not cancel
            third-party subscriptions you track in the application.
          </p>}
          {liveSales
            ? <p>Without signing in, you can also send your request with the <LegalLink to="/cancel-subscription">online cancellation form</LegalLink>, which gives you a downloadable receipt. The seller handles this request: it does not stop the billing by itself.</p>
            : <p>
            Important: the current <LegalLink to="/cancel-subscription">online cancellation form</LegalLink> records a
            request in the database and generates a downloadable receipt. It does not by itself cancel the Stripe
            subscription, automatically confirm an end date or send an email confirmation. Until this process is
            connected to effective cancellation handling and confirmation on a durable medium, use the Stripe billing
            portal where available and contact the seller about any request.
          </p>}
        </>
      ),
    },
    {
      id: 'withdrawal',
      title: 'Right of withdrawal',
      body: (
        <>
          <p>
            Consumers generally have 14 days from the conclusion of a distance contract to exercise the right of
            withdrawal without giving a reason, subject to statutory exceptions. A request may be sent to the seller
            or submitted using the <LegalLink to="/withdraw">withdrawal form</LegalLink>.
          </p>
          <p>
            The current form records a request and generates a receipt; it does not automatically issue a refund.
            The seller must acknowledge the request, verify the legal conditions and make any refund due within the
            statutory period. If the consumer expressly requested immediate commencement during the withdrawal period,
            a proportionate amount for the service already supplied may be due where the law provides.
          </p>
        </>
      ),
    },
    {
      id: 'conformity',
      title: 'Statutory guarantees',
      body: (
        <p>
          Statutory guarantees applicable to digital content and services, including the legal guarantee of conformity
          under the French Consumer Code, apply without limiting mandatory consumer rights. These Terms do not reduce
          those rights.
        </p>
      ),
    },
    {
      id: 'complaints',
      title: 'Complaints and mediation',
      body: (
        <>
          <p>For complaints, contact the seller at <ContactEmail subject="Complaint" fallback="contact email to be published before sales" />.</p>
          <p>
            Before any consumer sales in France, the seller must appoint a competent consumer mediator and publish the
            mediator’s contact details and website. {legal.consumerMediator.name ? (
              <>Appointed mediator: {legal.consumerMediator.name} — <a href={legal.consumerMediator.url} target="_blank" rel="noopener noreferrer">{legal.consumerMediator.url}</a>.</>
            ) : (
              <strong className="font-medium text-ink">No mediator has been entered: consumer sales must not start until a mediator is appointed and the contact details are published.</strong>
            )}
          </p>
        </>
      ),
    },
  ]

  return (
    <LegalDocument
      title={fr ? 'Conditions générales de vente' : 'Terms of Sale'}
      intro={fr
        ? 'Informations relatives aux offres payantes, au prix, au paiement, à la résiliation et à la rétractation.'
        : 'Information about paid plans, pricing, payment, cancellation and withdrawal.'}
      sections={sections}
    />
  )
}
