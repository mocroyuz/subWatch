import { useLanguage } from '../../context/LanguageContext'
import { privatePublisher, legal } from '../../data/legal'
import { LIVE_PAYMENTS, PAYMENTS_ENABLED } from '../../lib/pro'
import {
  ContactEmail,
  LegalDocument,
  LegalLink,
  LegalList,
  LegalTable,
  legalLinkClass,
  type LegalSectionDef,
} from './LegalDocument'

const { editor, productName } = legal

export function PrivacyPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'

  const sections: LegalSectionDef[] = fr ? [
    {
      id: 'controller',
      title: 'Responsable du traitement et contact',
      body: (
        <>
          <p>
            Le responsable du traitement des données personnelles traitées par {productName} est
            {' '}{editor.name ? editor.name + (privatePublisher ? ', un particulier' : '') : 'l’éditeur dont l’identité légale doit être renseignée avant publication'}.
            {editor.address ? ' Adresse : ' + editor.address + '.' : ''}
          </p>
          <p>
            Pour toute question ou demande relative à vos données, vous pouvez contacter l’éditeur à
            {' '}<ContactEmail subject="Demande relative aux données personnelles" fallback="l’adresse de contact à publier avant le lancement" />.
            {!editor.name && 'Les coordonnées du responsable doivent être complétées avant la publication du service.'}
          </p>
          <p className="text-ink-3">
            Aucun délégué à la protection des données n’a été désigné : l’adresse ci-dessus reçoit toutes les demandes. Si une désignation devient obligatoire, ses coordonnées seront ajoutées ici.
          </p>
        </>
      ),
    },
    {
      id: 'data',
      title: 'Données personnelles traitées',
      body: (
        <>
          <p>Les données dépendent des fonctions que vous utilisez et des informations que vous choisissez de saisir.</p>
          <LegalList>
            <li>
              <strong className="font-medium text-ink">Compte et authentification.</strong> Nom, prénom, adresse e-mail,
              identifiant de compte, fournisseur de connexion et données nécessaires à la gestion de la session.
              En cas de connexion par mot de passe, celui-ci est géré par Supabase Auth ; Banana Sub ne reçoit pas votre
              mot de passe en clair.
            </li>
            <li>
              <strong className="font-medium text-ink">Connexion Google.</strong> Si vous choisissez cette méthode,
              Google transmet les informations de profil autorisées par la connexion, notamment votre nom, votre e-mail
              et, selon votre compte, l’URL de votre photo. Banana Sub ne reçoit pas votre mot de passe Google et ne
              demande pas l’accès à vos e-mails, contacts ou fichiers.
            </li>
            <li>
              <strong className="font-medium text-ink">Photo de profil.</strong> Si vous ajoutez une photo, le fichier
              est stocké avec votre compte dans Supabase Storage et une URL temporaire peut être utilisée pour l’afficher.
            </li>
            <li>
              <strong className="font-medium text-ink">Abonnements et dépenses.</strong> Nom du service, montant,
              devise, fréquence, statut, dernière date de paiement, prochaine échéance et notes facultatives.
              Ces informations sont celles que vous enregistrez ou confirmez.
            </li>
            <li>
              <strong className="font-medium text-ink">Import bancaire facultatif.</strong> Le fichier CSV, OFX ou QFX
              est lu dans votre navigateur. Le fichier original n’est pas envoyé au serveur par la fonction d’import.
              Lorsque vous confirmez l’enregistrement, les lignes retenues peuvent contenir la date de l’opération,
              le libellé, le commerçant normalisé, le montant, la devise et le sens débit/crédit. Ces lignes servent
              notamment à repérer des paiements récurrents et des variations de montant. Ne conservez que les lignes
              nécessaires et masquez les informations inutiles avant l’import.
            </li>
            <li>
              <strong className="font-medium text-ink">Factures et alternatives.</strong> Pour les factures que vous
              suivez : titre, fournisseur, montant, devise, périodicité, date d’échéance, catégorie, lien et notes.
              Pour les alternatives que vous enregistrez : fournisseur proposé, prix estimé, devise, fréquence, site
              Internet, score de compatibilité, source et notes.
            </li>
            <li>
              <strong className="font-medium text-ink">Anciennes fonctions de foyer et de partage.</strong> Ces fonctions ont
              été retirées et ne collectent plus rien. Ce que vous y aviez saisi (nom du foyer, adresses invitées,
              abonnements partagés, noms et parts) reste enregistré jusqu’à la suppression de votre compte ou à votre demande.
            </li>
            <li>
              <strong className="font-medium text-ink">Utilisation et planification.</strong> Nom du service, jour et nombre
              d’utilisations, ainsi que l’identifiant d’abonnement et les mois d’activité choisis dans le planificateur
              de rotation. L’extension transmet ses relevés dans le fragment d’URL ; rien n’est enregistré dans votre
              compte tant que vous ne confirmez pas l’import.
            </li>
            <li>
              <strong className="font-medium text-ink">Résiliation et signalements.</strong> Pour vos propres suivis :
              service, date de demande, canal utilisé, référence, montant et notes. Si vous signalez une erreur dans
              un guide, nous recevons le guide concerné, le canal, le motif choisi et les précisions que vous fournissez.
              Les modèles de courrier sont générés dans votre navigateur et ne sont pas envoyés automatiquement aux fournisseurs.
            </li>
            <li>
              <strong className="font-medium text-ink">Notifications et préférences.</strong> Types d’alertes activés,
              alertes créées pour votre compte, état de lecture, thème et préférences d’interface.
            </li>
            {PAYMENTS_ENABLED && (
              <li>
                <strong className="font-medium text-ink">Données de facturation Banana Sub.</strong> Stripe traite le
                parcours de paiement. Banana Sub reçoit les informations nécessaires au suivi du plan, par exemple
                l’offre choisie, le statut de l’abonnement et des identifiants de transaction ou de facture. Les
                coordonnées complètes de carte sont saisies auprès de Stripe et ne sont pas enregistrées dans la base
                Banana Sub.
              </li>
            )}
            <li>
              <strong className="font-medium text-ink">Acceptation des documents contractuels.</strong> Version des conditions générales et date/heure d’acceptation enregistrées lors de l’inscription par e-mail ou après une connexion Google précédée de la case d’acceptation.
            </li>
            <li>
              <strong className="font-medium text-ink">Données techniques.</strong> Les journaux de l’hébergement et
              des services techniques peuvent contenir des informations comme l’adresse IP, l’horodatage, la page
              appelée, le navigateur, les erreurs et des informations nécessaires à la sécurité.
            </li>
            <li>
              <strong className="font-medium text-ink">Messages et demandes.</strong> Si vous nous contactez ou
              transmettez un signalement, nous traitons l’adresse de contact et le contenu nécessaire à la réponse.
            </li>
          </LegalList>
          <p>
            Banana Sub ne se connecte pas à votre banque et ne récupère pas automatiquement vos transactions. Le service
            n’est pas conçu pour traiter des données sensibles au sens de l’article 9 du RGPD. Ne transmettez pas de
            données de santé, d’identifiants bancaires, de mots de passe ni de numéros complets de carte.
          </p>
        </>
      ),
    },
    {
      id: 'purposes',
      title: 'Finalités et bases légales',
      body: (
        <>
          <p>Nous utilisons les données pour les finalités suivantes :</p>
          <LegalTable
            head={['Finalité', 'Données principales', 'Base légale']}
            rows={[
              ['Créer et sécuriser votre compte, gérer votre session et votre profil', 'Identité, e-mail, authentification, photo', 'Exécution du contrat (RGPD, art. 6(1)(b))'],
              ['Fournir le tableau de bord, les abonnements, le calendrier, les analyses, les factures et les alertes', 'Données d’abonnement, de dépenses et préférences', 'Exécution du contrat (art. 6(1)(b))'],
              ['Analyser les lignes bancaires que vous choisissez d’importer', 'Date, libellé, commerçant, montant, devise, sens', 'Exécution du contrat, à votre demande (art. 6(1)(b))'],
              ['Conserver, jusqu’à leur suppression, les données des anciennes fonctions de foyer et de partage', 'E-mails d’invitation, membres, abonnements partagés, noms et parts', 'Exécution du contrat et, pour les invités, intérêt légitime (art. 6(1)(b) et (f))'],
              ['Gérer les offres payantes et obligations comptables, lorsque les paiements réels sont activés', 'Données de plan, identifiants Stripe et factures', 'Exécution du contrat et obligations légales (art. 6(1)(b) et (c))'],
              ['Répondre aux demandes, réclamations et signalements de guides', 'E-mail, contenu du message ou du signalement', 'Exécution de votre demande et intérêt légitime à améliorer et sécuriser le service (art. 6(1)(b) ou (f), selon le cas)'],
              ['Prévenir les abus, protéger les comptes et diagnostiquer les erreurs', 'Journaux techniques et données de sécurité', 'Intérêt légitime à sécuriser le service (art. 6(1)(f))'],
            ]}
          />
          <p>Nous ne vendons pas vos données et ne les utilisons pas à des fins publicitaires. Nous n’envoyons pas de messages
            marketing par e-mail dans la version actuelle. Les messages liés au fonctionnement du compte et aux
            fonctionnalités demandées ne sont pas des newsletters promotionnelles.</p>
        </>
      ),
    },
    {
      id: 'recipients',
      title: 'Destinataires et sous-traitants',
      body: (
        <>
          <p>Les données sont accessibles à l’éditeur et, dans la mesure nécessaire, aux prestataires qui opèrent le service :</p>
          <LegalList>
            <li><strong className="font-medium text-ink">Supabase</strong> : authentification, base de données, stockage des photos et fonctions serveur. La base du projet est configurée dans la région Paris (eu-west-3).</li>
            <li><strong className="font-medium text-ink">Render</strong> : hébergement et diffusion du site Web.</li>
            <li><strong className="font-medium text-ink">Google</strong> : authentification Google, uniquement si vous choisissez cette méthode.</li>
            {PAYMENTS_ENABLED && <li><strong className="font-medium text-ink">Stripe</strong> : traitement des paiements et gestion des abonnements Banana Sub.{!LIVE_PAYMENTS && ' Pour le moment, les paiements sont en mode test : aucun paiement réel n’est prélevé.'}</li>}
            <li><strong className="font-medium text-ink">Logos des services</strong> : dans l’application, certains logos sont chargés depuis des sites externes (par exemple jsDelivr, Simple Icons, Google, Amazon ou Canva). Comme pour toute image affichée sur le Web, ces sites reçoivent l’adresse IP et les informations techniques de votre navigateur, et peuvent savoir quel logo est affiché. Ils ne reçoivent ni votre nom, ni vos montants, ni vos dates.</li>
          </LegalList>
          <p>
            Les fournisseurs d’abonnements que vous suivez ne reçoivent pas
            automatiquement les données de votre compte Banana Sub.
          </p>
          <p>
            Nous pouvons communiquer des données si la loi l’impose ou pour répondre à une demande juridiquement valable
            d’une autorité compétente.
          </p>
        </>
      ),
    },
    {
      id: 'transfers',
      title: 'Hébergement et transferts hors EEE',
      body: (
        <>
          <p>
            La base de données du projet Supabase est située dans la région Paris (eu-west-3). Le site est hébergé par
            Render Services, Inc. aux États-Unis. Google et Stripe peuvent également traiter certaines données depuis
            des pays situés hors de l’Espace économique européen.
          </p>
          <p>
            Lorsqu’un transfert de données personnelles hors de l’EEE a lieu, il doit reposer sur un mécanisme autorisé
            par le RGPD, par exemple une décision d’adéquation ou des clauses contractuelles types. Vous pouvez nous
            demander des informations supplémentaires sur les garanties applicables en écrivant à l’adresse de contact.
          </p>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'Durées de conservation',
      body: (
        <>
          <LegalTable
            head={['Catégorie', 'Durée ou critère']}
            rows={[
              ['Compte, profil, abonnements, factures personnelles, préférences et alertes', 'Pendant la durée d’utilisation du compte, puis suppression ou anonymisation après sa fermeture, sous réserve des données qui doivent être conservées par la loi ou pour la défense de droits.'],
              ['Lignes importées et données d’usage', 'Tant que le compte reste actif ou jusqu’à ce que vous demandiez leur suppression, sous réserve des contraintes techniques et légales applicables. Le fichier bancaire original n’est pas conservé par l’application.'],
              ['Demandes de résiliation, rétractation et réclamations', 'Le temps nécessaire à leur traitement, puis archivage limité lorsqu’il est nécessaire pour prouver leur traitement ou défendre des droits.'],
              ['Factures et pièces comptables, lorsque la réglementation l’impose', 'Pendant la durée légale applicable, pouvant atteindre dix ans en France pour les documents comptables.'],
              ['Journaux techniques et de sécurité', 'Pendant la durée nécessaire à la sécurité, au diagnostic et à la prévention des abus, selon les paramètres contractuels des prestataires.'],
              ['Données des anciennes fonctions de foyer et de partage', 'Jusqu’à la suppression du compte ou jusqu’à votre demande de suppression.'],
            ]}
          />
          <p>La durée des journaux techniques dépend des réglages de nos prestataires. Les obligations légales de conservation prévalent lorsqu’elles s’appliquent.</p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Vos droits',
      body: (
        <>
          <p>Dans les conditions prévues par le RGPD, vous pouvez demander :</p>
          <LegalList>
            <li>l’accès à vos données et une copie de celles-ci ;</li>
            <li>la rectification de données inexactes ;</li>
            <li>l’effacement de vos données, sous réserve des obligations légales de conservation ;</li>
            <li>la limitation du traitement ;</li>
            <li>la portabilité des données que vous avez fournies lorsque les conditions légales sont réunies ;</li>
            <li>vous opposer à un traitement fondé sur l’intérêt légitime ;</li>
            <li>retirer votre consentement lorsque le traitement repose sur celui-ci.</li>
          </LegalList>
          <p>
            Une partie de ces droits s’exerce directement dans l’application. Dans les réglages, la rubrique « Compte et données » permet de télécharger les données enregistrées sur votre compte dans un fichier JSON, ou de supprimer définitivement votre compte. La suppression efface les données du compte et arrête aussitôt l’offre payante. Les demandes de résiliation ou de rétractation déjà envoyées sont conservées séparément, comme indiqué plus haut.
          </p>
          <p>
            Pour toute autre demande, écrivez-nous à
            {' '}<ContactEmail subject="Exercice de mes droits RGPD" fallback="l’adresse de contact à publier avant le lancement" />.
            Nous répondrons dans le délai prévu par le RGPD, en principe un mois.
          </p>
          <p>
            Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la
            CNIL : <a href={legal.supervisoryAuthority.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>{legal.supervisoryAuthority.name}</a>.
          </p>
        </>
      ),
    },
    {
      id: 'storage',
      title: 'Cookies et stockage dans le navigateur',
      body: (
        <>
          <p>
            L’authentification utilise le stockage local ou de session du navigateur pour conserver votre session selon
            votre choix « Remember me » (rester connecté). L’application conserve également certaines préférences d’interface, notamment
            le thème et l’état de visite du guide de démarrage. Ces éléments sont nécessaires au fonctionnement ou à
            la personnalisation que vous demandez.
          </p>
          <p>
            À la date de mise à jour, le code de l’application n’intègre pas de traceur publicitaire ni d’outil de
            mesure d’audience tiers. Si des traceurs non nécessaires sont ajoutés ultérieurement, le consentement
            préalable sera demandé lorsque la loi l’exige. Les pages de paiement et de connexion externes peuvent
            appliquer les propres règles de stockage de leurs fournisseurs.
          </p>
          <p>Vous pouvez supprimer les données de stockage de votre navigateur dans ses paramètres, mais cela peut vous
            déconnecter ou réinitialiser certaines préférences.</p>
        </>
      ),
    },
    {
      id: 'security',
      title: 'Sécurité',
      body: (
        <p>
          Nous mettons en œuvre des mesures techniques et organisationnelles adaptées au risque, notamment le chiffrement
          des échanges HTTPS, la gestion des accès et les contrôles de sécurité fournis par notre infrastructure.
          Aucun système ne peut toutefois garantir une sécurité absolue. En cas de violation de données présentant un
          risque pour vos droits et libertés, nous informerons l’autorité et les personnes concernées lorsque la loi l’exige.
        </p>
      ),
    },
    {
      id: 'children',
      title: 'Mineurs',
      body: (
        <p>
          {productName} n’est pas destiné aux enfants de moins de 15 ans. Les utilisateurs âgés de 15 à 17 ans doivent
          obtenir l’autorisation de leur parent ou représentant légal avant toute souscription payante lorsque la loi
          l’exige. Si vous pensez qu’un enfant a transmis des données sans autorisation requise, contactez-nous afin
          que nous examinions la demande.
        </p>
      ),
    },
    {
      id: 'changes',
      title: 'Mise à jour de la politique',
      body: (
        <p>
          Nous pouvons modifier cette politique en cas d’évolution du service, de nos prestataires ou de la réglementation.
          La date affichée en haut du document indique sa dernière mise à jour. En cas de modification importante des
          finalités ou des catégories de données, nous informerons les utilisateurs avant la mise en œuvre du nouveau traitement.
        </p>
      ),
    },
    {
      id: 'contact',
      title: 'Contact',
      body: (
        <p>
          Pour toute question relative à la confidentialité ou à vos données personnelles, écrivez à
          {' '}<ContactEmail subject="Confidentialité Banana Sub" fallback="l’adresse de contact à publier avant le lancement" />.
          Consultez également les <LegalLink to="/terms">Conditions générales d’utilisation</LegalLink>.
        </p>
      ),
    },
  ] : [
    {
      id: 'controller',
      title: 'Controller and contact',
      body: (
        <>
          <p>
            The controller of personal data processed by {productName} is
            {' '}{editor.name ? editor.name + (privatePublisher ? ', a private individual' : '') : 'the publisher whose legal identity must be completed before publication'}.
            {editor.address ? ' Address: ' + editor.address + '.' : ''}
          </p>
          <p>
            For questions or requests about your personal data, contact the publisher at
            {' '}<ContactEmail subject="Personal data request" fallback="the contact address to be published before launch" />.
            {!editor.name && 'The controller’s identity and contact details must be completed before the service is publicly launched.'}
          </p>
          <p className="text-ink-3">
            No Data Protection Officer has been appointed: the address above receives every request. If an appointment becomes legally required, their contact details will be added here.
          </p>
        </>
      ),
    },
    {
      id: 'data',
      title: 'Personal data we process',
      body: (
        <>
          <p>The data depends on the features you use and the information you choose to provide.</p>
          <LegalList>
            <li>
              <strong className="font-medium text-ink">Account and authentication.</strong> Name, email address, account
              identifier, sign-in provider and information needed to manage your session. If you use a password,
              it is handled by Supabase Auth; Banana Sub does not receive your password in plain text.
            </li>
            <li>
              <strong className="font-medium text-ink">Google sign-in.</strong> If you choose this option, Google
              provides the profile information authorised by the sign-in flow, including your name, email address and,
              depending on your account, profile-photo URL. Banana Sub does not receive your Google password and does
              not request access to your emails, contacts or files.
            </li>
            <li>
              <strong className="font-medium text-ink">Profile photo.</strong> If you upload a photo, the file is stored
              with your account in Supabase Storage and a temporary URL may be used to display it.
            </li>
            <li>
              <strong className="font-medium text-ink">Subscriptions and spending.</strong> Service name, amount,
              currency, billing frequency, status, last payment date, next renewal date and optional notes. These
              details are those you enter or confirm.
            </li>
            <li>
              <strong className="font-medium text-ink">Optional bank import.</strong> A CSV, OFX or QFX file is read in
              your browser. The import feature does not upload the original file to the server. When you confirm saving,
              selected rows may include transaction date, description, normalised merchant, amount, currency and
              debit/credit direction. These rows may be used to identify recurring payments and amount changes.
              Import only the rows you need and remove unnecessary information before importing.
            </li>
            <li>
              <strong className="font-medium text-ink">Bills and alternatives.</strong> For bills you track: title,
              provider, amount, currency, billing cycle, due date, category, website link and notes. For alternatives
              you save: suggested provider, estimated price, currency, cycle, website, compatibility score, source
              and notes.
            </li>
            <li>
              <strong className="font-medium text-ink">Former household and sharing features.</strong> These features have
              been removed and no longer collect anything. What you had entered (household name, invited addresses, shared
              subscriptions, names and shares) stays stored until you delete your account or ask for its deletion.
            </li>
            <li>
              <strong className="font-medium text-ink">Usage and planning.</strong> Service name, date and visit count,
              plus the subscription identifier and active months you select in the rotation planner. The browser
              extension sends usage information in a URL fragment; nothing is stored in your account until you confirm
              the import.
            </li>
            <li>
              <strong className="font-medium text-ink">Cancellation records and reports.</strong> For your own records:
              service, request date, channel, reference, amount and notes. If you report an error in a cancellation
              guide, we receive the guide concerned, selected channel, reason and any details you provide. Letter
              templates are generated in your browser and are not automatically sent to providers.
            </li>
            <li>
              <strong className="font-medium text-ink">Notifications and preferences.</strong> Enabled alert types,
              alerts created for your account, read status, theme and interface preferences.
            </li>
            {PAYMENTS_ENABLED && (
              <li>
                <strong className="font-medium text-ink">Banana Sub billing data.</strong> Stripe handles the checkout
                flow. Banana Sub receives the information needed to manage your plan, such as selected plan, subscription
                status and transaction or invoice identifiers. Full card details are entered with Stripe and are not
                stored in the Banana Sub database.
              </li>
            )}
            <li>
              <strong className="font-medium text-ink">Legal acceptance records.</strong> Terms version and acceptance date/time recorded during email registration or after Google sign-in preceded by the acceptance checkbox.
            </li>
            <li>
              <strong className="font-medium text-ink">Technical data.</strong> Hosting and technical-service logs may
              include information such as IP address, timestamps, requested page, browser, errors and information
              needed for security.
            </li>
            <li>
              <strong className="font-medium text-ink">Messages and requests.</strong> If you contact us or submit a
              report, we process the contact address and message content needed to respond.
            </li>
          </LegalList>
          <p>
            Banana Sub does not connect to your bank or automatically retrieve your transactions. The service is not
            designed to process special-category data under GDPR Article 9. Do not submit health data, banking
            credentials, passwords or full card numbers.
          </p>
        </>
      ),
    },
    {
      id: 'purposes',
      title: 'Purposes and legal bases',
      body: (
        <>
          <p>We use the data for the following purposes:</p>
          <LegalTable
            head={['Purpose', 'Main data', 'Legal basis']}
            rows={[
              ['Create and secure your account, manage your session and profile', 'Identity, email, authentication, photo', 'Performance of a contract (GDPR Art. 6(1)(b))'],
              ['Provide the dashboard, subscriptions, calendar, analytics, bills and alerts', 'Subscription, spending and preference data', 'Performance of a contract (Art. 6(1)(b))'],
              ['Analyse bank-statement rows that you choose to import', 'Date, description, merchant, amount, currency, direction', 'Performance of the service you request (Art. 6(1)(b))'],
              ['Keep, until deletion, the data of the former household and sharing features', 'Invite emails, members, shared subscriptions, names and shares', 'Contract and, for invitees, legitimate interest (Art. 6(1)(b) and (f))'],
              ['Manage paid plans and accounting obligations when live payments are enabled', 'Plan data, Stripe identifiers and invoices', 'Contract and legal obligations (Art. 6(1)(b) and (c))'],
              ['Answer requests, complaints and guide reports', 'Email address, message or report details', 'Your request and legitimate interest in improving and securing the service (Art. 6(1)(b) or (f), as applicable)'],
              ['Prevent abuse, protect accounts and diagnose errors', 'Technical and security logs', 'Legitimate interest in service security (Art. 6(1)(f))'],
            ]}
          />
          <p>We do not sell your data and do not use it for advertising. The current version does not send promotional
            marketing emails. Account and service messages are not promotional newsletters.</p>
        </>
      ),
    },
    {
      id: 'recipients',
      title: 'Recipients and processors',
      body: (
        <>
          <p>Data may be accessed by the publisher and, where needed, by the providers operating the service:</p>
          <LegalList>
            <li><strong className="font-medium text-ink">Supabase</strong>: authentication, database, photo storage and server functions. The project database is configured in the Paris (eu-west-3) region.</li>
            <li><strong className="font-medium text-ink">Render</strong>: website hosting and delivery.</li>
            <li><strong className="font-medium text-ink">Google</strong>: Google sign-in, only if you choose that method.</li>
            {PAYMENTS_ENABLED && <li><strong className="font-medium text-ink">Stripe</strong>: payment processing and management of Banana Sub plans.{!LIVE_PAYMENTS && ' For now, payments are in test mode: no real payment is collected.'}</li>}
            <li><strong className="font-medium text-ink">Service logos</strong>: in the application, some logos are loaded from external websites (for example jsDelivr, Simple Icons, Google, Amazon or Canva). As with any picture shown on the Web, those websites receive your IP address and your browser’s technical information, and can tell which logo is shown. They receive neither your name, nor your amounts, nor your dates.</li>
          </LegalList>
          <p>
            Subscription providers you track do not automatically receive your Banana Sub account data.
          </p>
          <p>We may disclose data where required by law or in response to a legally valid request from a competent authority.</p>
        </>
      ),
    },
    {
      id: 'transfers',
      title: 'Hosting and transfers outside the EEA',
      body: (
        <>
          <p>
            The Supabase project database is located in the Paris (eu-west-3) region. The website is hosted by Render
            Services, Inc. in the United States. Google and Stripe may also process some data from locations outside
            the European Economic Area.
          </p>
          <p>
            Where personal data is transferred outside the EEA, the transfer must rely on a mechanism authorised by
            the GDPR, for example an adequacy decision or standard contractual clauses. You may request further
            information about the applicable safeguards by contacting us.
          </p>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'How long data is kept',
      body: (
        <>
          <LegalTable
            head={['Data category', 'Retention period or criteria']}
            rows={[
              ['Account, profile, subscriptions, personal bills, preferences and alerts', 'While the account is in use, then deleted or anonymised after account closure, subject to information that must be kept by law or to defend legal claims.'],
              ['Imported rows and usage data', 'While the account remains active or until you request deletion, subject to technical and legal constraints. The original bank file is not retained by the application.'],
              ['Cancellation, withdrawal and complaint requests', 'For as long as needed to process the request, then limited archiving where necessary to evidence handling or defend legal claims.'],
              ['Invoices and accounting records, where legally required', 'For the applicable statutory period, which may be up to ten years in France for accounting records.'],
              ['Technical and security logs', 'For the period needed for security, troubleshooting and abuse prevention, according to the providers’ contractual settings.'],
              ['Data of the former household and sharing features', 'Until the account is deleted or until you ask for its deletion.'],
            ]}
          />
          <p>How long technical logs are kept depends on our providers’ settings. Statutory retention duties take priority where they apply.</p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Your rights',
      body: (
        <>
          <p>Subject to the conditions in the GDPR, you may request:</p>
          <LegalList>
            <li>access to your personal data and a copy of it;</li>
            <li>correction of inaccurate data;</li>
            <li>erasure, subject to legal retention duties;</li>
            <li>restriction of processing;</li>
            <li>portability of data you provided where the legal conditions are met;</li>
            <li>objection to processing based on legitimate interests;</li>
            <li>withdrawal of consent where processing relies on consent.</li>
          </LegalList>
          <p>
            You can use some of these rights directly in the application. In the settings, “Account and data” lets you download the data stored in your account as a JSON file, or delete your account for good. Deletion erases the account’s data and stops the paid plan right away. Cancellation or withdrawal requests that you already sent are kept separately, as described above.
          </p>
          <p>
            For any other request, contact us at <ContactEmail subject="GDPR rights request" fallback="the contact address to be published before launch" />.
            We will respond within the GDPR time limit, generally one month.
          </p>
          <p>
            If you believe your rights have not been respected, you may lodge a complaint with the French supervisory
            authority, the <a href={legal.supervisoryAuthority.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>{legal.supervisoryAuthority.name}</a>.
          </p>
        </>
      ),
    },
    {
      id: 'storage',
      title: 'Cookies and browser storage',
      body: (
        <>
          <p>
            Authentication uses local or session browser storage to keep you signed in according to your “Remember me”
            choice. The application also stores certain interface preferences, including theme and whether you completed
            the product tour. These items support the service or personalisation you request.
          </p>
          <p>
            As of the update date, the application code does not integrate advertising trackers or third-party audience
            analytics. If non-essential trackers are added later, prior consent will be requested where required by law.
            External payment and sign-in pages may apply their providers’ own storage practices.
          </p>
          <p>You can clear browser storage in your browser settings, but doing so may sign you out or reset certain preferences.</p>
        </>
      ),
    },
    {
      id: 'security',
      title: 'Security',
      body: (
        <p>
          We implement technical and organisational measures appropriate to the risk, including HTTPS encryption for
          data in transit, access management and security controls provided by our infrastructure. No system can
          guarantee absolute security. If a personal data breach is likely to create a risk to your rights and freedoms,
          we will notify the authority and affected people where the law requires it.
        </p>
      ),
    },
    {
      id: 'children',
      title: 'Children',
      body: (
        <p>
          {productName} is not intended for children under 15. Users aged 15 to 17 should obtain permission from a
          parent or legal guardian before any paid subscription where required by law. If you believe a child has
          provided data without required authorisation, contact us so that we can review the request.
        </p>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      body: (
        <p>
          We may update this policy when the service, our providers or the law changes. The date at the top shows the
          latest update. If a material change affects the purposes or categories of data, we will inform users before
          the new processing begins.
        </p>
      ),
    },
    {
      id: 'contact',
      title: 'Contact',
      body: (
        <p>
          For questions about privacy or personal data, contact
          {' '}<ContactEmail subject="Banana Sub privacy" fallback="the contact address to be published before launch" />.
          You can also read our <LegalLink to="/terms">Terms of Service</LegalLink>.
        </p>
      ),
    },
  ]

  return (
    <LegalDocument
      title={fr ? 'Politique de confidentialité' : 'Privacy Policy'}
      intro={fr
        ? 'Cette politique explique quelles données personnelles ' + productName + ' traite, pourquoi, avec quels prestataires, pendant combien de temps et comment exercer vos droits.'
        : 'This policy explains what personal data ' + productName + ' processes, why, which providers receive it, how long it is kept and how you can exercise your rights.'}
            essentials={fr ? [
        { title: 'rien n’est vendu', text: 'pas de publicité, pas de traceur publicitaire, et vos données ne sont pas vendues.', part: 'purposes' },
        { title: 'accès à votre banque', text: 'vous donnez un relevé, lu sur votre appareil, ou vous saisissez. seules les lignes que vous confirmez sont enregistrées.', part: 'data', figure: '0' },
        { title: 'tout reprendre, tout effacer', text: 'dans les réglages, téléchargez vos données ou supprimez votre compte quand vous le voulez.', part: 'rights' },
      ] : [
        { title: 'nothing is sold', text: 'no advertising, no advertising trackers, and your data is not sold.', part: 'purposes' },
        { title: 'access to your bank', text: 'you give a statement, read on your device, or you type it in. only the rows you confirm are saved.', part: 'data', figure: '0' },
        { title: 'take it all, erase it all', text: 'in the settings, download your data or delete your account whenever you like.', part: 'rights' },
      ]}
      sections={sections}
    />
  )
}
