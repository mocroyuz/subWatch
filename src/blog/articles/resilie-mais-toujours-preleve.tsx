import { Link } from 'react-router-dom'
import { Article, Questions, Solution } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

export default function ToujoursPreleve() {
  return (
    <Article slug="resilie-mais-toujours-preleve"
      lead={<p>Regardez d’abord la date de fin écrite dans votre confirmation. Avant cette date, un dernier prélèvement est normal. Après, réclamez le remboursement par écrit, avec la preuve de votre résiliation. Si l’entreprise ne répond pas, votre banque peut vous rembourser un prélèvement pendant 8 semaines, sans vous demander de raison.</p>}
      pitch="Votre relevé montre si le prélèvement continue, et la réclamation est prête."
      parts={[['normal', '1. Est-ce normal ?'], ['solution', 'Avec Banana Sub'], ['cause', '2. Trouver la cause'], ['reclamer', '3. Réclamer'], ['banque', '4. Passer par la banque'], ['bloquer', '5. Arrêter la suite'], ['questions', 'Questions fréquentes']]}
      sources={[
        ['Légifrance : résiliation des contrats, articles L215-1 à L215-5', 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000046194160'],
        ['DGCCRF : s’opposer à un prélèvement indu', 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/prelevements-bancaires-comment-vous-opposer-des-prelevements-indus'],
        ['Banque de France : questions fréquentes sur le prélèvement SEPA', 'https://www.banque-france.fr/fr/foire-aux-questions-le-prelevement-sepa'],
        ['Institut national de la consommation : résilier en quelques clics', 'https://www.inc-conso.fr/content/vous-pouvez-resilier-votre-contrat-dabonnement-en-quelques-clics'],
        ['Apple : demander un remboursement', 'https://support.apple.com/fr-fr/118223'],
      ]}>
      <Part id="normal" title="1. Ce prélèvement est-il normal ?">
        <p>Résilier n’arrête pas toujours le paiement le jour même. Comparez la date du débit avec votre confirmation :</p>
        <DataTable caption="Savoir si un prélèvement après résiliation est normal" head={['Votre situation', 'Le prélèvement est']} rows={[
          ['Avant la date de fin confirmée', 'Normal : la période en cours reste due'],
          ['Pendant le préavis prévu au contrat', 'Normal, jusqu’à la fin du préavis'],
          ['Après la date de fin', 'Anormal : demandez le remboursement'],
          ['Aucune confirmation reçue', 'À vérifier : la résiliation n’a peut-être pas abouti'],
        ]} />
        <p>Quand vous résiliez en ligne, l’entreprise doit confirmer qu’elle a bien reçu votre demande et vous écrire la date de fin du contrat. Cherchez ce message, y compris dans vos courriers indésirables.</p>
      </Part>

      <Solution title="Avec Banana Sub, prouvez que vous êtes encore prélevé" limit="Vous envoyez la réclamation vous-même. Service payant, sans connexion à votre banque." steps={[
        <><strong>Enregistrez votre résiliation</strong> dans « Résiliation vérifiée », avec sa date et la référence de la confirmation.</>,
        <><strong>Importez votre relevé suivant</strong> au format CSV, OFX ou QFX. Le statut indique « Vérifié » ou « Toujours prélevé ».</>,
        <><strong>Téléchargez la réclamation.</strong> Si le prélèvement continue, la lettre est déjà rédigée. Relisez-la et envoyez-la.</>,
      ]} />

      <Part id="cause" title="2. Trouvez pourquoi cela continue">
        <ul>
          <li><strong>La demande n’est pas allée au bout.</strong> Il restait un écran à valider. Retournez dans votre compte : une date de fin doit s’afficher.</li>
          <li><strong>Vous avez résilié au mauvais endroit.</strong> Un abonnement pris par Apple, Google Play ou un opérateur se résilie chez lui, pas chez le service.</li>
          <li><strong>Vous avez deux abonnements.</strong> L’un est payé directement, l’autre par votre téléphone, ou avec une ancienne adresse e-mail.</li>
          <li><strong>L’application a été supprimée, rien de plus.</strong> Cela n’arrête aucun paiement.</li>
        </ul>
        <p>Le nom écrit sur le relevé donne la réponse. S’il indique Apple ou Google, cherchez l’abonnement dans les réglages du téléphone.</p>
      </Part>

      <Part id="reclamer" title="3. Réclamez par écrit">
        <p>Un appel ne laisse pas de trace. Écrivez au service client en joignant la confirmation et le relevé. Vous pouvez reprendre ce texte :</p>
        <div className="note">
          <p>Objet : prélèvement après résiliation, demande de remboursement</p>
          <p>Bonjour,</p>
          <p>J’ai résilié mon abonnement [nom] le [date], référence [numéro]. Le contrat a pris fin le [date de fin]. Vous m’avez pourtant prélevé [montant] le [date du débit].</p>
          <p>Je vous demande de rembourser cette somme, d’arrêter tout prélèvement et de me le confirmer par écrit.</p>
          <p>[Nom, numéro de client]</p>
        </div>
        <p>Sans réponse, envoyez la même demande en recommandé avec avis de réception. Pour un achat payé à Apple, le remboursement se demande sur <Out href="https://reportaproblem.apple.com">reportaproblem.apple.com</Out>.</p>
      </Part>

      <Part id="banque" title="4. Demandez le remboursement à votre banque">
        <p>Vous n’êtes pas obligé d’attendre la réponse de l’entreprise. Pour un prélèvement, vous avez <strong>8 semaines</strong> après le débit pour demander le remboursement à votre banque, même si vous aviez signé une autorisation. Elle doit le faire sous dix jours ouvrables.</p>
        <p>Passé ce délai, il faut montrer que l’opération n’était pas autorisée. Vous pouvez la signaler pendant 13 mois. Gardez donc la preuve de votre résiliation.</p>
        <p className="note"><strong>Vous payez par carte ?</strong> Cette règle des 8 semaines concerne les prélèvements. Pour un paiement par carte, réclamez d’abord au vendeur, puis demandez à votre banque comment contester l’opération.</p>
      </Part>

      <Part id="bloquer" title="5. Empêchez le prochain débit">
        <ol>
          <li>Révoquez l’autorisation de prélèvement auprès de l’entreprise, par écrit.</li>
          <li>Prévenez votre banque et demandez-lui de bloquer ce créancier.</li>
          <li>Contrôlez vos deux relevés suivants.</li>
        </ol>
        <p>Attendez la date de fin avant de bloquer : si une somme est encore due, l’entreprise peut la réclamer avec des frais. En cas de litige qui dure, le médiateur indiqué dans les conditions générales est gratuit, et vous pouvez signaler le problème sur <Out href="https://signal.conso.gouv.fr">SignalConso</Out>.</p>
        <p>Vous ne reconnaissez pas du tout la ligne ? Suivez plutôt les étapes pour <Link to="/blog/prelevement-inconnu">un prélèvement inconnu</Link>.</p>
      </Part>

      <Questions items={[
        ['Combien de temps peut-on être prélevé après une résiliation ?', 'Jusqu’à la date de fin du contrat, préavis compris. Cette date doit figurer dans la confirmation de résiliation.'],
        ['J’ai résilié sur mon iPhone, pourquoi suis-je encore prélevé ?', 'L’abonnement a peut-être été pris aussi en dehors d’Apple, ou avec un autre compte Apple. Vérifiez le nom qui figure sur le relevé.'],
        ['Peut-on se faire rembourser un prélèvement après résiliation ?', 'Oui, par l’entreprise si le débit est postérieur à la date de fin. Votre banque peut aussi rembourser un prélèvement pendant 8 semaines.'],
        ['Faut-il bloquer le prélèvement à la banque pour résilier ?', 'Non. Bloquer le paiement n’arrête pas le contrat. Résiliez d’abord, puis bloquez si l’entreprise continue après la date de fin.'],
      ]} />
    </Article>
  )
}
