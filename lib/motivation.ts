// Couche motivation : série, record, paliers et messages d'encouragement.
// Règle de série identique à currentStreak : les jours de repos ne la cassent pas,
// la séance du jour pas encore faite non plus, et une séance manquée par semaine (joker) non plus.
import { currentStreak, jokerAvailable, sessionForDate } from './program';
import { addDays, startOfWeek, toISO, type PlayerData } from './store';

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
  const jokers = new Set<string>();
  for (let d = new Date(first + 'T12:00:00'); toISO(d) <= todayIso; d = addDays(d, 1)) {
    const iso = toISO(d);
    if (done.has(iso)) {
      run++;
      best = Math.max(best, run);
    } else if (sessionForDate(data, d) && iso !== todayIso) {
      const week = toISO(startOfWeek(d));
      if (jokers.has(week)) run = 0;
      else jokers.add(week);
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
  /** joker de la semaine encore disponible */
  joker: boolean;
}

export function streakInfo(data: PlayerData, today = new Date()): StreakInfo {
  const streak = currentStreak(data, today);
  return {
    streak,
    best: bestStreak(data, today),
    doneToday: data.completed.includes(toISO(today)),
    plannedToday: !!sessionForDate(data, today),
    next: nextMilestone(streak),
    joker: jokerAvailable(data, today),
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

/**
 * Phrase sous l'anneau de régularité (séances faites ou manquées cette semaine).
 * Elle parle de régularité, jamais de forme physique, et ne fait jamais de reproche.
 */
export function regularityAdvice(level: 'good' | 'warn' | 'bad', joker: boolean): string {
  if (level === 'good') return joker ? 'Semaine régulière. Continue comme ça.' : 'Joker utilisé cette semaine, ta série tient.';
  if (level === 'warn') return 'Une séance aujourd’hui et tu repars.';
  return 'Chaque séance compte : reprends aujourd’hui, sans pression.';
}
