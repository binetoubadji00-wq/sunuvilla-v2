# Project memory

## Product intent & audience

- Application de gestion de locations/propriétés « SunuVilla » (Vite + React, backend Supabase : tables + Edge Functions).
- Domaines de données : logements, réservations (nuitées et passe-temps), électricité, ménage, profils utilisateurs, abonnements.
- Compte patron **771249672** : administrateur à vie, accès gratuit, jamais expiré. Connexion via le numéro (ou `771249672@sunuvilla.sn`). Mot de passe `Sunu9Villa9` (temporaire, à faire changer par l'utilisateur — pas d'écran « changer mot de passe » dans l'app pour l'instant).
- Historique des numéros : configuré d'abord sur 771249672, basculé sur 764066240, puis **revenu à 771249672** partout (config app + déclencheur SQL) à la demande de l'utilisateur. 771249672 est aussi le numéro Wave / Orange Money / WhatsApp d'assistance.
- Incident notable : le compte patron 764066240 créé en base a **disparu de `auth.users` entre-temps** alors que son profil existait encore — cause de l'échec de connexion. L'ancien compte a été supprimé ; seul 771249672 existe désormais (auth + profil admin « actif à vie », email confirmé automatiquement pour permettre connexion immédiate).
- Les autres comptes gérants sont en période d'essai gratuit de 14 jours.
- UI en français. Récapitulatif de réservation envoyé via WhatsApp ; calendrier de réservations existant.
- Abonnement mensuel : tarif centralisé dans une constante unique partagée par tous les écrans, actuellement **10 000 FCFA**. Affiché sur la page d'abonnement et injecté dans les messages WhatsApp de preuve de paiement ; numéros Wave / Orange Money affichés sur l'écran de paiement.
- Utilisée sur mobile par des gérants : saisie de photos de pièces d'identité (recto/verso) lors des réservations, accès caméra depuis le formulaire.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Écrans d'attente : état d'erreur explicite avec actions (« Réessayer », « Se déconnecter ») plutôt qu'un spinner infini — pattern pour les chargements bloquants.
- Suppression/annulation de réservation : bouton avec icône cadenas déclenchant une demande de PIN à 4 chiffres à chaque action.
- Espace patron : section « Paramètres » dans le tableau de bord, feuille (sheet) modale pour modifier le PIN (ancien code exigé). Le tableau de bord Patron n'affiche aucun tarif d'abonnement.
- Première annulation sans PIN défini : proposer de choisir le code à ce moment.
- Formulaires simplifiés : priorité à la saisie libre, pas de calcul/préremplissage automatique des tarifs côté client.
- Photo d'identité : deux boutons par zone (recto/verso) — « Prendre en photo » (`capture="environment"`, caméra arrière) et « Choisir dans la galerie », entrées séparées.
- Icônes PWA : maison blanche sur fond vert — premier élément d'identité visuelle.

## Decisions, constraints & rationale

- Source files flat in `src` (no real `lib/`, `components/`, `screens/` subfolders). Imports use alias subpaths (`@/lib/...`, `@/components/...`, `@/screens/...`), resolved via alias mappings in vite + tsconfig. `@` points to `src` — keep these aliases working when adding files.
- Don't place Deno/Edge Function files under `src` — they live in `supabase/functions/` (e.g. `reset-user-password`), protected by session verification.
- Fichiers statiques (manifest.json, sw.js, icônes) dans `public/` — PWA installable depuis Chrome.
- Migrations Supabase (11 scripts) appliquées manuellement dans l'ordre ; vérifier si de nouvelles migrations doivent être rejouées.
- Flux post-connexion : dépend d'une ligne `profiles` existante ; une lecture échouée/vide doit lever une erreur visible, jamais boucler sur le spinner.
- Sécurité réservations : suppression/annulation exige un PIN patron à 4 chiffres, vérifié côté serveur (SQL), stocké chiffré. Fonction SQL sécurisée de changement de PIN (exige l'ancien code), modifiable depuis l'espace patron uniquement.
- Création directe du compte patron en base : insertion dans `auth.users` nécessite la colonne `provider` (sinon le bloc SQL échoue et annule tout, y compris le profil). Créer aussi explicitement le profil — le trigger ne le crée pas toujours automatiquement ; vérifier les deux après création.
- Le compte patron n'est ni supprimable ni expirable : droits admin à vie. Le déclencheur SQL reconnaît le patron via 771249672.
- Formulaire logement : nom du bien + type (villa/studio/appartement/chambre), quartier, chambres, capacité, équipements optionnels. Aucun champ de prix fixe, pas de choix « Nuitée / Passe-temps » sur la fiche logement.
- Formulaire réservation : montant saisi librement ; choix « Nuitée / Passe-temps » affiché uniquement si le gérant a activé les passe-temps à l'inscription, sinon nuitée par défaut. Type de séjour choisi à chaque réservation, indépendamment du logement.
- Tarif d'abonnement : mettre à jour la constante unique centralisée (jamais de valeurs en dur éparpillées) ; les placeholders de réservation (5 000, etc.) sont des exemples de saisie sans rapport.
- Aucun mot de passe en clair dans le code (Supabase gère le chiffrement) ; ne pas en stocker.

## Open questions & assumptions

- Assumption : le layout plat de `src` avec alias `@` est la convention à maintenir.
- Assumption : le numéro patron est désormais stable sur 771249672 après deux bascules.
- Inconnu : cause de la disparition du compte 764066240 de `auth.users` — surveiller une possible persistance défaillante côté base ; re-tester la connexion du compte 771249672 à chaque session.
- Inconnu : identité de marque, design system, préférences visuelles au-delà des icônes PWA (vert/blanc).
- Non testé en conditions réelles : la fonction de modification du PIN côté espace patron.
- Non testé sur appareil réel : ouverture caméra arrière via `capture="environment"` et installation PWA depuis Chrome.
- À confirmer : gestion de fin d'essai de 14 jours et facturation des abonnements.
- À faire : l'utilisateur devrait changer le mot de passe temporaire du compte patron ; envisager un écran « changer mon mot de passe » dans l'app.