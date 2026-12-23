# PREMYO

App web mobile (Next.js 15, React 19, TypeScript) de prévention, récupération et mobilité pour footballeurs. Voir `README.md` pour l'architecture.

## Avant toute modification d'interface

Lire **`docs/IDENTITE.md`** (ce que veut le porteur du projet et l'identité à conserver) et respecter ses critères : comportement familier, apparence PREMYO, une action principale par écran, 44 px / 13 px minimum, jaune fluo réservé aux actions, sélection et réussites, cartons rouge et jaune réservés à séance manquée et variante.

## Méthode

- Avancer par étapes et s'arrêter après chacune pour que le porteur du projet teste.
- À chaque étape : ouvrir l'app au format téléphone (et ordinateur pour l'espace professionnel), faire le parcours comme un vrai joueur, comparer aux critères, corriger, puis montrer des captures et dire ce qui n'a pas pu être vérifié.
- Ne pas casser les fonctions existantes ; ne rien ajouter qui ne soit pas demandé sans le proposer d'abord.
- Serveur de développement sur le port 3001 (le 3000 est pris par un autre programme). Ne pas lancer `next build` pendant que le serveur de développement tourne.
