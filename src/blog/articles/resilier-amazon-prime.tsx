import { Link } from 'react-router-dom'
import { Article, Nudge } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

const HELP = 'https://www.amazon.fr/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y'

export default function ResilierAmazonPrime() {
  return (
    <Article slug="resilier-amazon-prime"
      lead={<p>Ouvrez la page de votre abonnement Prime sur Amazon, choisissez de l’annuler et suivez les écrans jusqu’à voir une date de fin. Si vous n’avez utilisé aucun avantage pendant la période en cours, Amazon peut vous rembourser en totalité. Dans le cas contraire, un remboursement partiel reste possible.</p>}
      parts={[['etapes', 'Les étapes'], ['remboursement', 'Le remboursement'], ['essai', 'Pendant l’essai gratuit'], ['operateur', 'Prime par un opérateur'], ['calcul', 'Prime vaut-il son prix ?'], ['apres', 'Après la résiliation']]}
      sources={[
        ['Amazon : arrêter votre abonnement à Amazon Prime', HELP],
        ['Amazon : page de présentation de Prime et prix mensuel', 'https://www.amazon.fr/amazonprime?language=fr_FR'],
        ['Amazon : conditions générales de Prime', 'https://www.amazon.fr/gp/help/customer/display.html?nodeId=G2B9L3YR7LR8J4XP'],
        ['LSA : les prix d’Amazon Prime en France', 'https://www.lsa-conso.fr/amazon-augmente-de-40-le-prix-de-son-abonnement-prime-en-france,416531'],
      ]}>
      <Part id="etapes" title="Arrêter Amazon Prime en quatre étapes">
        <ol>
          <li>Connectez-vous sur Amazon.fr et ouvrez <Out href="https://www.amazon.fr/gp/primecentral">la page de votre abonnement Prime</Out>.</li>
          <li>Choisissez l’option qui permet de mettre à jour ou d’annuler l’abonnement.</li>
          <li>Passez les écrans qui proposent de rester, de changer de formule ou de recevoir un rappel.</li>
          <li>Arrêtez-vous seulement quand une <strong>date de fin</strong> s’affiche. Sans elle, rien n’est annulé.</li>
        </ol>
        <p>L’étape 3 est celle où l’on abandonne le plus facilement. Lisez chaque bouton : celui qui est mis en avant n’est pas toujours celui qui résilie.</p>
      </Part>

      <Part id="remboursement" title="Dans quels cas Amazon rembourse">
        <DataTable caption="Remboursement d’Amazon Prime selon votre utilisation" head={['Votre situation', 'Ce que prévoit Amazon']} rows={[
          ['Aucun avantage utilisé depuis le dernier paiement', 'Un remboursement complet est possible'],
          ['Quelques avantages utilisés', 'Un remboursement partiel est possible, sous conditions'],
          ['Abonné depuis moins de 14 jours', 'Vous disposez du droit de rétractation prévu par la loi'],
        ]} />
        <p>Une livraison rapide ou un film sur Prime Video compte comme un avantage utilisé. La réponse s’affiche pendant la résiliation (<Out href={HELP}>aide d’Amazon</Out>) : regardez le montant proposé avant de confirmer.</p>
        <p>Vous venez de voir passer un renouvellement annuel que vous ne vouliez pas ? Agissez le jour même, avant la prochaine commande.</p>
      </Part>

      <Part id="essai" title="Annuler pendant l’essai gratuit">
        <p>L’essai dure 30 jours, puis devient un abonnement payant sans autre question. Annulez dès que votre décision est prise : la procédure est la même. L’écran de confirmation indique jusqu’à quand vous gardez les avantages.</p>
        <Nudge title="Notez la fin de l’essai le jour où vous le commencez">Ajoutez l’essai dans Banana Sub avec sa date de fin. Une alerte s’affiche dans l’application à partir de trois jours avant le premier paiement.</Nudge>
      </Part>

      <Part id="operateur" title="Prime passe par votre opérateur ?">
        <p>Certains opérateurs mobiles ou Internet vendent Prime en option. Dans ce cas, Amazon ne peut pas toujours arrêter le paiement. Regardez qui vous facture : si la ligne se trouve sur votre facture mobile ou de box, retirez l’option dans l’espace client de l’opérateur.</p>
      </Part>

      <Part id="calcul" title="Avant de partir : Prime vaut-il encore son prix ?">
        <p>Prime coûte 6,99 € par mois ou 69,90 € par an. Payé au mois, il revient à 83,88 € sur l’année, soit 13,98 € de plus que la formule annuelle. L’annuel devient plus intéressant après dix mois.</p>
        <p>Comptez ensuite vos commandes de l’année passée, puis divisez le prix par ce nombre :</p>
        <DataTable caption="Coût de Prime par commande, formule annuelle" head={['Commandes par an', 'Coût de Prime par commande']} rows={[['6', '11,65 €'], ['12', '5,83 €'], ['24', '2,91 €'], ['48', '1,46 €']]} />
        <p>Si vous ne regardez pas Prime Video, comparez ce coût avec les frais de livraison que vous auriez payés. Attendre d’avoir un panier plus gros peut suffire à se passer de l’abonnement.</p>
        <p>Vous n’en avez besoin que pour les fêtes ou une période de soldes ? Prenez un seul mois et annulez-le le jour même.</p>
      </Part>

      <Part id="apres" title="Après la résiliation">
        <ul>
          <li>Votre compte Amazon, vos commandes et vos listes restent en place. Seuls les avantages Prime s’arrêtent.</li>
          <li>Les chaînes ajoutées à Prime Video peuvent être des abonnements à part. Vérifiez-les une par une.</li>
          <li>Contrôlez votre relevé suivant. Une ligne au nom d’Amazon vient peut-être d’un autre service, comme Audible.</li>
        </ul>
        <p>Si un débit continue sans explication, lisez <Link to="/blog/prelevement-inconnu">que faire face à un prélèvement inconnu</Link>.</p>
      </Part>
    </Article>
  )
}
