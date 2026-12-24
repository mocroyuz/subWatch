import { Link } from 'react-router-dom'
import { Article, Questions, Solution } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

export default function ResilierSalleDeSport() {
  return (
    <Article slug="resilier-salle-de-sport-avant-la-fin"
      lead={<p>Oui, on peut quitter une salle de sport avant la fin, mais seulement pour un motif prévu dans le contrat, le plus souvent un déménagement ou un problème de santé, avec un justificatif. Vous pouvez aussi partir gratuitement si la salle a renouvelé votre contrat sans vous prévenir à temps. En dehors de ces cas, il faut attendre la fin de l’engagement.</p>}
      pitch="Le dernier jour pour agir, préavis compris, et les étapes de votre salle."
      parts={[['contrat', '1. Lire son contrat'], ['solution', 'Avec Banana Sub'], ['motifs', '2. Les motifs acceptés'], ['basic-fit', 'L’exemple de Basic-Fit'], ['reconduction', '3. Renouvelé sans prévenir'], ['suspendre', '4. Suspendre'], ['lettre', 'La lettre à envoyer'], ['refus', 'Si la salle refuse'], ['questions', 'Questions fréquentes']]}
      sources={[
        ['Basic-Fit : conditions générales, France', 'https://www.basic-fit.com/on/demandware.static/-/Library-Sites-basic-fit-shared-library/default/va203f2228cf2f4e0781da53a150dc81965165254/PDF/Terms-Conditions-FRFR.pdf'],
        ['Basic-Fit : résilier votre abonnement', 'https://www.basic-fit.com/fr-fr/resilier'],
        ['Institut national de la consommation : litiges avec une salle de sport', 'https://www.inc-conso.fr/content/les-salles-de-sport-et-centres-de-remise-en-forme-que-faire-en-cas-de-litiges-0'],
        ['Ministère de l’Économie : conseils avant de s’engager', 'https://www.economie.gouv.fr/particuliers/mes-droits-conso/bien-consommer/abonnement-une-salle-de-sport-nos-conseils-avant-de-vous-engager'],
        ['DGCCRF : l’adhésion à une salle de sport', 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/ladhesion-une-salle-de-sport-ou-de-remise-en-forme'],
        ['Service Public : contrats à reconduction tacite', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33991'],
      ]}>
      <Part id="contrat" title="1. Commencez par trois lignes de votre contrat">
        <p>Retrouvez le contrat ou les conditions générales reçues à l’inscription, et cherchez :</p>
        <ul>
          <li><strong>la date de fin de l’engagement</strong>, souvent un an après l’inscription ;</li>
          <li><strong>le préavis</strong>, souvent d’un mois ou de quatre semaines ;</li>
          <li><strong>les motifs de résiliation anticipée</strong>, avec les justificatifs demandés.</li>
        </ul>
        <p>Votre engagement est déjà terminé ? Vous n’avez besoin d’aucun motif. Seul le préavis s’applique.</p>
      </Part>

      <Solution title="Avec Banana Sub, partez à la première date possible" limit="Vous résiliez vous-même auprès de la salle. Service payant, sans connexion à votre banque." steps={[
        <><strong>Ajoutez votre salle</strong> avec le début du contrat et sa fin, si vous la connaissez.</>,
        <><strong>Ouvrez le guide de Basic-Fit, Fitness Park ou Keepcool.</strong> Le dernier jour pour agir tient compte des quatre semaines de préavis. Pour une autre salle, vous avez une marche à suivre et un message prêt à envoyer.</>,
        <><strong>Contrôlez la suite.</strong> Si la salle vous prélève encore après la date de fin, une lettre de réclamation est prête à télécharger.</>,
      ]} />


      <Part id="motifs" title="2. Les motifs les plus souvent acceptés">
        <p>Aucune liste générale ne s’impose à toutes les salles : c’est le contrat qui fixe les cas. L’Institut national de la consommation le rappelle, votre situation doit correspondre exactement à ce qui est écrit.</p>
        <DataTable caption="Motifs de résiliation anticipée et justificatifs habituels" head={['Motif', 'Justificatif habituel', 'Point à vérifier']} rows={[
          ['Santé', 'Certificat médical', 'Une incapacité durable est souvent exigée'],
          ['Déménagement', 'Justificatif du nouveau domicile', 'La distance avec le club le plus proche'],
          ['Travail', 'Attestation de l’employeur', 'Une mutation peut être acceptée, une démission non'],
        ]} />
      </Part>

      <Part id="basic-fit" title="L’exemple de Basic-Fit">
        <p>Les conditions françaises de Basic-Fit prévoient deux motifs pour partir pendant l’engagement :</p>
        <ul>
          <li>une maladie ou un accident, avec un certificat d’incapacité à faire du sport pour une durée indéterminée ;</li>
          <li>un déménagement à plus de 2 kilomètres du club de référence, avec un justificatif récent.</li>
        </ul>
        <p>Une fois l’engagement passé, comptez un préavis de quatre semaines à partir de la prochaine date de facturation. La demande est gratuite dans « Mon Basic-Fit » ou sur la borne d’un club (<Out href="https://www.basic-fit.com/fr-fr/resilier">page officielle</Out>). Inutile de payer un site qui propose de le faire à votre place.</p>
        <p className="note"><strong>Un prélèvement après votre demande est normal</strong> tant que le préavis court. Au-delà de la date de fin, il ne l’est plus.</p>
      </Part>

      <Part id="reconduction" title="3. Le contrat s’est renouvelé sans prévenir">
        <p>Quand un contrat se renouvelle tout seul, la salle doit vous écrire avant, entre trois mois et un mois avant la date limite pour refuser. Le message doit vous être adressé personnellement, par courrier ou par e-mail.</p>
        <p>Vous n’avez rien reçu ? Vous pouvez mettre fin au contrat gratuitement, à tout moment après le renouvellement, par lettre recommandée avec avis de réception. La salle doit alors rembourser la période déjà payée et non utilisée, sous 30 jours. Vérifiez vos courriers indésirables avant de l’affirmer.</p>
      </Part>

      <Part id="suspendre" title="4. Suspendre au lieu de résilier">
        <p>Pour une blessure, une grossesse ou une mission de quelques mois, la résiliation est souvent refusée. Beaucoup de contrats prévoient en revanche une pause. Envoyez votre demande avec le justificatif et demandez deux choses par écrit : si vous continuez à payer pendant la pause, et de combien le contrat est prolongé.</p>
      </Part>

      <Part id="lettre" title="La lettre à envoyer">
        <p>Si vous pouvez vous abonner en ligne, vous devez aussi pouvoir résilier en ligne. Pour un motif particulier, une lettre recommandée avec avis de réception reste la meilleure preuve. Adaptez ce modèle :</p>
        <div className="note">
          <p>Objet : résiliation anticipée de mon abonnement n° [numéro]</p>
          <p>Madame, Monsieur,</p>
          <p>Je suis abonné(e) à votre club de [ville] depuis le [date]. Je demande la résiliation de mon contrat pour le motif suivant : [déménagement / raison de santé], prévu à l’article [numéro] de vos conditions générales.</p>
          <p>Vous trouverez ci-joint [le justificatif]. Merci de me confirmer par écrit la date de fin du contrat et l’arrêt des prélèvements.</p>
          <p>[Nom, adresse, signature]</p>
        </div>
      </Part>

      <Part id="refus" title="Si la salle refuse">
        <ol>
          <li>Demandez un refus écrit, avec l’article du contrat sur lequel il s’appuie.</li>
          <li>Saisissez gratuitement le médiateur de la consommation indiqué dans les conditions générales.</li>
          <li>Signalez le problème sur <Out href="https://signal.conso.gouv.fr">SignalConso</Out>, le site de la répression des fraudes.</li>
          <li>En dernier recours, un conciliateur de justice peut vous aider, lui aussi gratuitement.</li>
        </ol>
        <p>Vous n’êtes pas un cas isolé. Lors d’une enquête menée en 2022 et 2023 dans 571 établissements, la répression des fraudes a trouvé des clauses illicites ou abusives dans 46 % des contrats.</p>
        <p>Évitez de bloquer les paiements sans résilier. La salle peut réclamer les mois restants, avec des frais. Si elle vous prélève encore après la date de fin, suivez les étapes pour <Link to="/blog/resilie-mais-toujours-preleve">un prélèvement après résiliation</Link>.</p>
      </Part>

      <Questions items={[
        ['Comment résilier Basic-Fit avant 1 an ?', 'Il faut un motif prévu par le contrat : une incapacité médicale de durée indéterminée ou un déménagement à plus de 2 kilomètres du club de référence, avec un justificatif.'],
        ['Quel est le préavis de résiliation chez Basic-Fit ?', 'Quatre semaines, comptées à partir de la prochaine date de facturation.'],
        ['Pourquoi Basic-Fit me prélève encore après ma résiliation ?', 'Le préavis court encore, ou l’engagement n’est pas terminé. Votre date de fin s’affiche dans « Mon Basic-Fit ». Après cette date, demandez le remboursement.'],
        ['Peut-on résilier une salle de sport sans motif ?', 'Oui, une fois l’engagement terminé, en respectant le préavis. Pendant l’engagement, un motif prévu au contrat est nécessaire.'],
      ]} />
    </Article>
  )
}
