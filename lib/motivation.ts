// Couche motivation : série, record, paliers et messages d'encouragement.
// Règle de série identique à currentStreak : les jours de repos ne la cassent pas,
// la séance du jour pas encore faite non plus.
import { currentStreak, sessionForDate } from './program';
import { addDays, toISO, type PlayerData } from './store';

/** Paliers de série fêtés (comme des « trophées »). */
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365] as const;

/** Meilleure série jamais atteinte (en séances d'affilée). */
export function bestStreak(data: PlayerData, today = new Date()): number {
  const done = new Set(data.completed);
  const first = [data.createdAt, ...data.completed].filter(Boolean).sort()[0];
  if (!first) return 0;
  const todayIso = toISO(today);
  let run = 0;
  let best = 0;
  for (let d = new Date(first + 'T12:00:00'); toISO(d) <= todayIso; d = addDays(d, 1)) {
    const iso = toISO(d);
    if (done.has(iso)) {
      run++;
      best = Math.max(best, run);
    } else if (sessionForDate(data, d) && iso !== todayIso) {
      run = 0;
    }
  }
  return Math.max(best, currentStreak(data, today));
}

/** Prochain palier à atteindre (null au-delà du dernier). */
export function nextMilestone(streak: number): number | null {
  return MILESTONES.find((m) => m > streak) ?? null;
}

export interface StreakInfo {
  streak: number;
  best: number;
  doneToday: boolean;
  plannedToday: boolean;
  next: number | null;
}

export function streakInfo(data: PlayerData, today = new Date()): StreakInfo {
  const streak = currentStreak(data, today);
  return {
    streak,
    best: bestStreak(data, today),
    doneToday: data.completed.includes(toISO(today)),
    plannedToday: !!sessionForDate(data, today),
    next: nextMilestone(streak),
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Phrase d'accroche au-dessus de la séance du jour (accueil). */
export function todayNudge({ streak, doneToday, plannedToday, next }: StreakInfo): string {
  if (doneToday) return streak > 1 ? `Série de ${streak} protégée. À demain !` : 'Objectif du jour atteint. À demain !';
  if (!plannedToday) return streak > 0 ? `Jour de repos : ta série de ${streak} est en sécurité.` : 'Jour de repos. Récupère bien.';
  if (streak === 0) return 'Lance ta série aujourd’hui : une séance suffit.';
  if (next && next - streak === 1) return `Encore une séance et tu atteins ${next} de suite !`;
  return `Fais ta séance pour passer à ${streak + 1} de suite.`;
}

/** Message de l'écran de fin de séance. */
export function celebration(streak: number, best: number, previousBest: number): { title: string; text: string; record: boolean; milestone: boolean } {
  const milestone = (MILESTONES as readonly number[]).includes(streak);
  const record = streak > 1 && streak > previousBest && streak >= best;
  if (milestone) return { title: `Palier ${streak} atteint !`, text: 'Ce genre de régularité, c’est ce qui évite les blessures.', record, milestone };
  if (record) return { title: 'Nouveau record !', text: `Ta meilleure série : ${plural(streak, 'séance')} d’affilée.`, record, milestone };
  if (streak <= 1) return { title: 'Séance validée !', text: 'Première pierre posée. Reviens demain pour lancer ta série.', record, milestone };
  const next = nextMilestone(streak);
  return {
    title: 'Séance validée !',
    text: next ? `Plus que ${plural(next - streak, 'séance')} avant le palier ${next}.` : 'Tu es une machine. Continue comme ça.',
    record,
    milestone,
  };
}

/** Phrase d'action sous la note de récupération (feu vert / orange / rouge). Jamais de reproche. */
export function recoveryAdvice(level: 'good' | 'warn' | 'bad'): string {
  if (level === 'good') return 'Tu es prêt. Garde le rythme.';
  if (level === 'warn') return 'Fais ta séance aujourd’hui pour remonter.';
  return 'Ton corps a besoin de toi : une courte séance aujourd’hui.';
}
