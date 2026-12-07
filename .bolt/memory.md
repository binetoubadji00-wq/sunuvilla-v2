# Project memory

## Product intent & audience

- Application de gestion de locations/propriétés « SunuVilla » (Vite + React, backend Supabase : tables + Edge Functions).
- Domaines de données : logements, réservations (nuitées et passe-temps), électricité, ménage, profils utilisateurs, abonnements.
- Compte patron **764066240** : administrateur à vie, accès gratuit, jamais expiré. Connexion via le numéro (ou `764066240@sunuvilla.sn`). Mot de passe initial créé en base : `SunuVilla764` (temporaire, à faire changer par l'utilisateur — changable uniquement via Supabase pour l'instant, pas d'écran « changer mot de passe » dans l'app).
- Historique : la config applicative pointait vers 771249672 (numéro Wave / Orange Money / WhatsApp d'assistance aussi) ; alignée depuis sur 764066240. Le déclencheur SQL côté base reconnaît le patron via 764066240.
- Les autres comptes gérants sont en période d'essai gratuit de 14 jours.
- UI en français. Récapitulatif de réservation envoyé via WhatsApp ; calendrier de réservations existant.
- Abonnement mensuel : tarif centralisé dans une constante unique partagée par tous les écrans, actuellement **10 000 FCFA** (anciennement 5 000). Affiché sur la page d'abonnement et injecté dans les messages WhatsApp de preuve de paiement ; numéros Wave / Orange Money affichés sur l'écran de paiement.
- Utilisée sur mobile par des gérants : saisie de photos de pièces d'identité (recto/verso) lors des réservations, accès caméra directement depuis le formulaire.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Écrans d'attente : état d'erreur explicite avec actions (« Réessayer », « Se déconnecter ») plutôt qu'un spinner infini — pattern pour les chargements bloquants.
- Suppression/annulation de réservation : bouton avec icône cadenas déclenchant une demande de PIN à 4 chiffres à chaque action.
- Espace patron : section « Paramètres » au sein du tableau de bord, avec feuille (sheet) modale pour modifier le PIN (ancien code exigé). Le tableau de bord Patron n'affiche aucun tarif d'abonnement.
- Première annulation sans PIN défini : proposer de choisir le code à ce moment.
- Formulaires simplifiés : priorité à la saisie libre, pas de calcul/préremplissage automatique des tarifs côté client.
- Formulaire réservation, photo d'identité : deux boutons dédiés par zone (recto/verso) — « Prendre en photo » (input `capture="environment"`, caméra arrière) et « Choisir dans la galerie » (input simple), entrées séparées plutôt qu'un champ unique.
- Icônes PWA : maison blanche sur fond vert — premier élément d'identité visuelle.

## Decisions, constraints & rationale

- Source files flat in `src` (no real `lib/`, `components/`, `screens/` subfolders). Imports use alias subpaths (`@/lib/...`, `@/components/...`, `@/screens/...`); resolved via alias mappings in vite + tsconfig. `@` points to `src` — keep these aliases working when adding files.
- Don't place Deno/Edge Function files under `src` — they live in `supabase/functions/` (e.g. `reset-user-password`), protected by session verification.
- Fichiers statiques (manifest.json, sw.js, icônes) dans `public/` — pas dans `src/`. PWA (manifest « SunuVilla », service worker, icônes) installable depuis Chrome.
- Migrations Supabase (11 scripts) appliquées manuellement dans l'ordre ; vérifier à l'avenir si de nouvelles migrations doivent être rejouées.
- Flux post-connexion : dépend d'une ligne `profiles` existante ; une lecture échouée/vide doit lever une erreur visible, jamais boucler sur le spinner.
- Sécurité réservations : suppression/annulation par un gérant exige un code PIN patron à 4 chiffres, vérifié côté serveur (SQL). PIN stocké chiffré, jamais en clair. Fonction SQL sécurisée de changement de PIN (exige l'ancien code), modifiable depuis l'espace patron uniquement.
- Création directe du compte patron en base : insertion dans la table auth users nécessite la colonne `provider` (sinon le bloc SQL échoue et annule tout, y compris le profil). Le compte patron a été créé directement en base (auth + profil admin + statut abonnement « actif à vie »).
- Le compte patron n'est pas supprimable ni expirable : droits admin à vie.
- Formulaire logement : ne saisir que le nom du bien (+ type villa/studio/appartement/chambre, quartier, chambres, capacité, équipements optionnels). Aucun champ de prix fixe, plus de choix « Nuitée / Passe-temps / Les deux » sur la fiche logement.
- Formulaire réservation : montant saisi librement ; choix « Nuitée / Passe-temps » affiché uniquement si le gérant a activé les passe-temps à l'inscription, sinon nuitée par défaut. Le type de séjour est choisi à chaque réservation, indépendamment du logement.
- Tarif d'abonnement : mettre à jour la constante unique centralisée (jamais de valeurs en dur éparpillées) ; les placeholders de réservation (5 000, etc.) sont des exemples de saisie sans rapport avec l'abonnement.
- Aucun mot de passe en clair dans le code (Supabase gère le chiffrement) ; ne pas en stocker.

## Open questions & assumptions

- Assumption : le layout plat de `src` avec alias `@` est la convention à maintenir.
- Inconnu : identité de marque, design system, préférences visuelles au-delà des icônes PWA (vert/blanc).
- Non testé en conditions réelles : la fonction de modification du PIN côté espace patron (base + affichage vérifiés, compilation OK).
- Non testé sur appareil réel : ouverture caméra arrière via `capture="environment"` et installation PWA depuis Chrome.
- À confirmer : gestion de fin d'essai de 14 jours et facturation des abonnements.
- À faire : l'utilisateur devrait changer le mot de passe temporaire du compte patron ; envisager un écran « changer mon mot de passe » dans l'app.