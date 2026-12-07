# PREMYO

**Prévention · Récupération · Mobilité** — application web mobile pour footballeurs.

## Parcours

1. **Mon profil joueur** : nom, prénom, âge, niveau (L1 → D5, autres), club, poste. Erreur affichée sous chaque champ manquant.
2. **Mes entraînements et mes matchs** : jours d'entraînement (plusieurs) + jour de match habituel.
3. **Mes disponibilités et mon matériel** : 15 / 30 / 45 min et plus, matériel (élastique, rouleau, haltères, vélo d'appartement, aucun).
4. **Accueil** : « Bonjour …, aujourd'hui ta récupération est de X/6 » (jauge rouge → vert), calendrier semaine / mois avec points verts, séance du jour et bouton *Commencer*.

Menu (en haut à gauche) : Accueil, Mon profil, Mes entraînements et mes matchs, Mes disponibilités et mon matériel, Réglages — chaque écran a un bouton **Enregistrer**.

## Règles métier

- **Semaine type** (`lib/program.ts`, `weekPlan`) : 6 séances + 1 repos. Jour de match → *Activation*, lendemain → *Récupération post-match*, surlendemain → repos, jours d'entraînement → *Prévention* (ischios/adducteurs puis chevilles/genoux en alternance), autres jours → *Mobilité* / *Gainage*.
- **Note de récupération** : 6/6 en début de semaine (lundi), −1 par séance prévue et non réalisée sur les jours passés.
- **Format de séance** : 6 exercices pour 15 min, 8 au-delà ; le nombre de tours s'ajuste pour coller au temps choisi.
- **Variantes** : chaque exercice qui demande du matériel a une variante sans matériel, utilisée automatiquement si le joueur ne l'a pas coché.

Les séances et exercices se modifient dans `lib/program.ts` (`EX` et `SESSIONS`).

## Lien individuel et données

Chaque joueur reçoit un lien du type `https://…/?j=abcd1234` (copiable dans *Réglages*). Les données sont enregistrées dans le navigateur de l'appareil (localStorage) sous cet identifiant : pas de compte ni de serveur. Pour synchroniser entre appareils ou suivre les joueurs côté staff, il faudra ajouter une base de données (ex. Supabase / Vercel KV).

## Structure (Next.js App Router)

| Route | Page |
|---|---|
| `/` | Inscription en 3 étapes si la configuration n'est pas terminée, sinon l'accueil |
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
