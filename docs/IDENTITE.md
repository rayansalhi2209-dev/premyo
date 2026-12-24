# PREMYO — Ce que je veux et identité à conserver

À lire avant toute modification d'interface.

## Ce que je veux

Je veux que PREMYO soit aussi facile à utiliser que les grandes apps que les joueurs ont déjà sur leur téléphone. Un « design qui fonctionne bien », pour moi, ce n'est pas un design plus joli ou plus original : c'est une app où le joueur sait quoi faire sans réfléchir, retrouve ses habitudes et a envie de revenir demain.

**Règle générale : comportement familier, apparence PREMYO.** En cas de doute, choisis la solution la plus simple et la plus habituelle.

Le design fonctionne si :

- un nouveau joueur comprend l'accueil en 5 secondes et sait où appuyer ;
- depuis l'accueil, la séance du jour démarre en 2 touches maximum ;
- chaque écran a une seule action principale, évidente ;
- pendant l'effort, tout se lit et se touche téléphone posé au sol ;
- le même élément a toujours la même place, la même couleur et le même sens ;
- le joueur n'est jamais bloqué : il peut toujours revenir en arrière, et chaque erreur dit quoi faire ;
- rien ne promet une fonction qui n'existe pas.

À éviter : refaire l'identité, ajouter des effets décoratifs, inventer des gestes, surcharger un écran, copier l'apparence d'une autre app.

## Identité à conserver

- **Terrain de nuit**, jaune fluo, titres façon maillot, cartons, logo, démonstrations animées, thèmes sombre et clair. Réutiliser les couleurs, styles et composants existants (tokens de `app/globals.css`).
- **Logo** : « P » italique jaune fluo (#d4ff3f) sur carré noir (`docs/logo.jpeg`, redessiné en vectoriel dans `lib/logo.ts`). Partout le même : symbole de l'app, animation d'ouverture, icônes d'écran d'accueil et favicon, tuto. Le mot « PREMYO » (Y en fluo) reste le logotype texte.
- **Jaune fluo** : réservé aux actions, à la sélection et aux réussites. Dans le thème clair, garder les équivalents actuels.
- **Carton rouge** : séance manquée. **Carton jaune** : variante d'exercice. Aucun autre usage.
- **L'athlète gris aux muscles rouges** est le personnage de l'app : écrans vides, félicitations, aide.
- **Sons** : un coup de sifflet court au début de la séance, trois à la fin, selon le réglage du son.
- **Vocabulaire** : « Coup d'envoi » (démarrer), « Mi-temps » (pause), « Coup de sifflet final » (fin), toujours avec une icône claire. Pas d'autre jargon.

## Repères chiffrés

- Zones tactiles : 44 px minimum.
- Textes : 13 px minimum, plus grands en séance.
- Barre du haut : menu ☰ (thème et réglages) à gauche, PREMYO au centre (Y en jaune, comme le logotype), série de régularité à droite. Sur les sous-pages, le menu laisse la place au bouton retour.
- Barre du bas : Accueil, Planning, Séance, Exercices, Profil — 5 onglets maximum, ordre fixe, avec libellés d'un mot, masquée seulement pendant la séance. Planning = calendrier du mois. Profil = tout ce qui concerne le joueur (infos, entraînements et matchs, disponibilités et matériel).
- Accueil, dans cet ordre : semaine et match (en gris), carte « Aujourd'hui ta récupération est de » (titre en blanc, anneau au centre), séance du jour, État du jour, Ma semaine (les 7 jours de lundi à dimanche, le jour même repéré « Aujourd'hui » ; on lance la séance depuis « Ta séance du jour »).
- Anneau de récupération : séances réalisées sur séances déjà passées dans la semaine (1/1, 2/2… ; 1/2 après un oubli ; la séance du jour ne compte qu'une fois faite). Sous « réalisées » : un crampon, remplacé par un trophée (jaune) quand toutes les séances de la semaine sont faites. Sous « manquées » : un carton rouge. Icône estompée quand le chiffre est 0.
- Team PREMYO (ambassadeurs, joueurs pros) : vraie photo, nom en titre façon maillot, citation en blanc ; jamais de faux joueur ni de faux avis en production (fiches « Exemple » seulement en développement et en test). Montrés au premier lancement sur l'écran Bienvenue (bande à faire défiler, sans écran en plus) et dans le menu ☰.
- Mêmes couleurs par type de séance (Prévention `--prev`, Mobilité `--mob`, Récupération `--recup`) et mêmes noms d'exercices, en français, partout.
