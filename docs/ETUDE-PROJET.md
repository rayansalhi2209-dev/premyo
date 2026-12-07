# PREMYO — Étude de projet et plan « premium »

_Décembre 2026_

## 1. Le projet en une phrase

Une app web mobile qui donne chaque jour à un footballeur amateur ou semi-pro (L1 → D5) une séance courte de **prévention, récupération ou mobilité**, calée sur ses entraînements, son match et le matériel qu'il a chez lui.

**Ce qui fera qu'on l'utilise tous les jours :** la séance se lance en un geste, on voit tout de suite sa progression, et finir une séance fait plaisir.

## 2. État avant cette passe

| Point | Constat | Gravité |
|---|---|---|
| Première impression | On tombait directement sur un formulaire : pas de promesse, pas d'univers | 🔴 |
| Accessibilité | Texte blanc sur bouton bleu à 3,9:1 (4,5:1 exigé), `aria-label` interdit sur le logo, pas de titre H1 sur l'accueil | 🔴 |
| Jauge rouge → vert | Couleur seule pour lire le niveau : le validateur de palette mesure ΔE 4,7 entre le vert et l'orange pour un daltonien protan (seuil 8) | 🔴 |
| Logique de la semaine | Le jour de repos pouvait tomber sur un jour d'entraînement ; un joueur inscrit le jeudi démarrait à 3/6 | 🟡 |
| Sélecteur de jours | 7 grosses cases sur 4 lignes, avec une case à cocher dans une case | 🟡 |
| Séance | Pas de compte à rebours, l'écran pouvait se mettre en veille, pas d'annonce de l'exercice suivant, fin de séance sans récompense | 🟡 |
| Système de design | 17 tailles de texte différentes (dont une à 9 px), couleurs codées en dur | 🟡 |
| Installation | Pas d'icône ni de manifeste : impossible de l'avoir « comme une app » | 🟡 |
| Thème clair | Flash sombre au chargement | 🟢 |

## 3. Compétences évaluées

