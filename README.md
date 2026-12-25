# PREMYO

**Prévention · Récupération · Mobilité** — application web mobile pour footballeurs.

## Parcours

1. **Mon profil joueur** : nom, prénom, âge, niveau (L1 → D5, autres), club, poste. Erreur affichée sous chaque champ manquant.
2. **Mes entraînements et mes matchs** : jours d'entraînement (plusieurs) + jour de match habituel.
3. **Mes disponibilités et mon matériel** : 30 ou 45 min (15 min affiché « Bientôt », non sélectionnable), matériel (élastique, rouleau, haltères, vélo d'appartement, aucun).
4. **Accueil**, de haut en bas : frise de la semaine (ballon sur le jour de match, « Match samedi · dans N jours »), carte « Aujourd'hui ta récupération est de » (anneau au centre, réalisées à gauche, manquées à droite, niveau et conseil), séance du jour, *État du jour* facultatif (fatigue, sommeil, douleurs ; enregistré, ne modifie pas la séance), « Ma semaine » avec le code J.

**Barre du haut** (`components/TopBar.tsx`, toutes les pages) : menu ☰ à gauche (retour sur les sous-pages), PREMYO au centre (Y en jaune), série de régularité (flamme) à droite. Au lancement, PREMYO apparaît lettre par lettre juste après l'animation d'ouverture, puis la flamme ; une seule fois par lancement. Le menu (panneau depuis la gauche) donne le thème (Sombre, Clair, Auto), les Réglages, le tuto « écran d'accueil » et Team PREMYO quand il y a des ambassadeurs.

**Barre du bas** avec libellés : Accueil, Planning (calendrier du mois), Séance (aperçu de la séance du jour : *Coup d'envoi* = 2e touche), Exercices (bibliothèque), Profil. Masquée seulement pendant la séance. Le **Profil** regroupe tout ce qui concerne le joueur : ses infos, *Mes entraînements et mes matchs*, *Mes disponibilités et mon matériel*. Les Réglages s'enregistrent automatiquement (confirmation « Enregistré »).

**Exercices** (`components/ExerciseLibrary.tsx`, route `/exercices`) : toutes les démonstrations de l'app, une fois chacune, avec le même nom qu'en séance (`ANIM_LABEL`), classées par région (mollets, ischios, quadriceps, fessiers, adducteurs, hanches, tronc, haut du corps) d'après les muscles en rouge de chaque démonstration. Filtres par région (plus *Respiration*) ; une région choisie, ses exercices sont rangés par type dans l’ordre d’une séance : Échauffement, Renforcement, Mobilité, Récupération (un type par exercice, `lib/exerciseTypes.ts`, relecture dans `docs/TYPES-EXERCICES.md`). Toucher un exercice ouvre sa fiche (démonstration animée, type, muscles travaillés).

**Lecteur de séance** (`components/BlockSession.tsx`) : barre segmentée en haut (un segment par exercice), athlète en grand, et en bas, toujours visibles, minuteur ou bouton « Série terminée », *Précédent* / *Mi-temps* / *Suivant*. Exercices chronométrés : compte à rebours et passage automatique. *Précédent* recommence l'exercice si plus de 3 s se sont écoulées, sinon revient au précédent. Un coup de sifflet au coup d'envoi, trois à la fin (selon le réglage du son). La croix et le retour du téléphone demandent confirmation ; la progression est gardée le jour même (`premyo:progress:<id>`) et une barre **Reprendre** apparaît au-dessus des onglets.

**Team PREMYO** (`lib/ambassadors.ts`, `components/Team.tsx`, route `/team`) : les ambassadeurs (joueurs pros) avec photo, club, poste, citation et séance préférée facultative. Bande à faire défiler sur l'écran Bienvenue et entrée *Team PREMYO* dans le menu ☰. Pour en ajouter un : photo en portrait dans `public/team/`, puis une fiche dans `AMBASSADORS`. Tant que la liste est vide, rien n'apparaît en production ; en développement et sur les déploiements de test, des fiches « Exemple » sans vraie personne les remplacent. Plus tard : gestion depuis la page d'administration.

**Noms d'exercices** : affichés en français par `lib/names.ts` (le programme d'origine n'est pas modifié). Liste à valider par le préparateur : `docs/NOMS-EXERCICES.md`.

**Tuto « écran d’accueil »** (`components/InstallGuide.tsx`) : au tout premier lancement sur téléphone, une feuille en 4 étapes illustrées montre comment ajouter PREMYO à l’écran d’accueil (onglets iPhone / Android choisis selon l’appareil, astuce selon le navigateur, bouton « Installer en une touche » quand Chrome le permet). On le retrouve dans le menu ☰ et dans *Mon profil* → Questions fréquentes. Sur iPhone, l’app de l’écran d’accueil a son propre stockage : pendant le tuto, les données du joueur passent dans le lien (`?imp=`) et l’app installée les reprend à son premier lancement.

## Règles métier

- **Semaine type** (`lib/program.ts`, `weekPlan`) : 6 séances + 1 repos. Jour de match → *Activation*, lendemain → *Récupération post-match*, surlendemain → repos (ou premier jour suivant sans entraînement), jours d'entraînement → *Prévention* (ischios/adducteurs puis chevilles/genoux en alternance), autres jours → *Mobilité* / *Gainage*.
- **Note de récupération** : 6/6 en début de semaine (lundi), −1 par séance prévue et non réalisée sur les jours passés (hors jours avant l'inscription). Affichée en gros chiffre + 6 segments + libellé, lisible sans la couleur.
- **Série** : séances prévues réalisées d'affilée ; les jours de repos ne la cassent pas, et un jour manqué par semaine (lundi → dimanche) est pardonné (joker, non cumulable).
- **Ressenti** : après chaque séance, le joueur note la difficulté (1 à 5), enregistrée par jour.
- **Format de séance** : 6 exercices pour 15 min, 8 au-delà ; le nombre de tours s'ajuste pour coller au temps choisi.
- **Variantes** : chaque exercice qui demande du matériel a une variante sans matériel, utilisée automatiquement si le joueur ne l'a pas coché.

Les séances et exercices se modifient dans `lib/program.ts` (`EX` et `SESSIONS`).

## Lien individuel et données

Chaque joueur reçoit un lien du type `https://…/?j=abcd1234` (copiable dans *Réglages*). Les données sont enregistrées dans le navigateur de l'appareil (localStorage) sous cet identifiant : pas de compte ni de serveur. Pour synchroniser entre appareils ou suivre les joueurs côté staff, il faudra ajouter une base de données (ex. Supabase / Vercel KV).

## Étude de projet

Voir [`docs/ETUDE-PROJET.md`](docs/ETUDE-PROJET.md) : audit, compétences mobilisées, ce qui a été fait, limites et prochaines étapes.

## Identité visuelle « Terrain de nuit » × journal

**Logo** : « P » italique jaune fluo (#d4ff3f) sur carré noir, fourni dans `docs/logo.jpeg` et redessiné en vectoriel (`lib/logo.ts`, deux tracés : boucle et jambage). Utilisé par `LogoMark`, l'animation d'ouverture, le tuto et `app/icon.svg`. Les PNG (`public/icons/*`, `app/apple-icon.png`) sont générés depuis ce tracé ; l'icône « maskable » Android réduit le P à 80 % pour rester dans la zone sûre. **Écran de démarrage** de l'app installée : sur iPhone, une image par taille d'écran (`public/splash/`, déclarées dans `app/layout.tsx`) qui reprend l'animation d'ouverture (logo + PREMYO sur fond #080c0a) ; sur Android, construit depuis l'icône et la couleur de fond du manifeste.

Tokens dans `app/globals.css` (aucune couleur en dur dans les composants) :

- **Style** : ambiance sport — pelouse sous les projecteurs (fond noir-vert, halo, bandes de tonte), lignes à la craie, chasuble jaune fluo pour l’action. Le sombre est le thème par défaut ; *Réglages* → Thème propose aussi Clair (craie sur papier, boutons encre au texte fluo) et Automatique.
- **Cartons** : carton rouge = séance manquée (frise, calendrier, liste de la semaine, écran de fin), carton jaune = variante d’exercice. Toujours accompagnés d’un libellé.
- **Couleurs** : action fluo (`--action`), une couleur par type de séance (`--prev` bleu ciel, `--mob` orange, `--recup` violet) pour les pastilles d’icônes et les barres de progression.
- **Typo** : Archivo variable ; titres en largeur étendue, gras et en capitales, comme un flocage de maillot ; chiffres façon tableau d’affichage. Retour immédiat à l’appui, barres translucides, réglages d’accessibilité (mouvement, transparence, contraste) respectés.
- **Accueil** : frise horizontale des jours, carte « Aujourd'hui ta récupération est de » avec l'anneau au centre (X/6, ou X/7 avec les programmes 30 et 45 min) entre réalisées et manquées, carte de la séance du jour avec bouton rond, État du jour, liste de la semaine. Le calendrier du mois est dans l'onglet Planning.
- **Séance (façon carnet d’entraînement)** : aperçu avec bouton Démarrer en haut et une carte par exercice (tableau des tours) ; en cours, barre de stats (durée écoulée, exercices, tour), liste du tour avec coches vertes, panneau de repos en bas (−15 s, +15 s, Passer).
- **Motivation (inspirée de Duolingo, `lib/motivation.ts`)** : compteur de série dans la barre du haut (flamme grise tant que la séance du jour n’est pas faite), phrase d’encouragement au-dessus de la séance du jour, record de série, paliers fêtés (3, 7, 14, 30, 50, 100, 200, 365), écran de fin avec la série qui monte d’un cran et les coches de la semaine.
- **Démonstrations animées** : voir « Visuels des exercices » ci-dessous.
- **Note de récupération en feu tricolore** : la carte prend la teinte du niveau, avec une phrase d’action.
- **Navigation** : barre du haut (menu ☰, PREMYO, série) et barre d’onglets en bas (Accueil, Planning, Séance, Exercices, Profil).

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

## Programmes 30 et 45 min (préparateur)

Les joueurs qui choisissent **30 min** ou **45 min** reçoivent les séances écrites par le préparateur pour cette durée : 7 séances par semaine calées sur le jour de match (J+1, J+2, J-4, J-3, J-2, J-1, Jour J), sans jour de repos, une version par poste et par matériel. Les deux programmes ont la même structure (`lib/program45.ts`, `coachProgram`) ; seules les données changent (`lib/program45.json`, `lib/program30.json`). 15 min n'est pas encore disponible.

- **Postes** : Piston → Latéral, Milieu défensif / offensif → Milieu, Avant-centre → Attaquant.
- **Matériel** : 9 combinaisons prévues. Haltères prioritaires sur l'élastique, vélo et rouleau ajoutés s'ils sont cochés ; sans haltères ni élastique → version sans matériel.
- **Version manquante** : milieux défensif et offensif ont la même séance. En 45 min, le milieu sans matériel n'existe pas encore dans les fichiers (il existe en 30 min) ; en attendant, les deux reçoivent la version du défenseur (`MISSING` dans `lib/program45.ts`, à retirer quand le fichier arrive).
- **Corrections de contenu** (`scripts/corrections-45.cjs`) : mention « avec élastique » sur les 3 exercices de la séance chaîne postérieure en version élastique, « Course légère » à la place de la marche rapide dans les échauffements sans vélo. Appliquées à chaque import (30 et 45 min) ; `node scripts/apply-corrections-45.cjs` les applique au JSON 45 min actuel.
- **30 min** : les fichiers Latéral sont des copies de ceux de l'Ailier. Les paragraphes « Modifications » des PDF (passage de 45 à 30 min, note pour le préparateur) ne sont pas affichés au joueur.
- **Lecteur** (`components/BlockSession.tsx`) : la séance suit les blocs du préparateur. Blocs en texte (échauffement, mobilité…) avec minuteur de la durée du bloc et démonstrations des mouvements cités ; travail principal série par série, chronométré pour les efforts en secondes, validé par le joueur pour les répétitions, puis repos prévu.

### Mettre à jour les séances

1. Placer les fichiers Pages dans `45 mn/<Poste>/<Matériel>/<séance>.pages` à la racine du projet.
2. Lancer `node scripts/import-seances-45.cjs "45 mn"` : le script lit les .pages et régénère `lib/program45.json`.
3. Relire les avertissements affichés, vérifier une séance dans l'app, puis publier.

Séances 30 min : placer les PDF dans `30 mn/<Poste>/<Matériel>/<séance>.pdf`, puis lancer `node scripts/import-seances-30.cjs "30 mn"` (régénère `lib/program30.json` ; nécessite `pdftotext`, fourni avec Git pour Windows).

Les fichiers dont le contenu ne correspond pas au matériel annoncé sont remplacés via `FIXES` dans le script (à retirer une fois le fichier corrigé).

## Structure (Next.js App Router)

| Route | Page |
|---|---|
| `/` | Bienvenue puis inscription en 3 étapes si la configuration n'est pas terminée, sinon l'accueil |
| `/planning` | Mon planning (calendrier du mois) |
| `/exercices` | Bibliothèque d'exercices par région |
| `/profil` | Mon profil joueur, avec les liens vers entraînements/matchs et disponibilités/matériel |
| `/entrainements` | Mes entraînements et mes matchs |
| `/disponibilites` | Mes disponibilités et mon matériel |
| `/reglages` | Réglages |
| `/team` | Team PREMYO (ambassadeurs) |
| `/seance?s=<id>` | Séance guidée |

- `app/` : routes, `layout.tsx` (polices, métadonnées, fournisseur de données) et `globals.css`
- `components/` : `PlayerProvider` (données du joueur + lien `?j=`), `AppShell` (barre du haut `TopBar` + titre + barre d’onglets), formulaires, accueil, séance, réglages
- `lib/` : `store.ts` (modèle de données, stockage), `program.ts` (séances, exercices, variantes, note de récupération)

Avant toute modification d'interface : lire `docs/IDENTITE.md`.

## Développement

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de production
npm run typecheck
```

Stack : Next.js 15 (App Router) + React 19 + TypeScript. Déploiement : importer le dépôt sur Vercel, qui reconnaît Next.js automatiquement.
