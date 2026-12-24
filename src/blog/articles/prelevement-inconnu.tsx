import { Link } from 'react-router-dom'
import { Article, Questions, Solution } from '../Article'
import { DataTable, Out, Part } from '../../components/landing/Guide'

export default function PrelevementInconnu() {
  return (
    <Article slug="prelevement-inconnu"
      lead={<p>Commencez par chercher le montant exact dans vos e-mails, puis dans vos achats Apple, Google et PayPal : un abonnement oublié explique beaucoup de ces lignes. Si rien ne correspond, contactez votre banque sans attendre. Un prélèvement se conteste pendant 8 semaines sans avoir à se justifier, et pendant 13 mois si vous ne l’aviez jamais autorisé.</p>}
      pitch="Importez votre relevé : les paiements qui reviennent sont repérés pour vous."
      parts={[['lire', '1. Lire la ligne'], ['solution', 'Avec Banana Sub'], ['chercher', '2. Chercher le montant'], ['apple', 'Le cas des 9,99 € d’Apple'], ['trancher', '3. Oubli ou fraude ?'], ['rembourser', '4. Se faire rembourser'], ['bloquer', '5. Bloquer la suite'], ['erreurs', 'Les erreurs à éviter'], ['questions', 'Questions fréquentes']]}
      sources={[
        ['Banque de France : questions fréquentes sur le prélèvement SEPA', 'https://www.banque-france.fr/fr/foire-aux-questions-le-prelevement-sepa'],
        ['DGCCRF : s’opposer à un prélèvement indu', 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/prelevements-bancaires-comment-vous-opposer-des-prelevements-indus'],
        ['Service Public : fraude à la carte bancaire', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35460/0_0_0'],
        ['Apple : comprendre les frais apple.com/bill', 'https://support.apple.com/fr-fr/120164'],
        ['Apple : consulter l’historique de vos achats', 'https://support.apple.com/fr-fr/118212'],
        ['PayPal : signaler une transaction non autorisée', 'https://www.paypal.com/fr/cshelp/article/comment-signaler-une-transaction-ou-une-activit%C3%A9-de-compte-non-autoris%C3%A9e%C2%A0-help136'],
      ]}>
      <Part id="lire" title="1. Lisez bien la ligne du relevé">
        <p>Le nom affiché n’est pas toujours celui que vous connaissez. Il peut s’agir de la société qui édite l’application, de sa maison mère ou du service de paiement qu’elle utilise. Notez trois choses avant de chercher : le montant au centime près, la date, et la mention « prélèvement » ou « carte ». Cette dernière change vos droits, comme on le verra plus bas.</p>
        <p>Regardez aussi les mois précédents. Une somme qui revient à la même date, ou une fois par an, ressemble à un abonnement.</p>
      </Part>

      <Solution title="Avec Banana Sub, repérez-le dans votre relevé" limit="Banana Sub repère les paiements qui se répètent. Un débit unique se vérifie avec votre banque. Service payant." steps={[
        <><strong>Téléchargez votre relevé</strong> sur le site de votre banque, au format CSV, OFX ou QFX. Prenez au moins deux ou trois mois.</>,
        <><strong>Importez-le dans Banana Sub.</strong> Le fichier est lu dans votre navigateur, sans connexion à votre banque.</>,
        <><strong>Regardez « Les paiements qui reviennent ».</strong> Vous voyez le nom, le montant et le rythme, puis vous suivez l’abonnement ou vous le résiliez.</>,
      ]} />


      <Part id="chercher" title="2. Cherchez le montant, pas le nom">
        <p>Le montant est votre meilleur indice, car il figure sur le reçu. Cherchez-le dans cet ordre :</p>
        <ol>
          <li><strong>Vos e-mails.</strong> Tapez le montant avec une virgule, puis avec un point : « 9,99 » et « 9.99 ». Essayez aussi vos anciennes adresses.</li>
          <li><strong>Vos achats Apple.</strong> Sur <Out href="https://reportaproblem.apple.com">reportaproblem.apple.com</Out>, le champ de recherche accepte un montant.</li>
          <li><strong>Google Play.</strong> Ouvrez votre profil, puis « Paiements et abonnements ».</li>
          <li><strong>PayPal.</strong> Dans les paramètres, la partie « Paiements » liste les paiements automatiques.</li>
          <li><strong>Vos proches.</strong> Un conjoint ou un enfant a peut-être utilisé votre carte.</li>
        </ol>
      </Part>

      <Part id="apple" title="Apple vous prélève 9,99 €, sans abonnement visible">
        <p>Ce cas revient souvent sur les forums. Quand la liste d’abonnements de votre iPhone est vide, deux explications sont fréquentes :</p>
        <ul>
          <li><strong>Un autre compte Apple.</strong> L’abonnement a été pris avec une ancienne adresse. Cherchez « facture d’Apple » dans toutes vos boîtes mail : le reçu indique le compte utilisé.</li>
          <li><strong>Le partage familial.</strong> Le responsable de la famille peut payer les achats des autres membres. Sur la page d’Apple, touchez le bouton du compte pour afficher leurs achats.</li>
        </ul>
        <p>Vous avez trouvé l’achat ? La même page permet de demander un remboursement.</p>
      </Part>

      <Part id="trancher" title="3. Abonnement oublié ou fraude ?">
        <p>Si vous retrouvez le service, ce n’est pas une fraude, même si vous n’en vouliez plus. Résiliez-le d’abord, puis demandez un geste au vendeur : certains remboursent le dernier mois quand le service n’a pas servi.</p>
        <p>Si aucune recherche ne donne de résultat, ou si vous n’avez jamais donné vos coordonnées à cette société, traitez la ligne comme un paiement non autorisé.</p>
      </Part>

      <Part id="rembourser" title="4. Faites-vous rembourser dans les délais">
        <DataTable caption="Délais pour contester un débit" head={['Votre situation', 'Délai pour agir', 'Ce que fait la banque']} rows={[
          ['Prélèvement que vous aviez autorisé', '8 semaines après le débit', 'Elle rembourse sous 10 jours ouvrables, sans vous demander de raison'],
          ['Prélèvement jamais autorisé', '13 mois après le débit', 'Elle rembourse au plus tard le jour ouvrable suivant'],
          ['Paiement par carte frauduleux', '13 mois après le débit', 'Elle rembourse, sauf négligence grave qu’elle doit prouver'],
        ]} />
        <p>Le délai tombe à 70 jours quand la banque du bénéficiaire est hors de l’Espace économique européen. La demande se fait en ligne, au guichet ou par courrier. Gardez-en une trace.</p>
        <p className="note"><strong>Être remboursé n’annule pas le contrat.</strong> Si vous aviez bien souscrit, vous restez redevable de la somme et le vendeur peut la réclamer. Résiliez en parallèle.</p>
      </Part>

      <Part id="bloquer" title="5. Empêchez le prochain débit">
        <p>Pour un prélèvement, votre banque doit accepter de bloquer un créancier précis, ou de n’autoriser que ceux que vous choisissez. Pour une carte dont le numéro circule, faites opposition : une nouvelle carte coupe l’accès.</p>
        <p>Vérifiez ensuite vos deux relevés suivants. Si la ligne revient, relancez la banque avec la preuve de votre première demande.</p>
      </Part>

      <Part id="erreurs" title="Les erreurs à éviter">
        <ul>
          <li><strong>Appeler un numéro trouvé au hasard.</strong> De faux services client visent les personnes qui cherchent le nom d’un prélèvement. Passez par le site officiel du vendeur ou par votre banque.</li>
          <li><strong>Attendre pour voir.</strong> Une petite somme inconnue peut servir de test avant une plus grosse.</li>
          <li><strong>Faire opposition sans résilier.</strong> Le contrat continue, et les relances aussi.</li>
        </ul>
        <p>Une ligne vous a surpris ? Il y en a peut-être d’autres. Voici <Link to="/blog/retrouver-abonnements-oublies">comment retrouver tous vos abonnements oubliés</Link>.</p>
      </Part>

      <Questions items={[
        ['Comment savoir d’où vient un prélèvement ?', 'Cherchez son montant exact dans vos e-mails, puis dans vos achats Apple, Google et PayPal. Si vous ne trouvez rien, demandez à votre banque le nom complet du créancier et la référence du mandat.'],
        ['Peut-on me prélever sans mon accord ?', 'Non. Un prélèvement demande votre autorisation. Sans elle, vous avez 13 mois pour le contester et la banque doit vous rembourser.'],
        ['Puis-je me faire rembourser un prélèvement que j’avais accepté ?', 'Oui, pendant 8 semaines et sans donner de raison. Mais si vous deviez vraiment cette somme, le vendeur peut encore vous la réclamer.'],
        ['Faut-il faire opposition à un prélèvement inconnu ?', 'Pour un prélèvement, demandez à votre banque de bloquer ce créancier. Pour un paiement par carte frauduleux, faites opposition à la carte.'],
      ]} />
    </Article>
  )
}
