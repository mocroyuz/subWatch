# Registre des activités de traitement (RGPD art. 30)

Document interne, à tenir à jour. Les champs « à compléter » doivent être remplis par le responsable de traitement.

- Responsable de traitement : à compléter (nom légal, adresse)
- Contact pour les droits des personnes : à compléter (adresse e-mail dédiée)

| Traitement | Personnes | Données | Base légale | Destinataires | Conservation |
|---|---|---|---|---|---|
| Comptes et connexion | Utilisateurs | Nom, e-mail, mot de passe haché, photo facultative | Contrat | Supabase, Google (connexion) | Durée du compte |
| Suivi des abonnements et factures | Utilisateurs | Services, montants, dates, notes | Contrat | Supabase | Durée du compte |
| Import de relevés | Utilisateurs | Date, libellé, montant des opérations | Contrat | Supabase | Durée du compte |
| Partage familial et partage des coûts | Utilisateurs, proches | E-mail d'invitation, prénom, part, mois payés | Contrat, intérêt légitime pour les proches | Supabase | Durée du compte |
| Coût par utilisation | Utilisateurs volontaires | Service, jour, nombre de visites | Consentement | Supabase | Jusqu'à suppression par l'utilisateur ou du compte |
| Radar des hausses | Utilisateurs volontaires | Service, ancien et nouveau prix, mois | Consentement | Supabase ; agrégats (3 comptes minimum) aux utilisateurs | Jusqu'au retrait ou à la suppression du compte |
| Preuve d'acceptation des CGU | Utilisateurs | Version, date | Intérêt légitime (preuve) | Supabase | Durée du compte |
| Résiliation et rétractation | Clients | Nom, e-mail, offre, message | Obligation légale | Supabase | 5 ans (à confirmer) |

Mesures de sécurité : HTTPS, mots de passe hachés, sécurité au niveau des lignes (RLS) sur chaque table.

À traiter : les notifications de résiliation sont conservées après la suppression du compte (preuve). Vérifier la durée avec un juriste.
