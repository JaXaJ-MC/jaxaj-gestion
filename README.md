# Gestion JaXaJ MC

Interface web de l'outil de gestion du club, pensée d'abord pour le smartphone (accueil des événements) et utilisable sur ordinateur. Elle rassemblera peu à peu les écrans de toutes les applications du club ; pour l'instant, les membres. Les règles métier (cotisations, tarifs, droits) sont documentées dans `jaxaj-membres/docs/` ; ici, ce que fait l'interface.

## Écrans

- **Connexion** avec un compte de l'appli comptes (`jaxaj-comptes`).
- **Liste** : toutes les personnes visibles, avec l'état de la cotisation du mois (flèches pour un mois passé, « Payé en <mois> »). Une barre de recherche à pastilles : le texte cherche dans le nom, le prénom et le surnom (sans accents ni majuscules, surligné) ; les pastilles filtrent par type de fiche, sous-type, « descend de » (toute la descendance d'un club ou d'une association dans l'arbre), groupe (une alliance), état, association, niveau ou rôle. Un menu « Trier par ». Les fiches incomplètes portent un anneau de complétude, les fiches « partis ou dissous » sont à part.
- **Fiche** : pour un club ou une association, son sous-type, de qui elle dépend et ce qui dépend d'elle ; pour une personne, sa famille (liens vers un membre) ; coordonnées (si le droit de voir le détail), temps de full patch et anniversaire, adhésions (changer de niveau, clore, corriger les dates et l'exemption), rôles (attribuer, fin de mandat, corriger), cotisations regroupées par année avec le dû, le réglé et le reste, accès du jour, compte de connexion.
- **Création et modification d'une fiche** : type (personne, artiste ou groupe, club ou association), statut « nous a quittés » / « n'existe plus », avertissement si une fiche porte déjà ce nom ; nouvelle adhésion, avec les catégories de l'association choisie.
- **Compte de connexion** : « Transformer en compte », « Modifier les droits », « Désactiver ».
- **Organisations**, **Tarifs**, **Groupes** et **Doublons** (administration) : de qui dépendent la mère, les chapitres et Productions (elles n'ont pas de fiche) ;  saisie des tarifs par catégorie, association et type de fiche ; groupes (alliances) de clubs avec leurs membres et leurs dates ; fusion des fiches en double.

## La barre de recherche

Les pastilles d'un même type s'ajoutent (OU), les types se combinent (ET) : « Béarn, Euskadi, Full patch, Observateur » donne les full patch et observateurs des deux chapitres, sur une même adhésion du mois. Un rôle avec une association veut dire « ce rôle dans cette association ». Les pastilles, le texte, le tri et le mois restent dans l'adresse de la page, qui se partage ou se met en favori ; le filtre est un confort, pas un contrôle d'accès (voir ci-dessous). Code : `src/filtres.ts` (règle de filtrage), `src/pages/Recherche.tsx`.

Tri par défaut : le bureau (président, vice-président, trésorier… selon le rôle le plus élevé tenu), puis les niveaux dans l'ordre des catégories (full patch d'abord), puis les fiches sans adhésion en cours ; alphabétique dans chaque groupe. En recherche, la pertinence passe d'abord : un nom, prénom ou surnom qui commence par le mot cherché avant une correspondance au milieu. Autres tris : nom, surnom, ancienneté full patch, fiches à compléter, dernière cotisation. Code : `src/tri.ts`.

## Temps de full patch

Calculé dans `src/fullPatch.ts` d'après les adhésions de catégorie full patch, toutes associations confondues. Celles qui se suivent ou se recouvrent sont fusionnées (un passage de la mère à un chapitre ne coupe pas le compteur) ; une interruption s'additionne. Le premier passage donne l'anniversaire, rappelé dans la liste le mois où il tombe.

## Droits : ce que l'interface masque, et ce qu'elle ne garantit pas

Chaque bouton d'écriture suit la capacité qui lui correspond (`peut('inscription' | 'historique' | 'tresorerie', association)` dans `src/api/client.ts`) : nouvelle fiche et adhésion pour l'inscription, corrections, rôles et calcul pour l'historique, « Payé » pour la trésorerie. C'est du confort : le serveur refuse de toute façon ce que le compte n'a pas le droit de faire, et n'envoie que les personnes qu'il peut voir. Voir `jaxaj-membres/docs/droits.md`.

React, TypeScript, Vite, MUI (Material UI) en thème sombre uniquement (`src/theme.ts`) : fonds gris très foncés, barre du haut noire (le Club), vert et violet du Joker éclaircis pour les actions, étiquettes aux couleurs franches de chaque association, lauburu pour Euskadi. Calendrier MUI X, chargé seulement avec la fiche et les formulaires.

## Architecture

L'interface et les API sont servies sous la même origine :

| Chemin | Servi par |
|---|---|
| `/` | cette interface (fichiers statiques de `dist/`) |
| `/comptes/…` | l'appli comptes |
| `/membres/…` | l'API membres |

Le JWT reste en mémoire ; le jeton de renouvellement est un cookie `HttpOnly` posé par l'appli comptes, que le JavaScript ne peut pas lire. Recharger la page reprend la session grâce à ce cookie.

## Développement

Node 24 (`nvm use 24`). Les deux API tournent en local, par exemple avec le serveur intégré de PHP :

```sh
# appli comptes, avec COOKIE_CHEMIN=/comptes/api/connexion et URL_PUBLIQUE=http://localhost:5173/comptes
php -S 127.0.0.1:8000 -t ../jaxaj-comptes/public
# API membres, avec JWT_PUBLIC_KEY = clé publique de l'appli comptes
php -S 127.0.0.1:8001 -t ../jaxaj-membres/api/public

npm install
npm run dev     # http://localhost:5173, relaie /comptes et /membres vers les API
```

`COMPTES_URL` et `MEMBRES_URL` changent l'adresse des API relayées.

## Production

`npm run build` produit `dist/`, à servir par nginx avec repli sur `index.html` pour les routes de l'interface ; nginx relaie `/comptes/` et `/membres/` vers les deux applications.

## Logo et icônes

- `design/` : les sources dessinées (Illustrator) : `logo-jaxaj-mc.svg` (JaXaJ MC, blanc sur fond noir) et `J-rond.svg` (le J de joker dans un rond). `J-rond.svg` porte aussi, dans des calques masqués, des variantes pour les chapitres (`JMCB` pour le Béarn, `JMCE` pour Euskadi avec l'ikurriña, un cadre rouge, etc.) : à réutiliser pour des emblèmes de chapitre.
- `public/logo-jaxaj-mc.svg` : le même logo sans le fond noir, posé sur la barre du haut (composant `Logo`) et sur l'écran de connexion.
- `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icone-192.png` : le J dans son rond, allégé (1 Ko) à partir de `design/J-rond.svg`, avec ses déclinaisons en PNG.

