/**
 * Team PREMYO : les ambassadeurs de la marque (joueurs pros).
 *
 * Pour ajouter un ambassadeur :
 * 1. Mettre sa photo en portrait (au moins 1200 px de haut) dans `public/team/`, ex. `public/team/prenom-nom.jpg`.
 * 2. Ajouter une fiche dans `AMBASSADORS` ci-dessous. La citation doit être la sienne (140 caractères max)
 *    et il doit avoir signé l'autorisation d'utiliser son image et son nom.
 *
 * Tant que `AMBASSADORS` est vide, l'onglet « Team PREMYO » et la bande de l'écran Bienvenue n'apparaissent pas en ligne.
 * En développement et sur les déploiements de test Vercel, des fiches « Exemple » (sans vraie personne) les remplacent.
 *
 * Plus tard : ces fiches se géreront depuis la page d'administration (réservée au porteur du projet).
 */

export interface Ambassador {
  id: string;
  firstName: string;
  lastName: string;
  club: string;
  position: string;
  /** Son avis sur l'app, avec ses mots (140 caractères max). */
  quote: string;
  /** Chemin de la photo dans `public/`, ex. `/team/prenom-nom.jpg`. */
  photo?: string;
  /** Sa séance préférée, en code J du programme du préparateur (ex. « J+1 »). Facultatif. */
  favorite?: string;
  /** Fiche de démonstration : affichée avec la mention « Exemple », jamais en production. */
  example?: boolean;
}

/** Vrais ambassadeurs (vide tant que les contenus n'ont pas été reçus). */
const AMBASSADORS: Ambassador[] = [];

/** Fiches de démonstration : aucune vraie personne, aucun vrai avis. */
const EXAMPLES: Ambassador[] = [
  {
    id: 'exemple-1',
    firstName: 'Prénom',
    lastName: 'Nom',
    club: 'Club exemple',
    position: 'Milieu',
    quote: 'Emplacement de la citation de l’ambassadeur sur l’app, avec ses propres mots.',
    favorite: 'J+1',
    example: true,
  },
  {
    id: 'exemple-2',
    firstName: 'Prénom',
    lastName: 'Nom',
    club: 'Club exemple',
    position: 'Défenseur',
    quote: 'Deuxième emplacement de citation : 140 caractères maximum.',
    example: true,
  },
  {
    id: 'exemple-3',
    firstName: 'Prénom',
    lastName: 'Nom',
    club: 'Club exemple',
    position: 'Attaquant',
    quote: 'Troisième emplacement de citation.',
    favorite: 'J-1',
    example: true,
  },
];

const showExamples = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';

/** Ambassadeurs à afficher : les vrais s'il y en a, sinon les exemples hors production. */
export const TEAM: Ambassador[] = AMBASSADORS.length ? AMBASSADORS : showExamples ? EXAMPLES : [];
