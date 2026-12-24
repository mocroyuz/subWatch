import { Link } from 'react-router-dom'
import { DataTable, Guide, Part } from '../../components/landing/Guide'
import { legal } from '../../data/legal'
import { productDefinition, productFeatures } from '../../data/product'

const live = legal.paymentMode === 'live'

/** Intent: someone looking for a tool to follow their subscriptions, who wants to know what this one does. */
export function TrackerPage() {
  return (
    <Guide path="/subscription-tracker" updated="2026-12-24"
      title="Suivi d’abonnements en ligne, sans accès bancaire | Banana Sub"
      description="Banana Sub suit vos abonnements : total du mois, calendrier des prélèvements, alertes, offres moins chères et aide pour résilier. Fonctions, limites et tarifs."
      heading="Le suivi de vos abonnements sur une seule page"
      intro={<p>{productDefinition[1]}</p>} signup
      product={{ description: productDefinition[1], features: productFeatures.map(({ title }) => title[1]) }}
      parts={[['definition', 'Ce qu’est Banana Sub'], ['pour-qui', 'À qui il s’adresse'], ['problemes', 'Les problèmes qu’il règle'], ['fonctionnement', 'Comment ça marche'], ['fonctionnalites', 'Les fonctionnalités'], ['differences', 'Ce qui le différencie'], ['limites', 'Ce qu’il ne fait pas'], ['tarifs', 'Les tarifs'], ['questions', 'Questions fréquentes']]}>
      <Part id="definition" title="Ce qu’est Banana Sub">
        <p>Banana Sub est une application web de suivi d’abonnements. Elle s’ouvre dans un navigateur, sur ordinateur comme sur téléphone, en français ou en anglais. Rien n’est à télécharger dans une boutique : le site s’ajoute à l’écran d’accueil, comme une application.</p>
        <p>Son rôle est simple : vous dire combien vous coûtent vos abonnements, quand tombe le prochain prélèvement, et ce que vous pourriez payer moins cher ou arrêter.</p>
      </Part>

      <Part id="pour-qui" title="À qui il s’adresse">
        <p>Banana Sub convient si vous vous reconnaissez dans l’une de ces situations :</p>
        <ul>
          <li>vous payez plusieurs services (vidéo, musique, stockage, logiciels, salle de sport) sans connaître le total ;</li>
          <li>vous ne voulez pas donner l’accès à votre compte bancaire à une application ;</li>
          <li>vous vivez en France : les prix comparés et les guides de résiliation sont rédigés pour la France.</li>
        </ul>
        <p>Il convient moins si vous cherchez un outil gratuit, une synchronisation automatique avec votre banque ou la gestion des licences d’une entreprise. Le <Link to="/best-subscription-trackers">comparatif des outils</Link> présente des solutions pour ces cas.</p>
      </Part>

      <Part id="problemes" title="Les problèmes qu’il règle">
        <ul>
          <li><strong>L’abonnement oublié.</strong> Une fois tous les services au même endroit, celui qui ne sert plus se voit.</li>
          <li><strong>Le renouvellement surprise.</strong> Une alerte s’affiche dans l’application à partir de trois jours avant la date.</li>
          <li><strong>Le total flou.</strong> Les prix par semaine, par mois et par an sont ramenés à une moyenne mensuelle.</li>
          <li><strong>La résiliation qui traîne.</strong> Vous voyez le dernier jour pour agir, les étapes et la page officielle du service.</li>
        </ul>
      </Part>

      <Part id="fonctionnement" title="Comment ça marche">
        <h3>1. Vous ajoutez vos abonnements</h3>
        <p>Quatre questions suffisent : le service, son prix, le dernier paiement et une note. Vous pouvez aussi importer un relevé bancaire au format CSV, OFX ou QFX pour retrouver les paiements qui reviennent. Le fichier est lu dans votre navigateur ; seuls la date, le libellé, le montant et la devise des opérations sont enregistrés.</p>
        <h3>2. Vous voyez ce que vous payez</h3>
        <p>La page d’accueil de l’application donne le total du mois et la moyenne mensuelle. Le calendrier dessine une barre par abonnement, avec chaque paiement passé et le prochain.</p>
        <h3>3. Vous décidez</h3>
        <p>Banana Sub signale les offres moins chères qu’il connaît pour vos services, avec l’économie sur un an. Pour arrêter un service, l’assistant vous guide jusqu’à la page officielle. La résiliation se fait toujours chez le fournisseur.</p>
      </Part>

      <Part id="fonctionnalites" title="Les fonctionnalités disponibles">
        {productFeatures.map((feature) => <div key={feature.id}><h3>{feature.title[1]}</h3><p>{feature.text[1]} <Link to={`/help/${feature.help}`}>Voir le mode d’emploi</Link></p></div>)}
        <p>Les fonctions encore en préparation sont présentées à part, sur la page <Link to="/features">Fonctionnalités</Link>.</p>
      </Part>

      <Part id="differences" title="Ce qui le différencie">
        <p>Beaucoup d’outils s’arrêtent à une liste, ou demandent une connexion à votre banque. Banana Sub se place entre les deux :</p>
        <ul>
          <li>il n’a jamais accès à votre compte bancaire, mais sait lire un relevé que vous choisissez d’importer ;</li>
          <li>il compare 25 services à des prix publics en France, vérifiés à une date affichée sous la liste ;</li>
          <li>il propose 24 guides de résiliation, puis vérifie sur votre relevé suivant que le prélèvement s’est arrêté.</li>
        </ul>
      </Part>

      <Part id="limites" title="Ce qu’il ne fait pas">
        <ul>
          <li>Il ne se synchronise pas avec votre banque.</li>
          <li>Il n’envoie ni e-mail, ni SMS, ni notification sur le téléphone : les alertes s’affichent dans l’application.</li>
          <li>Il ne résilie pas à votre place.</li>
          <li>Il ne convertit pas les devises : les montants sont affichés côte à côte.</li>
        </ul>
        <p>Le produit est en début de développement. De nouvelles fonctions arrivent régulièrement.</p>
      </Part>

      <Part id="tarifs" title="Les tarifs">
        <DataTable caption="Offres de Banana Sub" head={['Offre', 'Prix par mois', 'Abonnements suivis', 'Outils']} rows={[
          ['Pro', '4,99 €', 'Jusqu’à 3', 'Tous'],
          ['Premium', '8,99 €', 'Sans limite', 'Tous, avec une assistance prioritaire'],
          ['Custom', 'Dès 6,99 €', 'Jusqu’à 5', 'Ceux que vous choisissez'],
        ]} />
        <p>Il n’y a pas d’offre gratuite : une offre est nécessaire pour ouvrir l’application.</p>
        {!live && <p className="note">Le paiement est encore en mode test : aucun paiement réel n’est prélevé, et ces montants ne constituent pas encore une offre de vente. Les <Link to="/sales-terms">conditions de vente</Link> précisent ce statut.</p>}
      </Part>

      <Part id="questions" title="Questions fréquentes">
        <h3>Banana Sub a-t-il accès à mon compte bancaire ?</h3>
        <p>Non. Il n’a accès ni à votre compte, ni à votre numéro de carte, ni à vos comptes chez d’autres services. Vous saisissez vos abonnements, ou vous importez un fichier que vous avez téléchargé vous-même.</p>
        <h3>Banana Sub peut-il retrouver mes abonnements oubliés ?</h3>
        <p>Oui, si vous importez un relevé. Deux ou trois mois d’opérations font ressortir les paiements mensuels ; il faut un an pour voir aussi les abonnements annuels.</p>
        <h3>Existe-t-il une application iPhone ou Android ?</h3>
        <p>Pas dans les boutiques. Le site fonctionne sur téléphone et peut être ajouté à l’écran d’accueil. Une connexion Internet est nécessaire.</p>
        <h3>Que deviennent mes données si j’arrête ?</h3>
        <p>Vous pouvez exporter vos données, puis supprimer votre compte depuis les paramètres. La <Link to="/privacy">politique de confidentialité</Link> détaille ce qui est conservé et par qui.</p>
      </Part>
    </Guide>
  )
}
