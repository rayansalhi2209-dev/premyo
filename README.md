# PREMYO

**Prévention · Récupération · Mobilité** — application web mobile pour footballeurs.

## Parcours

1. **Mon profil joueur** : nom, prénom, âge, niveau (L1 → D5, autres), club, poste. Erreur affichée sous chaque champ manquant.
2. **Mes entraînements et mes matchs** : jours d'entraînement (plusieurs) + jour de match habituel.
3. **Mes disponibilités et mon matériel** : 15 / 30 / 45 min et plus, matériel (élastique, rouleau, haltères, vélo d'appartement, aucun).
4. **Accueil** : « Bonjour …, aujourd'hui ta récupération est de X/6 » (score à 6 segments, niveau en couleur + icône + libellé), frise de la semaine avec la séance du jour dépliée et son bouton *Commencer*, bloc « Ma semaine » avec l'historique du mois, totaux.

Barre d’onglets en bas : Journal, Planning (entraînements et matchs), bouton central pour lancer la séance du jour, Matériel (disponibilités), Profil ; Réglages via l’engrenage — chaque écran a un bouton **Enregistrer**.

**Tuto « écran d’accueil »** (`components/InstallGuide.tsx`) : au tout premier lancement sur téléphone, une feuille en 4 étapes illustrées montre comment ajouter PREMYO à l’écran d’accueil (onglets iPhone / Android choisis selon l’appareil, astuce selon le navigateur, bouton « Installer en une touche » quand Chrome le permet). On le retrouve dans *Mon profil* → Questions fréquentes. Sur iPhone, l’app de l’écran d’accueil a son propre stockage : pendant le tuto, les données du joueur passent dans le lien (`?imp=`) et l’app installée les reprend à son premier lancement.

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

## Identité visuelle « Terrain de nuit » × journal

Tokens dans `app/globals.css` (aucune couleur en dur dans les composants) :

- **Style** : ambiance sport — pelouse sous les projecteurs (fond noir-vert, halo, bandes de tonte), lignes à la craie, chasuble jaune fluo pour l’action. Le sombre est le thème par défaut ; *Réglages* → Thème propose aussi Clair (craie sur papier, boutons encre au texte fluo) et Automatique.
- **Cartons** : carton rouge = séance manquée (frise, calendrier, liste de la semaine, écran de fin), carton jaune = variante d’exercice. Toujours accompagnés d’un libellé.
- **Couleurs** : action fluo (`--action`), une couleur par type de séance (`--prev` bleu ciel, `--mob` orange, `--recup` violet) pour les pastilles d’icônes et les barres de progression.
- **Typo** : Archivo variable ; titres en largeur étendue, gras et en capitales, comme un flocage de maillot ; chiffres façon tableau d’affichage. Retour immédiat à l’appui, barres translucides, réglages d’accessibilité (mouvement, transparence, contraste) respectés.
- **Accueil** : frise horizontale des jours, carte résumé avec anneau de récupération (X/6, ou X/7 avec le programme 45 min), réalisées / manquées et barres par type, carte « Aujourd’hui » avec bouton rond, liste de la semaine, calendrier du mois.
- **Séance (façon carnet d’entraînement)** : aperçu avec bouton Démarrer en haut et une carte par exercice (tableau des tours) ; en cours, barre de stats (durée écoulée, exercices, tour), liste du tour avec coches vertes, panneau de repos en bas (−15 s, +15 s, Passer).
- **Motivation (inspirée de Duolingo, `lib/motivation.ts`)** : compteur de série en haut de l’accueil (flamme grise tant que la séance du jour n’est pas faite), phrase d’encouragement au-dessus de la séance du jour, record de série, paliers fêtés (3, 7, 14, 30, 50, 100, 200, 365), écran de fin avec la série qui monte d’un cran et les coches de la semaine.
- **Démonstrations animées** : voir « Visuels des exercices » ci-dessous.
- **Note de récupération en feu tricolore** : la carte prend la teinte du niveau, avec une phrase d’action.
- **Navigation** : barre d’onglets en bas (Journal, Planning, bouton central « Commencer », Matériel, Profil) ; Réglages via l’icône engrenage.

## Visuels des exercices

Chaque exercice a une démonstration animée : un athlète anatomique gris sur fond blanc, les muscles ciblés en rouge (plus vif pendant l’effort), le matériel dessiné en gris et noir. Vue de profil, ou de face pour les mouvements latéraux (bonds, Cossack, rotations d’épaules…).

- **Séances standard** : toutes les séances et toutes les variantes sans matériel.
- **Programme 45 min** : chaque exercice en séries et chaque mouvement cité dans les blocs (échauffement, mobilité, récupération) ; dans un bloc en texte, les démonstrations défilent au rythme du minuteur et le joueur peut en choisir une.
- **Aperçu de séance** : vignette fixe ; la carte ouverte montre le mouvement en boucle.
- **Séance en cours** : la démonstration tourne en grand, le repos montre l’exercice suivant. Boucle en pause hors écran, figée si l’appareil réduit les animations.

Fichiers :

- `components/anim/rig.ts` : squelette 2D (cinématique directe et inverse, interpolation, vue de face).
- `components/anim/Figure.tsx` : dessin de l’athlète et des régions musculaires.
- `components/anim/exercises.tsx` : positions clés des séances standard (clé `<id>:variante` pour la version sans matériel).
- `components/anim/exercises45.tsx` : mouvements ajoutés pour le programme 45 min.
- `components/anim/match45.ts` : relie le texte du préparateur aux démonstrations (règles par mots-clés, des plus précises aux plus générales) et donne leur nom court.
- `components/ExerciseAnim.tsx` : rendu React (cadrage automatique, `requestAnimationFrame`).
- `/visuels` : planche de contrôle de toutes les démonstrations (`?k=nordic,copenhague` pour filtrer). Non reliée au menu.

Ajouter un exercice au programme 45 min : si `match45.ts` ne le reconnaît pas, ajouter une règle (et au besoin une animation dans `exercises45.tsx`).

## Programme 45 min (préparateur)

Les joueurs qui choisissent **45 min** reçoivent les séances écrites par le préparateur : 7 séances par semaine calées sur le jour de match (J+1, J+2, J-4, J-3, J-2, J-1, Jour J), sans jour de repos, une version par poste et par matériel. En 15 et 30 min, le programme standard (6 séances + 1 repos) est inchangé.

- **Postes** : Piston → Latéral, Milieu défensif / offensif → Milieu, Avant-centre → Attaquant.
- **Matériel** : 9 combinaisons prévues. Haltères prioritaires sur l'élastique, vélo et rouleau ajoutés s'ils sont cochés ; sans haltères ni élastique → version sans matériel.
- **Repli** : si une version manque dans les fichiers (aujourd'hui : Milieu sans matériel), le joueur garde le programme standard.
- **Lecteur** (`components/BlockSession.tsx`) : la séance suit les blocs du préparateur. Blocs en texte (échauffement, mobilité…) avec minuteur de la durée du bloc et démonstrations des mouvements cités ; travail principal série par série, chronométré pour les efforts en secondes, validé par le joueur pour les répétitions, puis repos prévu.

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
- `components/` : `PlayerProvider` (données du joueur + lien `?j=`), `AppShell` (en-tête + barre d’onglets), formulaires, accueil, séance, réglages
- `lib/` : `store.ts` (modèle de données, stockage), `program.ts` (séances, exercices, variantes, note de récupération)

## Développement

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de production
npm run typecheck
```

Stack : Next.js 15 (App Router) + React 19 + TypeScript. Déploiement : importer le dépôt sur Vercel, qui reconnaît Next.js automatiquement.
