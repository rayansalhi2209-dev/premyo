# PREMYO

**Prévention · Récupération · Mobilité** — application web mobile pour footballeurs.

## Parcours

1. **Mon profil joueur** : nom, prénom, âge, niveau (L1 → D5, autres), club, poste. Erreur affichée sous chaque champ manquant.
2. **Mes entraînements et mes matchs** : jours d'entraînement (plusieurs) + jour de match habituel.
3. **Mes disponibilités et mon matériel** : 15 / 30 / 45 min et plus, matériel (élastique, rouleau, haltères, vélo d'appartement, aucun).
4. **Accueil** : « Bonjour …, aujourd'hui ta récupération est de X/6 » (score à 6 segments, niveau en couleur + icône + libellé), stats de la semaine, calendrier semaine / mois, séance du jour et bouton *Commencer*.

Menu (en haut à gauche) : Accueil, Mon profil, Mes entraînements et mes matchs, Mes disponibilités et mon matériel, Réglages — chaque écran a un bouton **Enregistrer**.

## Règles métier

- **Semaine type** (`lib/program.ts`, `weekPlan`) : 6 séances + 1 repos. Jour de match → *Activation*, lendemain → *Récupération post-match*, surlendemain → repos (ou premier jour suivant sans entraînement), jours d'entraînement → *Prévention* (ischios/adducteurs puis chevilles/genoux en alternance), autres jours → *Mobilité* / *Gainage*.
- **Note de récupération** : 6/6 en début de semaine (lundi), −1 par séance prévue et non réalisée sur les jours passés (hors jours avant l'inscription). Affichée en gros chiffre + 6 segments + libellé, lisible sans la couleur.
- **Série** : séances prévues réalisées d'affilée ; les jours de repos ne la cassent pas.
- **Ressenti** : après chaque séance, le joueur note la difficulté (1 à 5), enregistrée par jour.
- **Format de séance** : 6 exercices pour 15 min, 8 au-delà ; le nombre de tours s'ajuste pour coller au temps choisi.
- **Variantes** : chaque exercice qui demande du matériel a une variante sans matériel, utilisée automatiquement si le joueur ne l'a pas coché.

Les séances et exercices se modifient dans `lib/program.ts` (`EX` et `SESSIONS`).

## Lien individuel et données

Chaque joueur reçoit un lien du type `https://…/?j=abcd1234` (copiable dans *Réglages*). Les données sont enregistrées dans le navigateur de l'appareil (localStorage) sous cet identifiant : pas de compte ni de serveur. Pour synchroniser entre appareils ou suivre les joueurs côté staff, il faudra ajouter une base de données (ex. Supabase / Vercel KV).

## Étude de projet

Voir [`docs/ETUDE-PROJET.md`](docs/ETUDE-PROJET.md) : audit, compétences mobilisées, ce qui a été fait, limites et prochaines étapes.

## Identité visuelle « Terrain de nuit »

Tokens dans `app/globals.css` (aucune couleur en dur dans les composants) :

- **Couleurs** : fond noir-vert de pelouse (`--bg`), texte blanc craie, action jaune fluo chasuble (`--action`, texte noir dessus). Thème clair : papier craie, boutons encre à texte fluo.
- **Typo** : Archivo variable (`@fontsource-variable/archivo`), titres en largeur étendue (`--display-width`).
- **Codes du foot** : carton jaune = variante d'exercice, carton rouge = séance manquée, numéros d'exercice en contour (flocage), rond central à la craie sur la séance du jour.
- Icônes de l'app (`app/icon.svg`, `app/apple-icon.png`, `public/icons/`) : P noir sur carré fluo.

## Visuels des exercices

Chaque exercice (et chaque variante) a une démonstration animée : un athlète en pictogramme à la craie, les muscles ciblés en fluo, le matériel dessiné au trait.

- **Aperçu de séance** : vignette fixe (position clé, position de départ en fantôme, trajectoire en pointillés) ; la carte ouverte montre le mouvement en boucle et le muscle ciblé.
- **Séance en cours** : la démonstration tourne au tempo de l'exercice (ex. Nordic : descente en 3 s ; respiration : inspire 4 s, expire 6 s), se fige en pause, et le repos montre l'exercice suivant.
- **Mouvement réduit** (réglage du téléphone) : position clé figée avec fantôme et trajectoire, sans animation.

Fichiers :

- `lib/figure.ts` : moteur (squelette, cinématique inverse, interpolation, point d'appui fixe, formes SVG). Aucune dépendance.
- `lib/exercise-visuals.ts` : positions clés, tempo, matériel et zones de chaque exercice. La variante d'un exercice a la clé `<id>.v`.
- `components/ExerciseFigure.tsx` : rendu React (animation `requestAnimationFrame`, arrêtée hors écran).
- `/visuels` : planche de contrôle de tous les visuels (`?mode=demo` pour les voir animés, `?k=nordic,copenhague` pour filtrer). Non reliée au menu.

## Accès payant (Stripe)

L'app est accessible par abonnement, mensuel ou annuel, avec 7 jours d'essai gratuit pour un joueur qui n'a jamais été abonné.

- **Parcours** : bienvenue → inscription en 3 étapes (gratuite) → écran d'abonnement → paiement Stripe (carte demandée, rien n'est prélevé pendant l'essai) → retour dans l'app, accès ouvert.
- **Pas de base de données ni de compte** : l'abonnement Stripe porte l'identifiant du lien personnel du joueur (`?j=…`) dans ses métadonnées (`player`). L'app retrouve l'abonnement par la recherche Stripe. Ouvrir son lien personnel sur un autre appareil suffit à retrouver son accès.
- **Hors ligne** : le statut est gardé en cache sur le téléphone jusqu'à la fin de la période payée (plus 3 jours de marge), et revérifié auprès de Stripe toutes les 6 heures au plus.
- **Gestion** : Réglages → « Mon abonnement » ouvre le portail Stripe (changer de formule, carte, factures, résiliation). Un abonnement résilié reste ouvert jusqu'à la fin de la période payée.
- **Prix** : lus dans Stripe et affichés tels quels. Pour changer un prix, créer un nouveau prix dans Stripe et mettre à jour la variable d'environnement ; aucun changement de code.
- **Limite** : le programme d'entraînement est embarqué dans l'app. Le contrôle d'accès arrête l'utilisateur normal, pas quelqu'un qui modifie le code de la page dans son navigateur.

### Mise en place

1. Dans Stripe, créer un produit « PREMYO » avec deux prix récurrents en EUR : un mensuel et un annuel.
2. Paramètres → Facturation → **Portail client** : enregistrer la configuration (autoriser résiliation, changement de formule entre les deux prix, mise à jour du moyen de paiement).
3. Conseillé : Paramètres → Facturation → Abonnements et e-mails → activer l'e-mail de rappel avant la fin de l'essai.
4. Renseigner `STRIPE_SECRET_KEY`, `STRIPE_PRICE_MONTHLY` et `STRIPE_PRICE_YEARLY` (voir `.env.example`) dans `.env.local` et dans Vercel, puis redéployer. Commencer avec les clés de test (`sk_test_…`, carte `4242 4242 4242 4242`).

Routes serveur : `/api/plans` (prix), `/api/checkout` (page de paiement), `/api/access` (statut), `/api/portal` (portail). Code : `lib/billing.ts` (serveur), `lib/access.ts` (types et cache), `components/AccessProvider.tsx`, `Paywall.tsx`, `SubscriptionCard.tsx`.

## Programme 45 min (préparateur)

Les joueurs qui choisissent **45 min** reçoivent les séances écrites par le préparateur : 7 séances par semaine calées sur le jour de match (J+1, J+2, J-4, J-3, J-2, J-1, Jour J), sans jour de repos, une version par poste et par matériel. En 15 et 30 min, le programme standard (6 séances + 1 repos) est inchangé.

- **Postes** : Piston → Latéral, Milieu défensif / offensif → Milieu, Avant-centre → Attaquant.
- **Matériel** : 9 combinaisons prévues. Haltères prioritaires sur l'élastique, vélo et rouleau ajoutés s'ils sont cochés ; sans haltères ni élastique → version sans matériel.
- **Repli** : si une version manque dans les fichiers (aujourd'hui : Milieu sans matériel), le joueur garde le programme standard.
- **Lecteur** : la séance suit les blocs du préparateur. Blocs en texte (échauffement, mobilité…) avec minuteur de la durée du bloc ; travail principal série par série, chronométré pour les efforts en secondes, validé par le joueur pour les répétitions, puis repos prévu.

### Mettre à jour les séances

1. Placer les fichiers Pages dans `45 mn/<Poste>/<Matériel>/<séance>.pages` à la racine du projet.
2. Lancer `node scripts/import-seances-45.cjs "45 mn"` : le script lit les .pages et régénère `lib/program45.json`.
3. Relire les avertissements affichés, vérifier une séance dans l'app, puis publier.

Les fichiers dont le contenu ne correspond pas au matériel annoncé sont remplacés via `FIXES` dans le script (à retirer une fois le fichier corrigé).

## Structure (Next.js App Router)

| Route | Page |
|---|---|
| `/` | Bienvenue puis inscription en 3 étapes si la configuration n'est pas terminée, sinon l'accueil |
| `/profil` | Mon profil joueur |
| `/entrainements` | Mes entraînements et mes matchs |
| `/disponibilites` | Mes disponibilités et mon matériel |
| `/reglages` | Réglages |
| `/seance?s=<id>` | Séance guidée |

- `app/` : routes, `layout.tsx` (polices, métadonnées, fournisseur de données) et `globals.css`
- `components/` : `PlayerProvider` (données du joueur + lien `?j=`), `AppShell` (barre du haut + menu), formulaires, accueil, séance, réglages
- `lib/` : `store.ts` (modèle de données, stockage), `program.ts` (séances, exercices, variantes, note de récupération)

## Développement

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de production
npm run typecheck
```

Stack : Next.js 15 (App Router) + React 19 + TypeScript. Déploiement : importer le dépôt sur Vercel, qui reconnaît Next.js automatiquement.
