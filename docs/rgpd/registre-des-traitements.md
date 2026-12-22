# Registre des activités de traitement (RGPD art. 30)

Document interne à tenir à jour. Les champs « à compléter » doivent être remplis par le responsable de traitement avant lancement. Ce registre décrit les fonctionnalités effectivement présentes dans le dépôt ; vérifier les pratiques de production à chaque évolution.

- Responsable de traitement : à compléter (identité légale réelle et adresse)
- Contact pour les droits des personnes : à compléter (adresse e-mail dédiée)
- Site : https://subwatch.onrender.com
- Hébergement web : Render, service déployé dans la région Ohio (États-Unis)
- Base de données / authentification / stockage : Supabase, projet en eu-west-3 (Paris)

| Traitement | Personnes | Données | Base légale à valider | Destinataires | Conservation |
|---|---|---|---|---|---|
| Comptes et connexion | Utilisateurs | Nom, e-mail, identifiant, mot de passe géré par Supabase Auth, photo facultative | Contrat | Supabase ; Google si connexion Google choisie ; Render pour l’hébergement et les journaux techniques | Durée du compte ; journaux selon la configuration du prestataire |
| Profil et photo | Utilisateurs | Prénom/nom, e-mail, chemin de photo | Contrat | Supabase Storage (bucket privé) | Jusqu’à suppression ou remplacement ; URL signée 24 h |
| Suivi des abonnements | Utilisateurs | Services, montants, devises, fréquences, dates, notes | Contrat | Supabase ; Render pour le service web | Durée du compte |
| Historique des prix et alertes | Utilisateurs | Prix, dates, alertes et statut de lecture | Contrat | Supabase ; Render pour les journaux d’hébergement | Durée du compte |
| Import de relevés | Utilisateurs | Date, libellé, montant, devise et empreinte de transaction importée | Contrat ; préciser la nécessité des champs | Supabase | Durée du compte ou suppression par l’utilisateur |
| Partage familial et partage des coûts | Utilisateurs, proches | E-mail d’invitation, prénom/nom, parts, mois payés | Contrat pour l’utilisateur ; base à vérifier pour les proches | Supabase | Durée du compte / partage |
| Coût par utilisation (extension facultative) | Utilisateurs volontaires | Service, jour, nombre de visites ; pas de contenu de page | Consentement après autorisation explicite des permissions du navigateur | Stockage local du navigateur, puis Supabase si l’utilisateur confirme l’import | 40 jours dans l’extension ; suppression possible en désactivant le suivi |
| Radar des hausses | Utilisateurs volontaires | Service, ancien/nouveau prix, devise, fréquence, mois d’effet | Consentement explicite | Supabase ; résultats affichés uniquement à partir d’au moins 3 comptes distincts | Jusqu’au retrait ou à la suppression du compte |
| Preuve d’acceptation des CGU | Utilisateurs | Version acceptée, date/heure | Intérêt légitime (preuve), à confirmer | Supabase | Durée à définir avec le responsable et conseil juridique |
| Résiliation et rétractation | Clients | Nom, e-mail, offre, type de demande, détails, date et référence | Obligation légale / contrat, à valider | Supabase ; Render pour l’application et journaux | Durée à définir ; les formulaires enregistrent la demande mais ne sont pas encore reliés à une boîte de traitement |
| Paiement d’abonnements Banana Sub | Clients | Données de commande et références de facture | Non actif actuellement | Stripe non connecté | À documenter avant l’activation des paiements |

Mesures techniques actuellement observées : HTTPS, mots de passe gérés par Supabase Auth, RLS sur les tables applicatives, bucket d’avatars privé avec accès signé, permissions d’extension facultatives. Vérifier régulièrement les règles RLS, les journaux et les accès des prestataires.

## Actions restantes

- Confirmer l’identité et les coordonnées réelles du responsable de traitement.
- Définir les durées précises de conservation et les procédures de suppression/archivage.
- Décrire et valider le processus réel de réception et de traitement des demandes de droits, de résiliation et de rétractation.
- Vérifier les DPA et les transferts internationaux dans `sous-traitants.md`.
