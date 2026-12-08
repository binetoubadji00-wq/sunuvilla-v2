# Project memory

## Product intent & audience

- Application de gestion de locations/propriétés « SunuVilla » (Vite + React, backend Supabase : tables + Edge Functions).
- Domaines de données : logements, réservations (nuitées et passe-temps), électricité, ménage, profils utilisateurs, abonnements.
- Compte patron **768332964** : administrateur à vie, accès gratuit, jamais expiré. L'ancien compte 771249672 a été supprimé (base + code) ; 768332964 est désormais le seul numéro patron partout (déclencheur SQL, WhatsApp d'assistance, paiement). Connexion via le numéro.
- Historique des numéros : 771249672 → 764066240 (compte disparu de `auth.users`, supprimé) → retour 771249672 → **768332964 (actuel)**.
- Les autres comptes gérants sont en période d'essai gratuit de 14 jours.
- UI en français. Récapitulatif de réservation et preuve de paiement envoyés via WhatsApp ; calendrier de réservations existant.
- Abonnement mensuel : tarif centralisé dans une constante unique partagée, actuellement **10 000 FCFA**, affiché sur la page d'abonnement et injecté dans les messages WhatsApp.
- Utilisée sur mobile par des gérants : saisie de photos de pièces d'identité (recto/verso) lors des réservations, accès caméra depuis le formulaire.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Écrans d'attente : état d'erreur explicite avec actions (« Réessayer », « Se déconnecter ») plutôt qu'un spinner infini — pattern pour les chargements bloquants.
- Espace patron : protégé par un écran de verrouillage PIN ; première ouverture = choix du code, ensuite vérification à chaque accès. Feuille (sheet) modale dans les Paramètres pour modifier le PIN (ancien code exigé). Le tableau de bord Patron n'affiche aucun tarif d'abonnement.
- Page de paiement : **Wave uniquement** (Orange Money retiré à la demande), numéro **76 833 29 64** à copier, puis bouton d'envoi de preuve par WhatsApp.
- Formulaires simplifiés : priorité à la saisie libre, pas de calcul/préremplissage automatique des tarifs côté client.
- Photo d'identité : deux boutons par zone (recto/verso) — « Prendre en photo » (`capture="environment"`, caméra arrière) et « Choisir dans la galerie », entrées séparées.
- Icônes PWA : maison blanche sur fond vert — premier élément d'identité visuelle.

## Decisions, constraints & rationale

- Source files flat in `src` (no real `lib/`, `components/`, `screens/` subfolders). Imports use alias subpaths (`@/lib/...`, `@/components/...`, `@/screens/...`), resolved via alias mappings in vite + tsconfig. `@` points to `src` — keep these aliases working when adding files.
- Don't place Deno/Edge Function files under `src` — they live in `supabase/functions/` (e.g. `reset-user-password`), protected by session verification.
- Fichiers statiques (manifest.json, sw.js, icônes) dans `public/` — PWA installable depuis Chrome.
- Migrations Supabase appliquées manuellement dans l'ordre ; vérifier si de nouvelles migrations doivent être rejouées.
- Flux post-connexion : dépend d'une ligne `profiles` existante ; une lecture échouée/vide doit lever une erreur visible, jamais boucler sur le spinner.
- Sécurité réservations : suppression/annulation exige un PIN patron à 4 chiffres, vérifié côté serveur (SQL), stocké chiffré. Sécurité espace patron : PIN à 4 chiffres obligatoire — le PIN était initialement en dur dans le code (« 1234 », faille corrigée), désormais vérifié côté serveur, stocké chiffré, choisi à la première ouverture, modifiable depuis les Paramètres (ancien code exigé).
- Création directe de comptes en base : insertion dans `auth.users` nécessite la colonne `provider` (sinon le bloc SQL échoue et annule tout, y compris le profil). Créer aussi explicitement le profil — le trigger ne le crée pas toujours automatiquement ; vérifier les deux après création. La création du compte 768332964 a fonctionné selon l'utilisateur.
- Le compte patron n'est ni supprimable ni expirable : droits admin à vie. Le déclencheur SQL reconnaît le patron via 768332964.
- Formulaire logement : nom du bien + type (villa/studio/appartement/chambre), quartier, chambres, capacité, équipements optionnels. Aucun champ de prix fixe, pas de choix « Nuitée / Passe-temps » sur la fiche logement.
- Formulaire réservation : montant saisi librement ; choix « Nuitée / Passe-temps » affiché uniquement si le gérant a activé les passe-temps à l'inscription, sinon nuitée par défaut. Type de séjour choisi à chaque réservation, indépendamment du logement.
- Tarif d'abonnement : mettre à jour la constante unique centralisée (jamais de valeurs en dur éparpillées) ; les placeholders de réservation (5 000, etc.) sont des exemples de saisie sans rapport.
- Paiements : Wave est l'unique moyen de paiement accepté — ne pas réintroduire Orange Money.
- Aucun mot de passe en clair dans le code (Supabase gère le chiffrement) ; ne pas en stocker. Pas de PIN en dur dans le code.

## Open questions & assumptions

- Assumption : le layout plat de `src` avec alias `@` est la convention à maintenir.
- Assumption : le numéro patron est désormais stable sur 768332964 après trois bascules.
- Inconnu : cause de la disparition du compte 764066240 de `auth.users` — surveiller une possible persistance défaillante côté base ; re-tester la connexion du compte 768332964 à chaque session.
- Inconnu : identité de marque, design system, préférences visuelles au-delà des icônes PWA (vert/blanc).
- Non testé en conditions réelles : choix/modification du PIN côté espace patron (nouveau flux de verrouillage).
- Non testé sur appareil réel : ouverture caméra arrière via `capture="environment"` et installation PWA depuis Chrome.
- À confirmer : gestion de fin d'essai de 14 jours et facturation des abonnements.
- À faire : vérifier que l'utilisateur a défini son PIN patron à la première ouverture de l'espace admin.