| Compétence | Verdict | Pourquoi |
|---|---|---|
| **design-critique** | ✅ Retenue | Revue structurée de chaque écran (première impression, hiérarchie, cohérence) : elle a produit la liste ci-dessus |
| **design-system** | ✅ Retenue | Audit des tokens (17 tailles de texte, couleurs en dur), puis nouveau socle de tokens et de composants |
| **dataviz** | ✅ Retenue | La jauge, les tuiles de stats et le calendrier sont des visualisations de données ; validateur de palette lancé sur les couleurs de statut |
| **accessibility-review** | ✅ Retenue | Audit WCAG 2.1 AA automatisé (axe-core) sur 9 écrans × 2 thèmes, avant et après |
| **ux-copy** | ✅ Retenue | Écran de bienvenue, messages d'état, célébration, ressenti |
| **code-review** | ✅ Retenue | Relecture du code avant validation (aucun problème relevé) |
| run (lancer l'app) | ✅ Utilisée | Tests de bout en bout dans Chromium (iPhone 13) et captures à chaque étape |
| user-research / research-synthesis | ⏭️ Plus tard | Sans retours de vrais joueurs, il n'y a rien à synthétiser : à lancer après la mise en ligne (plan en §6) |
| design-handoff | ❌ Écartée | Pas d'équipe de dev à qui transmettre : le code est la référence |
| docx / pdf / pptx / xlsx | ❌ Écartées | Aucun livrable bureautique demandé |

## 4. Ce qui a été fait

### Identité et première impression
- Symbole PREMYO (un « P » prolongé par un point-ballon) utilisé pour l'icône de l'app, l'onglet, le menu et l'écran de bienvenue.
- **Écran de bienvenue** : terrain stylisé avec une ligne de pouls qui se dessine, accroche « Ton corps, ton meilleur coéquipier. », les 3 piliers et le bouton « Créer mon profil ». Mention rassurante : « 2 minutes · sans compte ».
- **App installable** : manifeste + icônes 192/512 (dont une version « maskable » pour Android) + icône iPhone 180 px. Elle s'ouvre en plein écran, sans barre de navigateur. Les Réglages indiquent comment l'installer (bouton direct sur Android, consignes pour iPhone).

### Système de design (`app/globals.css`)
- **Identité « Terrain de nuit »** (passe suivante) : l'habillage marine + bleu électrique + Barlow Condensed était la recette « app sport » par défaut. Remplacé par un univers propre au foot amateur : pelouse de nuit, lignes à la craie, chasuble fluo, typo Archivo en largeur étendue (flocage de maillot), cartons jaune / rouge.
- **Couleurs séparées par rôle** :
  - `--brand` #D4FF3F : graphiques (score, progression, minuteur) ;
  - `--action` #D4FF3F : fond des boutons, texte noir dessus (`--on-action`) ; en thème clair, bouton encre #0D1510 à texte fluo ;
  - `--accent` #CDF542 : texte d'accent sur fond sombre.
- **Couleurs de statut** `--good / --warn / --bad`, toujours accompagnées d'une icône et d'un libellé.
- **7 tailles de texte** au lieu de 17 ; échelle d'espacement sur une base de 4 px ; 3 rayons d'angle ; 2 niveaux d'ombre ; durées et courbes d'animation partagées.
- Animations : entrée des pages, sélection d'une pastille, apparition des notifications. Toutes sont coupées si le téléphone demande de réduire les animations.

### Inscription
- Jours en **pastilles rondes L M M J V S D** (le nom complet est lu par les lecteurs d'écran) et rappel des jours choisis en dessous.
- **« Ta semaine PREMYO »** : aperçu en direct du programme des 7 jours pendant que le joueur choisit ses jours.
- Avertissement si le match tombe un jour d'entraînement.

### Accueil
- Date du jour, puis « Bonjour … » en titre principal.
- **Score segmenté** : gros chiffre X/6 + 6 segments obliques = 6 séances. Le nombre de segments allumés se lit sans la couleur ; la couleur et le libellé « ✓ Excellente / ! Correcte / ! À relancer » donnent le niveau. La note monte de 0 à sa valeur au chargement.
- **Frise de la semaine** (choisie après un prototype de 3 variantes, branche `prototype/accueil`) : les 7 jours sur une ligne de touche, avec l'état de chaque séance ; la ligne d'aujourd'hui est dépliée avec la séance du jour et le bouton *Commencer*.
- **Totaux** en pied de page : séances prévues réalisées cette semaine (une séance bonus un jour de repos ne compte pas, pour ne jamais afficher 7/6), série en cours (les jours de repos ne la cassent pas), total.
- **Calendrier** : réalisée (✓), prévue (cercle), manquée (carton rouge), repos (chiffre grisé). Toucher un jour affiche sa séance et son état ; légende sous le calendrier.
- Ordre : score → frise (séance du jour + Commencer) → bloc « Ma semaine » avec l'historique du mois. La séance du jour passe avant le calendrier, à la demande du porteur du projet, pour que l'action principale soit visible sans défiler.

### Séance
- Aperçu : durée, format et repos ; ligne « Prépare : élastique… » ; exercices en cartes qui s'ouvrent au toucher, numéros en contour ; carton jaune « Variante ».
- **Compte à rebours « Prêt ? 3-2-1 »**, **écran maintenu allumé** pendant toute la séance, bips sur les 3 dernières secondes, vibrations, barre de progression découpée par exercice, « Ensuite : … », raccourcis clavier (Espace = pause, → = suivant).
- **Fin de séance** : badge animé, confettis, durée réelle, nombre d'exercices et série, puis **« Comment tu te sens ? »** (5 niveaux, enregistré par jour).

### Logique
- Le repos tombe le surlendemain du match, ou au premier jour suivant **sans entraînement**.
- La note ne compte plus comme manquées les séances d'avant l'inscription.
- Les anciens enregistrements restent compatibles (nouveaux champs complétés automatiquement).

### Accessibilité — résultat
| Scan axe-core (9 écrans × 2 thèmes) | Avant | Après |
|---|---|---|
| Violations | 23 | **0** |

Le menu reçoit le focus à l'ouverture, Échap le ferme et rend le focus au bouton, et le contenu fermé est rendu inactif (`inert`).

## 5. Limites connues
- **Données sur l'appareil uniquement** (pas de serveur) : un joueur qui change de téléphone repart de zéro, et le staff ne voit pas ses joueurs.
- **Sur iPhone, l'app installée a son propre stockage**, séparé de Safari. Il vaut donc mieux installer l'app *avant* de remplir son profil. Une base de données réglerait le problème.
- Pas de rappel par notification : il faudrait un serveur pour les notifications push.

## 6. Prochaines étapes recommandées
1. **Mise en ligne** (dépôt GitHub `premyo` + import sur Vercel).
2. **Base de données** (Supabase, Neon ou Vercel KV) : synchronisation entre appareils et **tableau de bord staff** (taux de séances par joueur, ressentis).
3. **Test avec 5 joueurs** (compétence *user-research*) : inscription chronométrée, compréhension de la jauge, utilité perçue des variantes ; puis synthèse (*research-synthesis*).
4. Rappels quotidiens (push) et visuels ou animations pour chaque exercice.
