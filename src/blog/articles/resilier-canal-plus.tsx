import { Link } from 'react-router-dom'
import { Article, Questions, Solution } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

export default function ResilierCanalPlus() {
  return (
    <Article slug="resilier-canal-plus"
      lead={<p>Canal+ augmente ses prix à partir du 1er février 2027. Pour la plupart des abonnés, le nouveau tarif s’applique au renouvellement du contrat. Pour y échapper, envoyez votre résiliation depuis l’espace client au moins un mois avant cette date. Pour un contrat qui se termine le 31 janvier, elle doit donc partir avant le 31 décembre.</p>}
      pitch="Suivez la fin de votre contrat et soyez guidé pour résilier à temps."
      parts={[['hausse', 'Ce qui augmente'], ['solution', 'Avec Banana Sub'], ['concerne', 'Êtes-vous concerné ?'], ['date', 'Votre date limite'], ['etapes', 'Résilier, étape par étape'], ['engage', 'Encore engagé ?'], ['garder', 'Rester, mais payer moins'], ['questions', 'Questions fréquentes']]}
      sources={[
        ['Je Change : hausse des abonnements au 1er février 2027', 'https://www.jechange.fr/telecom/internet/news/canal-plus-hausse-10-pourcent-1er-fevrier-2027-tva-abonnements-resiliation'],
        ['CableReview : tarifs de février 2027 et règles de résiliation', 'https://www.cablereview.fr/actualites/canal-plus-hausse-tarifs-fevrier-2027/'],
        ['Univers Freebox : le courrier reçu par les abonnés', 'https://www.universfreebox.com/article/603320/canal-officialise-la-hausse-du-prix-de-ses-abonnements-les-clients-pourront-toutefois-resilier'],
        ['Je Change : hausse des options au 1er janvier 2027', 'https://www.jechange.fr/telecom/internet/news/canal-plus-options-hausse-1er-janvier-2027-decodeur-8-euros-ecran-7-euros'],
        ['Assistance Free : résilier depuis l’espace client Canal+', 'https://assistance.free.fr/articles/1782'],
        ['Service Public : contrats à reconduction tacite', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33991'],
      ]}>
      <Part id="hausse" title="Ce qui augmente, et quand">
        <p>Deux hausses se suivent. La première touche les options en janvier, la seconde touche l’abonnement lui-même à partir de février.</p>
        <DataTable fits caption="Hausses de prix de Canal+ connues au 24 décembre 2026" head={['', 'Avant', 'Après', 'Sur un an']} rows={[
          ['Location du décodeur, janvier', '7 €', '8 €', '+12 €'],
          ['Écran en plus, janvier', '5 €', '7 €', '+24 €'],
          ['Offre d’entrée, février', '19,99 €', '21,99 €', '+24 €'],
          ['Une offre plus complète citée par l’AFP, février', '27,99 €', '32,30 €', '+51,72 €'],
        ]} />
        <p>Canal+ explique la hausse des abonnements par la TVA de la télévision payante, qui doit passer de 10 à 20 %. À la date de cet article, le budget qui contient cette mesure est encore examiné par le Conseil constitutionnel. Les prix des autres formules n’étaient pas tous connus : fiez-vous au montant écrit dans votre courrier.</p>
      </Part>

      <Solution title="Avec Banana Sub, vous ne ratez plus la date" limit="Vous résiliez vous-même chez Canal+. Service payant, sans connexion à votre banque." steps={[
        <><strong>Ajoutez Canal+</strong> avec son prix et sa date de renouvellement. Il prend sa place sur votre calendrier.</>,
        <><strong>Ouvrez l’Assistant de résiliation.</strong> Il donne la marche à suivre et un message prêt à envoyer.</>,
        <><strong>Importez votre relevé suivant.</strong> Vous voyez si le prélèvement s’est vraiment arrêté.</>,
      ]} />


      <Part id="concerne" title="Êtes-vous concerné dès février ?">
        <ul>
          <li><strong>Votre contrat se renouvelle après le 1er février :</strong> vous gardez l’ancien prix jusqu’au renouvellement, puis le nouveau s’applique.</li>
          <li><strong>Vous avez renouvelé depuis le 1er novembre 2026 :</strong> d’après la presse, vous êtes concerné dès février.</li>
          <li><strong>Vous êtes sans engagement :</strong> fiez-vous à la date écrite dans le message de Canal+.</li>
        </ul>
        <p>La date de renouvellement se trouve dans votre espace client. C’est elle qui compte, pas le 1er février.</p>
      </Part>

      <Part id="date" title="Calculez votre date limite">
        <p>Une demande de non-renouvellement doit partir au moins un mois avant la fin du contrat. Voici ce que cela donne :</p>
        <DataTable caption="Date limite de résiliation selon la fin du contrat" head={['Fin du contrat', 'Demande à envoyer avant le']} rows={[
          ['31 janvier 2027', '31 décembre 2026'], ['28 février 2027', '28 janvier 2027'], ['31 mars 2027', '28 février 2027'], ['30 avril 2027', '30 mars 2027'],
        ]} />
        <p>Gardez une semaine de marge. Un jour de retard peut suffire à relancer le contrat pour une nouvelle période, au nouveau prix.</p>
      </Part>

      <Part id="etapes" title="Résilier, étape par étape">
        <ol>
          <li>Connectez-vous à votre espace client sur le site de Canal+.</li>
          <li>Ouvrez la rubrique « Abonnement ».</li>
          <li>Dans « Mes démarches », cliquez sur « Résilier ».</li>
          <li>Choisissez un motif et confirmez.</li>
          <li>Gardez l’e-mail de confirmation et vérifiez la date de fin qu’il indique.</li>
        </ol>
        <p>Vous payez Canal+ par votre opérateur, l’App Store ou Google Play ? La demande se fait alors chez celui qui vous facture. Le nom écrit sur votre relevé bancaire vous le dira.</p>
        <p className="note"><strong>Pensez au matériel.</strong> Si vous louez un décodeur, il faut le rendre. Demandez l’adresse et le délai de retour en même temps que la confirmation.</p>
      </Part>

      <Part id="engage" title="Vous êtes encore engagé ?">
        <p>Relisez le courrier ou l’e-mail qui annonce votre nouveau prix. Selon la presse spécialisée, Canal+ y ouvre la possibilité de partir par anticipation avant l’entrée en vigueur du nouveau tarif. Les conditions exactes, dont l’absence de frais, dépendent de votre contrat : faites-les confirmer par écrit avant de résilier.</p>
        <p>Un second point peut vous aider. Pour un contrat qui se renouvelle tout seul, l’entreprise doit vous prévenir par écrit, entre trois mois et un mois avant la date limite pour refuser. Sans ce message, vous pouvez arrêter le contrat gratuitement après son renouvellement, par lettre recommandée (<Out href="https://www.service-public.gouv.fr/particuliers/vosdroits/F33991">Service Public</Out>).</p>
      </Part>

      <Part id="garder" title="Rester, mais payer moins">
        <p>Résilier n’est pas la seule façon de réduire la facture :</p>
        <ul>
          <li><strong>Retirez les options.</strong> D’après Je Change, le décodeur et l’écran en plus s’arrêtent à tout moment sans frais. Sans eux, l’économie va jusqu’à 15 € par mois aux tarifs de janvier.</li>
          <li><strong>Vérifiez les doublons.</strong> Si votre formule comprend déjà une plateforme de streaming, ne la payez pas une deuxième fois à part.</li>
          <li><strong>Prenez une offre sans engagement</strong> pour la durée d’une compétition ou d’une série, puis arrêtez-la.</li>
        </ul>
        <p>Pour faire le même tri sur tous vos contrats, suivez notre <Link to="/manage-subscriptions">méthode en six étapes</Link>.</p>
      </Part>

      <Questions items={[
        ['Comment résilier Canal+ en ligne ?', 'Dans votre espace client, rubrique « Abonnement », puis « Mes démarches » et « Résilier ». Gardez l’e-mail de confirmation.'],
        ['Peut-on résilier Canal+ à tout moment ?', 'Oui avec une offre sans engagement. Avec un engagement, la résiliation se fait à l’échéance, en envoyant la demande au moins un mois avant.'],
        ['Peut-on résilier Canal+ à cause d’une augmentation ?', 'Vous pouvez refuser le renouvellement au nouveau prix. Si la hausse tombe pendant votre engagement, la presse indique qu’un départ anticipé est prévu : vérifiez les conditions dans votre courrier.'],
        ['Faut-il une lettre recommandée pour résilier Canal+ ?', 'Non, l’espace client suffit dans la plupart des cas. La lettre recommandée est utile en cas de désaccord, ou si vous n’avez pas été prévenu du renouvellement.'],
      ]} />
    </Article>
  )
}
