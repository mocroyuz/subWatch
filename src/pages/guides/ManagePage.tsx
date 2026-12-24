import { Link } from 'react-router-dom'
import { DataTable, Guide, Out, Part } from '../../components/landing/Guide'

/** Intent: someone who wants a method, whatever the tool. The page has to be useful without Banana Sub. */
export function ManagePage() {
  return (
    <Guide path="/manage-subscriptions" updated="2026-12-24"
      title="Gérer ses abonnements : la méthode en 6 étapes | Banana Sub"
      description="Retrouver tous ses abonnements, calculer leur vrai coût, trier, résilier au bon moment et ne plus se laisser surprendre : une méthode simple, avec ou sans outil."
      heading="Gérer ses abonnements en six étapes"
      intro={<p>Pour gérer ses abonnements, il faut d’abord les retrouver tous, puis ramener chaque prix au mois, trier ce qui sert, résilier le reste avant la prochaine échéance et refaire le point régulièrement. Comptez environ une heure la première fois. Un tableur suffit pour commencer.</p>}
      parts={[['retrouver', '1. Les retrouver tous'], ['noter', '2. Noter l’essentiel'], ['calculer', '3. Calculer le vrai coût'], ['trier', '4. Trier'], ['resilier', '5. Résilier au bon moment'], ['tenir', '6. Tenir la liste à jour'], ['erreurs', 'Les erreurs fréquentes'], ['outil', 'Faut-il un outil ?']]}>
      <Part id="retrouver" title="1. Retrouver tous ses abonnements">
        <p>La mémoire ne suffit pas : ce sont justement les abonnements oubliés qui coûtent pour rien. Quatre endroits les révèlent presque tous. Pour aller plus loin, lisez <Link to="/blog/retrouver-abonnements-oublies">comment retrouver tous ses abonnements oubliés</Link>.</p>
        <ul>
          <li><strong>Vos relevés bancaires, sur douze mois.</strong> Trois mois montrent les paiements mensuels, mais un abonnement annuel n’apparaît qu’une fois par an. Pensez à chaque compte et à chaque carte.</li>
          <li><strong>Votre compte Apple.</strong> Sur iPhone : Réglages, votre nom, puis Abonnements (<Out href="https://support.apple.com/fr-fr/HT202039">aide d’Apple</Out>).</li>
          <li><strong>Google Play.</strong> La page Abonnements liste ce qui passe par Google. Attention : désinstaller une application n’arrête pas l’abonnement (<Out href="https://support.google.com/googleplay/answer/7018481?hl=fr">aide de Google</Out>).</li>
          <li><strong>Votre boîte mail.</strong> Cherchez « renouvellement », « facture », « essai gratuit » et « votre abonnement ».</li>
        </ul>
        <p>Regardez aussi les paiements automatiques autorisés dans votre portefeuille en ligne, si vous en utilisez un, et les options ajoutées à votre forfait mobile ou à votre box.</p>
      </Part>

      <Part id="noter" title="2. Noter cinq informations par abonnement">
        <DataTable caption="Les informations à noter pour chaque abonnement" head={['À noter', 'Pourquoi']} rows={[
          ['Le montant réel', 'Celui du relevé, pas le prix affiché en publicité'],
          ['La fréquence', 'Semaine, mois ou année : elle change tout au calcul'],
          ['Le prochain prélèvement', 'C’est la date avant laquelle il faut décider'],
          ['L’engagement et le préavis', 'Ils fixent le moment où vous pouvez partir'],
          ['Qui vous facture', 'Le service, Apple, Google ou un opérateur : la résiliation se fait chez lui'],
        ]} />
      </Part>

      <Part id="calculer" title="3. Calculer le vrai coût mensuel">
        <p>Pour comparer, ramenez tout au mois : divisez un prix annuel par 12 ; multipliez un prix hebdomadaire par 52, puis divisez par 12. Voici un exemple avec des montants fictifs.</p>
        <DataTable caption="Exemple de calcul du coût mensuel, montants fictifs" head={['Abonnement', 'Prix payé', 'Par mois', 'Par an']} rows={[
          ['Vidéo', '14,99 € par mois', '14,99 €', '179,88 €'],
          ['Stockage en ligne', '2,99 € par mois', '2,99 €', '35,88 €'],
          ['Logiciel', '120 € par an', '10,00 €', '120,00 €'],
          ['Presse', '2 € par semaine', '8,67 €', '104,00 €'],
          ['Total', '', '36,65 €', '439,76 €'],
        ]} />
        <p>Regardez surtout la dernière colonne. Un service à 2 € par semaine paraît léger ; il coûte pourtant 104 € par an.</p>
      </Part>

      <Part id="trier" title="4. Trier : garder, réduire, suspendre ou arrêter">
        <p>Prenez chaque ligne et posez-vous une question : si je n’étais pas abonné, est-ce que je m’abonnerais aujourd’hui à ce prix ?</p>
        <ul>
          <li><strong>Garder</strong> ce que vous utilisez chaque semaine.</li>
          <li><strong>Réduire</strong> quand une formule moins chère suffit : avec publicité, à l’année, ou avec moins d’écrans.</li>
          <li><strong>Suspendre</strong> ce qui sert par périodes. Rien n’oblige à payer trois services de vidéo le même mois : on peut les prendre à tour de rôle.</li>
          <li><strong>Arrêter</strong> ce que vous n’avez pas ouvert depuis deux mois.</li>
        </ul>
        <p>En cas de doute, calculez le coût par utilisation : le prix du mois divisé par le nombre de fois où vous vous en êtes servi. Un service à 14,99 € ouvert trois fois revient à 5 € la fois.</p>
      </Part>

      <Part id="resilier" title="5. Résilier au bon moment">
        <p>Agissez quelques jours avant le prochain prélèvement, et vérifiez d’abord si un engagement court encore. En France, deux règles vous aident :</p>
        <ul>
          <li><strong>La résiliation en ligne.</strong> Un contrat conclu sur Internet, ou qui peut l’être, doit pouvoir être résilié en ligne en quelques clics (<Out href="https://www.economie.gouv.fr/dgccrf/actualites/resilier-ses-contrats-conclus-sur-internet-est-desormais-plus-facile">DGCCRF</Out>).</li>
          <li><strong>L’information avant reconduction.</strong> Pour un contrat à reconduction tacite, le professionnel doit vous prévenir par écrit, entre trois mois et un mois avant la date limite pour refuser. S’il ne l’a pas fait, vous pouvez mettre fin au contrat gratuitement (<Out href="https://www.service-public.gouv.fr/particuliers/vosdroits/F33991?lang=fr">Service Public</Out>). Certains contrats, comme les assurances, suivent des règles à part.</li>
        </ul>
        <p>Résiliez auprès de celui qui vous facture. Gardez la confirmation, puis contrôlez votre relevé suivant : un dernier prélèvement peut être normal si la période était déjà entamée. Pour un contrat avec engagement, voyez <Link to="/blog/resilier-salle-de-sport-avant-la-fin">l’exemple des salles de sport</Link>.</p>
        <p className="note">Ces règles sont résumées ici pour vous orienter et ne remplacent pas un conseil juridique. Les pages officielles citées font foi.</p>
      </Part>

      <Part id="tenir" title="6. Tenir la liste à jour">
        <p>Une liste vieille de six mois ne sert plus. Deux habitudes suffisent :</p>
        <ol>
          <li>ajoutez un abonnement le jour où vous le prenez, y compris un essai gratuit, avec sa date de fin ;</li>
          <li>faites le point tous les trois mois, relevé en main, en comparant les montants : une hausse de prix passe facilement inaperçue.</li>
        </ol>
      </Part>

      <Part id="erreurs" title="Les erreurs fréquentes">
        <ul>
          <li>Supprimer l’application en pensant que cela résilie l’abonnement.</li>
          <li>Oublier les paiements annuels, qui sont souvent les plus gros.</li>
          <li>Payer deux fois le même service, par exemple seul et dans une offre groupée.</li>
          <li>Attendre la veille de l’échéance alors qu’un préavis s’applique.</li>
        </ul>
      </Part>

      <Part id="outil" title="Faut-il un outil ?">
        <p>Pas forcément. Pour moins de cinq abonnements qui bougent peu, un tableur et un rappel dans votre agenda font l’affaire. Un outil devient utile quand la liste s’allonge, quand les dates vous échappent ou quand vous voulez comparer les prix sans chercher.</p>
        <p>Banana Sub reprend cette méthode : liste, coût mensuel, calendrier, alertes dans l’application, offres moins chères et guides pour résilier en France. Il ne se connecte pas à votre banque et il est payant. Vous pouvez lire <Link to="/subscription-tracker">ce qu’il fait et ne fait pas</Link>, ou le <Link to="/best-subscription-trackers">comparer à d’autres outils</Link>.</p>
      </Part>
    </Guide>
  )
}
