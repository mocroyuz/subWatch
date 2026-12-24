import { Link } from 'react-router-dom'
import { DataTable, Guide, Out, Part } from '../../components/landing/Guide'
import { legal } from '../../data/legal'
import { TOOLS_CHECKED_ON, toolSources } from '../../data/tools'

const live = legal.paymentMode === 'live'

/** Intent: “which are the best tools to manage subscriptions?”. We publish one of them, and say so first. */
export function ComparisonPage() {
  return (
    <Guide path="/best-subscription-trackers" updated={TOOLS_CHECKED_ON}
      title="Meilleurs outils pour gérer ses abonnements en 2026 | Banana Sub"
      description="Sept outils de gestion d’abonnements comparés : Bankin’, Banana Sub, Bobby, Rocket Money, Spook, TrackMySubs et Wallos. Prix, supports, alertes et limites."
      heading="Les meilleurs outils pour gérer ses abonnements"
      intro={<>
        <p>Le meilleur outil dépend d’abord d’un choix : voulez-vous relier votre compte bancaire ? Si oui, regardez Bankin’. Si non, Spook ou Bobby conviennent pour des rappels sur téléphone, Wallos pour héberger vos données vous-même, et Banana Sub pour comparer les prix et être guidé dans une résiliation en France.</p>
        <p className="mt-4">Nous éditons Banana Sub, qui figure dans cette page. Les outils sont donc présentés par usage, sans note ni classement, avec les limites du nôtre comme celles des autres.</p>
      </>}
      parts={[['tableau', 'Le tableau comparatif'], ['bancaire', 'Avec connexion bancaire'], ['telephone', 'Sur téléphone, sans banque'], ['web', 'Sur le web'], ['heberge', 'À héberger soi-même'], ['etats-unis', 'Aux États-Unis'], ['choisir', 'Comment choisir'], ['methode', 'Méthode et sources']]}>
      <Part id="tableau" title="Le tableau comparatif">
        <DataTable caption="Comparaison de sept outils de gestion d’abonnements" head={['Outil', 'Support', 'Ajout des abonnements', 'Prix', 'Pour qui']} rows={[
          ['Banana Sub', 'Web, sur ordinateur et téléphone', 'Saisie, ou import d’un relevé (CSV, OFX, QFX)', live ? 'Dès 4,99 € par mois, sans offre gratuite' : 'Dès 4,99 € par mois annoncés, sans offre gratuite ; paiement en mode test', 'Comparer les prix et résilier, en France'],
          ['Bankin’', 'iPhone, Android, web', 'Synchronisation des comptes bancaires', 'Gratuit ; Plus à 4,99 € par mois', 'Suivre tout son budget'],
          ['Bobby', 'iPhone', 'Saisie', 'Gratuit ; achats de 0,99 à 2,99 €', 'Une liste simple sur iPhone'],
          ['Rocket Money', 'iPhone, Android, web', 'Connexion à une banque américaine', 'Gratuit ; Premium à prix libre', 'Les personnes qui vivent aux États-Unis'],
          ['Spook', 'iPhone, iPad, Android', 'Saisie', 'Gratuit ; version Pro en achat unique', 'Un rappel la veille, sur téléphone'],
          ['TrackMySubs', 'Web', 'Saisie, ou import CSV', 'Gratuit jusqu’à 10 abonnements ; 10 $ par mois au-delà', 'Les indépendants et les équipes'],
          ['Wallos', 'Web, sur votre serveur', 'Saisie', 'Gratuit, logiciel libre', 'Les personnes à l’aise avec un serveur'],
        ]} />
        <p>Prix et caractéristiques relevés le 24 décembre 2026. Vérifiez-les chez l’éditeur avant de choisir.</p>
      </Part>

      <Part id="bancaire" title="Avec une connexion bancaire">
        <h3>Bankin’</h3>
        <p>Bankin’ regroupe vos comptes de plusieurs banques et classe vos dépenses automatiquement. Les abonnements y apparaissent parmi les autres opérations, sans que vous ayez à les saisir.</p>
        <p><strong>À savoir :</strong> c’est un outil de budget complet, pas un outil dédié aux abonnements. Il faut accepter de relier ses comptes.</p>
      </Part>

      <Part id="telephone" title="Sur téléphone, sans connexion bancaire">
        <h3>Spook</h3>
        <p>Spook existe sur iPhone, iPad et Android. L’éditeur annonce un rappel la veille de chaque prélèvement et une comparaison avec les offres françaises.</p>
        <p><strong>À savoir :</strong> l’outil est pensé pour le téléphone et la tablette.</p>
        <h3>Bobby</h3>
        <p>Bobby est une liste d’abonnements soignée, avec des notifications avant chaque échéance. L’application est traduite en français, et ses options se débloquent par de petits achats uniques.</p>
        <p><strong>À savoir :</strong> elle est conçue pour l’iPhone.</p>
      </Part>

      <Part id="web" title="Sur le web, depuis n’importe quel appareil">
        <h3>Banana Sub</h3>
        <p>Banana Sub s’ouvre dans un navigateur. En plus de la liste et du calendrier, il compare 25 services à des prix publics en France, propose 24 guides de résiliation et vérifie sur un relevé importé que le prélèvement s’est arrêté.</p>
        <p><strong>À savoir :</strong> il n’y a pas d’offre gratuite, pas de synchronisation bancaire et pas d’alerte par e-mail ou sur le téléphone, seulement dans l’application. Le produit est récent{live ? '' : ', et le paiement encore en mode test'}. <Link to="/subscription-tracker">Voir le détail</Link></p>
        <h3>TrackMySubs</h3>
        <p>TrackMySubs vise les listes longues : dossiers, étiquettes, import et export CSV, connexion à Zapier. L’offre gratuite va jusqu’à dix abonnements, et une formule permet d’être plusieurs utilisateurs.</p>
        <p><strong>À savoir :</strong> les prix sont affichés en dollars, et l’offre payante coûte plus cher que les applications pour particuliers.</p>
      </Part>

      <Part id="heberge" title="À héberger soi-même">
        <h3>Wallos</h3>
        <p>Wallos est un logiciel libre à installer sur son propre serveur, par exemple avec Docker. Il gère les catégories, plusieurs devises, les membres du foyer et des notifications par e-mail, Discord ou Telegram.</p>
        <p><strong>À savoir :</strong> l’installation, les mises à jour et les sauvegardes sont à votre charge.</p>
      </Part>

      <Part id="etats-unis" title="Réservé aux États-Unis">
        <h3>Rocket Money</h3>
        <p>Souvent cité en tête des comparatifs américains, Rocket Money repère les abonnements dans vos comptes, et son offre Premium peut demander une résiliation à votre place.</p>
        <p><strong>À savoir :</strong> ses conditions réservent le service aux personnes situées aux États-Unis. Il ne convient donc pas depuis la France. Voir les <Link to="/alternatives">alternatives</Link>.</p>
      </Part>

      <Part id="choisir" title="Comment choisir en trois questions">
        <ol>
          <li><strong>Acceptez-vous de relier votre banque ?</strong> Oui : la détection est automatique. Non : il faudra saisir, ou importer un relevé.</li>
          <li><strong>Où voulez-vous être prévenu ?</strong> Pour une notification sur le téléphone, prenez une application mobile. Pour un point régulier sur ordinateur, un outil web suffit.</li>
          <li><strong>Que voulez-vous faire ensuite ?</strong> Une simple liste suffit pour se souvenir. Pour payer moins, cherchez la comparaison de prix et l’aide à la résiliation.</li>
        </ol>
        <p>Pour quelques abonnements qui changent peu, un tableur reste une bonne solution. Notre <Link to="/manage-subscriptions">méthode en six étapes</Link> fonctionne avec ou sans outil.</p>
      </Part>

      <Part id="methode" title="Méthode et sources">
        <p>Nous avons retenu des outils utilisables par un particulier et décrits publiquement par leur éditeur. Les informations viennent des pages ci-dessous, lues le 24 décembre 2026. Nous n’avons pas mené de test d’usage des autres outils.</p>
        <ul>{toolSources.map(([name, url]) => <li key={url}><Out href={url}>{name}</Out></li>)}</ul>
        <p>Les logiciels qui servent aux entreprises à facturer des abonnements à leurs clients, comme Stripe Billing ou Chargebee, répondent à un autre besoin et ne sont pas comparés ici.</p>
      </Part>
    </Guide>
  )
}
