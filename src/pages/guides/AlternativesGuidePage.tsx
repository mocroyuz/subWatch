import { Link } from 'react-router-dom'
import { Guide, Out, Part } from '../../components/landing/Guide'
import { TOOLS_CHECKED_ON } from '../../data/tools'

/** Intent: someone who already uses, or has just ruled out, a given tool. Organised by what they are leaving. */
export function AlternativesGuidePage() {
  return (
    <Guide path="/alternatives" updated={TOOLS_CHECKED_ON}
      title="Alternatives à Rocket Money, Bobby et Bankin’ | Banana Sub"
      description="Par quoi remplacer Rocket Money en France, Bobby sur Android, Bankin’ sans connexion bancaire, TrackMySubs ou un tableur ? Une réponse par situation."
      heading="Par quoi remplacer votre gestionnaire d’abonnements"
      intro={<>
        <p>La bonne alternative dépend de ce que vous quittez et de la raison. Cette page part de l’outil que vous utilisez aujourd’hui et dit aussi quand il vaut mieux le garder.</p>
        <p className="mt-4">Nous éditons Banana Sub, l’une des options citées. Nous indiquons les cas où un autre choix est meilleur.</p>
      </>}
      parts={[['rocket-money', 'Rocket Money, en France'], ['bobby', 'Bobby, hors de l’iPhone'], ['bankin', 'Bankin’, sans relier sa banque'], ['trackmysubs', 'TrackMySubs'], ['tableur', 'Un tableur'], ['sans-outil', 'Ne rien installer'], ['changer', 'Changer sans rien perdre'], ['pas-pour-vous', 'Quand Banana Sub ne convient pas']]}>
      <Part id="rocket-money" title="Une alternative à Rocket Money en France">
        <p>Rocket Money est réservé aux personnes situées aux États-Unis, d’après ses <Out href="https://rocketmoney.com/terms">conditions d’utilisation</Out>. Depuis la France, il faut donc remplacer ses deux fonctions principales.</p>
        <ul>
          <li><strong>Pour la détection automatique :</strong> un agrégateur de comptes comme Bankin’ se connecte aux banques françaises.</li>
          <li><strong>Pour l’aide à la résiliation :</strong> Banana Sub propose des guides rédigés pour la France. La différence est importante : il vous guide, mais n’envoie pas la demande à votre place.</li>
        </ul>
      </Part>

      <Part id="bobby" title="Une alternative à Bobby sur Android ou ordinateur">
        <p>Bobby est conçu pour l’iPhone. Si vous changez de téléphone ou préférez un grand écran, votre liste ne suivra pas.</p>
        <ul>
          <li><strong>Pour rester sur téléphone :</strong> Spook existe sur Android et sur iPhone, avec un rappel la veille.</li>
          <li><strong>Pour passer sur ordinateur :</strong> TrackMySubs, Wallos et Banana Sub s’ouvrent dans un navigateur.</li>
        </ul>
        <p><strong>Gardez Bobby si</strong> vous n’utilisez qu’un iPhone et cherchez seulement une liste avec des notifications.</p>
      </Part>

      <Part id="bankin" title="Une alternative à Bankin’ sans relier sa banque">
        <p>Bankin’ fonctionne en synchronisant vos comptes. Si vous ne voulez pas de cette connexion, ou si seuls vos abonnements vous intéressent, un outil à saisie manuelle suffit.</p>
        <p>Banana Sub offre une voie intermédiaire : vous téléchargez un relevé sur le site de votre banque, puis vous l’importez. Les paiements récurrents ressortent sans qu’aucun accès ne soit donné. En contrepartie, il faut refaire l’import quand vous voulez une mise à jour.</p>
        <p><strong>Gardez Bankin’ si</strong> vous voulez suivre toutes vos dépenses, votre épargne et vos soldes au même endroit.</p>
      </Part>

      <Part id="trackmysubs" title="Une alternative à TrackMySubs">
        <p>L’offre gratuite de TrackMySubs s’arrête à dix abonnements, puis la suivante est à 10 $ par mois. Pour un usage personnel, une application mobile gratuite ou Wallos, si vous avez un serveur, reviennent moins cher.</p>
        <p><strong>Gardez TrackMySubs si</strong> vous suivez les abonnements d’une activité, à plusieurs, ou si vous avez besoin de Zapier.</p>
      </Part>

      <Part id="tableur" title="Une alternative au tableur">
        <p>Un tableur est gratuit, souple, et vos données restent chez vous. Ses limites apparaissent avec le temps : il ne prévient pas, il ne recalcule pas les dates et il ne sait pas si un prix a baissé ailleurs.</p>
        <p>Passez à un outil si vous avez déjà manqué une échéance alors qu’elle était notée. Sinon, ajoutez simplement des rappels dans votre agenda.</p>
      </Part>

      <Part id="sans-outil" title="Ne rien installer du tout">
        <p>Deux listes existent déjà, sans outil supplémentaire : les abonnements payés avec votre <Out href="https://support.apple.com/fr-fr/HT202039">compte Apple</Out> et ceux qui passent par <Out href="https://support.google.com/googleplay/answer/7018481?hl=fr">Google Play</Out>. Elles permettent de résilier en quelques gestes, mais ignorent tout ce que vous payez ailleurs. Complétez-les avec vos relevés, comme l’explique le guide pour <Link to="/manage-subscriptions">gérer ses abonnements</Link>.</p>
      </Part>

      <Part id="changer" title="Changer d’outil sans rien perdre">
        <ol>
          <li>Exportez votre liste actuelle, ou faites-en une capture d’écran.</li>
          <li>Ressaisissez d’abord les abonnements dont l’échéance est proche.</li>
          <li>Reprenez les montants de votre relevé plutôt que ceux de l’ancien outil : un prix a pu changer.</li>
          <li>Gardez les deux outils pendant un mois, puis supprimez l’ancien compte.</li>
          <li>Si l’ancien outil était payant, résiliez-le aussi.</li>
        </ol>
        <p>Banana Sub n’importe pas la liste d’un autre gestionnaire : il lit les relevés bancaires CSV, OFX et QFX, et le reste se saisit à la main.</p>
      </Part>

      <Part id="pas-pour-vous" title="Quand Banana Sub ne convient pas">
        <ul>
          <li>Vous voulez un outil gratuit : regardez Spook, Bobby ou Wallos.</li>
          <li>Vous voulez être prévenu par une notification ou un e-mail : les alertes de Banana Sub restent dans l’application.</li>
          <li>Vous voulez tout automatiser depuis votre banque : prenez un agrégateur de comptes.</li>
          <li>Vous vivez hors de France : les prix comparés et les guides de résiliation sont faits pour la France.</li>
        </ul>
        <p>Le <Link to="/best-subscription-trackers">comparatif des sept outils</Link> donne les prix, les supports et les sources.</p>
      </Part>
    </Guide>
  )
}
