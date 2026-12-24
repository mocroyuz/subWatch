import { Link } from 'react-router-dom'
import { Article, Questions, Solution } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

export default function RetrouverAbonnements() {
  return (
    <Article slug="retrouver-abonnements-oublies"
      lead={<p>Aucun endroit ne montre tous vos abonnements à la fois. Il faut croiser cinq recherches : vos relevés bancaires sur douze mois, votre compte Apple ou Google, PayPal, votre opérateur et votre boîte mail. Les plus faciles à manquer sont les abonnements annuels, absents de onze relevés sur douze.</p>}
      pitch="Déposez un relevé bancaire et retrouvez-y vos abonnements."
      parts={[['releves', '1. Douze mois de relevés'], ['solution', 'Avec Banana Sub'], ['telephone', '2. Le téléphone'], ['paypal', '3. PayPal et l’opérateur'], ['mails', '4. Les e-mails'], ['cartes', '5. Les cartes oubliées'], ['decider', 'Que faire de la liste ?'], ['suite', 'Ne plus en oublier'], ['questions', 'Questions fréquentes']]}
      sources={[
        ['Consoglobe : étude CSA Research pour Lesfurets, mars 2026', 'https://www.consoglobe.com/?p=10417959'],
        ['Apple : résilier un abonnement', 'https://support.apple.com/fr-fr/118428'],
        ['Google Play : annuler, suspendre ou modifier un abonnement', 'https://support.google.com/googleplay/answer/7018481?hl=fr'],
        ['PayPal : gérer un paiement automatique', 'https://www.paypal.com/fr/cshelp/article/quest-ce-quun-paiement-automatique-et-comment-le-mettre-%C3%A0-jour-ou-lannuler%C2%A0-help240'],
      ]}>
      <Part id="releves" title="1. Relisez douze mois de relevés">
        <p>Trois mois ne suffisent pas. Un antivirus, un nom de domaine ou une assurance de téléphone peuvent n’apparaître qu’une fois par an. Téléchargez douze mois pour chaque compte et chaque carte, y compris le compte joint.</p>
        <p>Pour aller vite, ne lisez pas tout. Cherchez ces quatre signes :</p>
        <ul>
          <li>un montant en ,99 ou en ,90 ;</li>
          <li>la même somme à la même date, deux mois de suite ;</li>
          <li>un nom que vous ne reconnaissez pas ;</li>
          <li>une petite somme en devise étrangère, dont le montant en euros varie un peu.</li>
        </ul>
      </Part>

      <Solution title="Avec Banana Sub, laissez votre relevé parler" limit="Les abonnements payés à Apple ou Google y figurent sous leur nom : l’étape 2 reste utile. Service payant, sans connexion à votre banque." steps={[
        <><strong>Importez vos relevés</strong> au format CSV, OFX ou QFX. Ils sont lus dans votre navigateur.</>,
        <><strong>Choisissez dans la liste.</strong> Les paiements qui reviennent sont regroupés, avec leur montant et leur rythme. Vous ajoutez ceux qui sont des abonnements.</>,
        <><strong>Voyez le total et décidez.</strong> Le coût par mois est calculé, les offres moins chères connues s’affichent et des guides vous aident à résilier.</>,
      ]} />


      <Part id="telephone" title="2. Ouvrez la liste cachée de votre téléphone">
        <p>Les abonnements pris dans une application sont souvent payés à Apple ou à Google. Votre relevé n’affiche alors que leur nom, jamais celui du service.</p>
        <ul>
          <li><strong>iPhone ou iPad :</strong> Réglages, votre nom, puis Abonnements (<Out href="https://support.apple.com/fr-fr/118428">aide d’Apple</Out>).</li>
          <li><strong>Android :</strong> Google Play, votre photo de profil, Paiements et abonnements, puis Abonnements (<Out href="https://support.google.com/googleplay/answer/7018481?hl=fr">aide de Google</Out>).</li>
        </ul>
        <p>Refaites la recherche avec vos anciens comptes. Un abonnement reste attaché au compte qui l’a pris, même si vous avez changé de téléphone.</p>
        <p className="note"><strong>Supprimer une application n’arrête pas le paiement.</strong> C’est l’une des causes les plus courantes d’abonnement oublié.</p>
      </Part>

      <Part id="paypal" title="3. Vérifiez PayPal et votre opérateur">
        <p>Dans PayPal, ouvrez les paramètres, puis « Paiements ». Vous y verrez les entreprises autorisées à vous débiter sans vous redemander votre accord. Certaines autorisations ont plusieurs années.</p>
        <p>Côté opérateur, ouvrez le détail de votre dernière facture mobile et de votre box. Cherchez les options, les bouquets de télévision et les achats sur facture. Une option offerte pendant quelques mois devient souvent payante ensuite.</p>
      </Part>

      <Part id="mails" title="4. Interrogez votre boîte mail">
        <p>Presque chaque abonnement laisse une trace écrite. Tapez ces mots un par un, puis triez par expéditeur :</p>
        <DataTable caption="Mots à chercher dans votre boîte mail" head={['Mot à chercher', 'Ce qu’il révèle']} rows={[
          ['« votre abonnement »', 'Les confirmations et les changements de prix'],
          ['« renouvellement »', 'Les contrats annuels sur le point de repartir'],
          ['« essai gratuit »', 'Les essais devenus payants'],
          ['« facture » ou « reçu »', 'Les services qui ne parlent jamais d’abonnement'],
          ['« receipt » ou « invoice »', 'Les services étrangers'],
        ]} />
        <p>Regardez aussi vos courriers indésirables et vos anciennes adresses.</p>
      </Part>

      <Part id="cartes" title="5. Pensez aux cartes et aux comptes peu utilisés">
        <p>Une carte virtuelle, une banque en ligne ouverte pour une prime ou une ancienne carte de crédit peuvent encore payer un service. Listez vos moyens de paiement, puis contrôlez chacun d’eux une fois.</p>
      </Part>

      <Part id="decider" title="Que faire de la liste ?">
        <p>Notez pour chaque ligne le montant, la fréquence et la prochaine date. Ramenez ensuite tout à l’année : 4,99 € par mois font 59,88 €, et cinq petits abonnements de ce prix font près de 300 €.</p>
        <p>L’enjeu est réel. D’après une étude de CSA Research pour Lesfurets publiée en mars 2026, les services et assurances payés sans être utilisés coûtent en moyenne 81 € par mois.</p>
        <p>Commencez par ce que vous n’avez pas ouvert depuis deux mois, puis par les contrats qui se renouvellent bientôt. Notre <Link to="/manage-subscriptions">méthode pour gérer ses abonnements</Link> détaille le tri, étape par étape.</p>
      </Part>

      <Part id="suite" title="Comment ne plus en oublier">
        <ul>
          <li>Notez chaque essai gratuit le jour où vous le commencez, avec sa date de fin.</li>
          <li>Payez tous vos abonnements avec la même carte, pour n’avoir qu’un relevé à lire.</li>
          <li>Refaites le tour complet une fois par an, et un contrôle rapide tous les trois mois.</li>
        </ul>
        <p>Une ligne reste sans explication ? Suivez les étapes pour <Link to="/blog/prelevement-inconnu">identifier un prélèvement inconnu</Link>.</p>
      </Part>

      <Questions items={[
        ['Comment savoir à quoi je suis abonné ?', 'Croisez vos relevés bancaires sur douze mois avec les abonnements de votre téléphone, PayPal, votre facture d’opérateur et vos e-mails. Aucun de ces endroits ne suffit seul.'],
        ['Existe-t-il une application pour voir tous ses abonnements ?', <>Oui. Banana Sub retrouve les paiements qui reviennent dans un relevé que vous importez, puis suit leurs dates et leurs prix. D’autres outils se connectent à votre banque : voici <Link to="/best-subscription-trackers">notre comparatif</Link>, avec les limites de chacun.</>],
        ['Ma banque peut-elle me donner la liste de mes abonnements ?', 'Elle peut vous montrer les prélèvements autorisés. Les abonnements payés par carte n’y figurent pas toujours, et ceux qui passent par Apple ou Google apparaissent sous un autre nom.'],
        ['Un abonnement s’arrête-t-il quand ma carte expire ?', 'Ne comptez pas dessus. Le contrat continue tant que vous n’avez pas résilié, et le vendeur peut réclamer les sommes dues.'],
      ]} />
    </Article>
  )
}
