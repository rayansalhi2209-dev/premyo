// Programme 45 min du préparateur : 7 séances par semaine, calées sur le jour de match
// (J+1, J+2, J-4, J-3, J-2, J-1, Jour J), une version par poste et par combinaison de matériel.
//
// Les données (program45.json) sont générées depuis les fichiers Pages du préparateur
// par scripts/import-seances-45.mjs : ne pas les modifier à la main.

import raw from './program45.json';
import type { PlayerData } from './store';

export interface Work45 {
  name: string;
  sets: number;
  /** prescription telle qu'écrite par le préparateur (ex. « 6-8 / jambe », « 45 s (2 côtés) ») */
  reps: string;
  /** durée d'une série en secondes si l'effort est chronométré, 0 si c'est un nombre de répétitions */
  seconds: number;
  /** repos après chaque série, en secondes (null : non précisé) */
  rest: number | null;
}

export interface Block45 {
  title: string;
  seconds: number;
  /** consignes et exercices décrits en texte (échauffement, mobilité, notes techniques…) */
  items: string[];
  /** exercices en séries (travail principal) */
  work: Work45[];
}

export interface Session45 {
  day: DayCode;
  title: string;
  blocks: Block45[];
}

export const DAY_CODES = ['J+1', 'J+2', 'J-4', 'J-3', 'J-2', 'J-1', 'J'] as const;
export type DayCode = (typeof DAY_CODES)[number];

const DATA = raw as { sessions: Session45[]; index: Record<string, Record<string, number[]>> };

/** Les 8 postes de l'inscription rattachés aux 6 postes du préparateur. */
const POSTE: Record<string, string> = {
  Gardien: 'gardien',
  'Défenseur central': 'defenseur',
  Latéral: 'lateral',
  Piston: 'lateral',
  'Milieu défensif': 'milieu',
  'Milieu offensif': 'milieu',
  Ailier: 'ailier',
  'Avant-centre': 'attaquant',
};

/**
 * Versions que le préparateur n'a pas (encore) fournies : on prend celle du poste le plus proche.
 * Milieux défensif et offensif : même séance (contraintes proches, décision du porteur du projet).
 * Milieu sans matériel → version défenseur pour les deux, à retirer quand le fichier
 * « Milieu / Sans matériel » est ajouté.
 */
const MISSING: Record<string, Record<string, string>> = {
  'milieu/none': { 'Milieu défensif': 'defenseur', 'Milieu offensif': 'defenseur' },
};

/**
 * Combinaison de matériel la plus proche parmi les 9 prévues :
 * haltères prioritaires sur l'élastique ; vélo et rouleau s'ajoutent s'ils sont là ;
 * sans haltères ni élastique, c'est la version sans matériel (marche, auto-massage).
 */
export function comboFor(data: PlayerData): string {
  const owned = new Set(data.availability?.noEquipment ? [] : (data.availability?.equipment ?? []));
  const load = owned.has('halteres') ? 'halteres' : owned.has('elastique') ? 'elastique' : null;
  if (!load) return 'none';
  return [owned.has('velo') && 'velo', load, owned.has('rouleau') && 'rouleau'].filter(Boolean).join('+');
}

/**
 * Les 7 séances de la semaine dans l'ordre J+1 → Jour J, ou null si le programme 45 min
 * ne s'applique pas : durée autre que 45 min, poste inconnu, ou version absente des fichiers.
 */
export function program45(data: PlayerData): Session45[] | null {
  if (data.availability?.duration !== 45) return null;
  const position = data.profile?.position ?? '';
  const poste = POSTE[position];
  const combo = comboFor(data);
  // Version absente des fichiers du préparateur (ex. milieu sans matériel) : celle d'un poste proche.
  const fallback = MISSING[`${poste}/${combo}`]?.[position];
  const ids = poste ? (DATA.index[poste]?.[combo] ?? (fallback ? DATA.index[fallback]?.[combo] : undefined)) : undefined;
  return ids ? ids.map((i) => DATA.sessions[i]) : null;
}

/** Libellé du jour par rapport au match, pour l'affichage. */
export function dayLabel(day: DayCode): string {
  if (day === 'J') return 'Jour de match';
  const n = Number(day.slice(2));
  return day[1] === '+' ? (n === 1 ? 'Lendemain de match' : `${n} jours après le match`) : n === 1 ? 'Veille de match' : `${n} jours avant le match`;
}
