// Programme PREMYO : séances prédéfinies, exercices et variantes selon le matériel.
import { DAYS, type Day, type Duration, type EquipmentId, type PlayerData, addDays, dayIndex, startOfWeek, toISO } from './store';
import { type Block45, type CoachDuration, type DayCode, type Session45, DAY_CODES, coachDuration, coachProgram, dayLabel } from './program45';

export interface Exercise {
  id: string;
  name: string;
  how: string;
  /** durée de travail en secondes (par tour) */
  seconds: number;
  /** consigne affichée à la place du minuteur (ex. « 2 × 10 répétitions ») */
  reps?: string;
  needs?: EquipmentId;
  /** variante prévue si le matériel n'est pas disponible */
  variant?: Omit<Exercise, 'id' | 'needs' | 'variant'>;
}

export interface SessionTemplate {
  id: string;
  name: string;
  tag: 'Prévention' | 'Récupération' | 'Mobilité';
  goal: string;
  exercises: Exercise[];
  /** Séance d'un programme du préparateur (30 ou 45 min) : déroulé en blocs (échauffement, travail en séries, mobilité…) */
  blocks?: Block45[];
  day?: DayCode;
}

const TAG_45: Record<DayCode, SessionTemplate['tag']> = {
  'J+1': 'Récupération',
  'J+2': 'Prévention',
  'J-4': 'Prévention',
  'J-3': 'Prévention',
  'J-2': 'Prévention',
  'J-1': 'Mobilité',
  J: 'Mobilité',
};

const EX: Record<string, Exercise> = {
  velo: {
    id: 'velo',
    name: "Vélo d'appartement",
    how: 'Pédalage souple, résistance faible. Respiration calme, tu dois pouvoir parler.',
    seconds: 300,
    needs: 'velo',
    variant: {
      name: 'Marche active sur place',
      how: 'Monte les genoux sans forcer, balance les bras. Rythme régulier et respiration calme.',
      seconds: 240,
    },
  },
  rouleauQuadri: {
    id: 'rouleauQuadri',
    name: 'Rouleau — quadriceps',
    how: 'Face au sol, rouleau sous les cuisses. Va-et-vient lent de la hanche au genou, sans rouler sur la rotule.',
    seconds: 60,
    needs: 'rouleau',
    variant: {
      name: 'Auto-massage des quadriceps',
      how: 'Assis, masse le dessus des cuisses avec les paumes, de bas en haut, en appuyant progressivement.',
      seconds: 60,
    },
  },
  rouleauMollets: {
    id: 'rouleauMollets',
    name: 'Rouleau — mollets & ischios',
    how: "Assis, rouleau sous les mollets puis sous l'arrière des cuisses. Mouvements lents, insiste sur les points tendus.",
    seconds: 90,
    needs: 'rouleau',
    variant: {
      name: 'Étirement mollets au mur',
      how: 'Mains au mur, une jambe tendue derrière, talon au sol. 30 s par jambe, puis genou légèrement fléchi.',
      seconds: 90,
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic hamstring (assisté)',
    how: "À genoux, chevilles bloquées sous un canapé. Descends le buste lentement en gardant le dos droit, rattrape-toi avec les mains.",
    seconds: 45,
    reps: '5 répétitions lentes',
  },
  pontElastique: {
    id: 'pontElastique',
    name: 'Pont fessier avec élastique',
    how: 'Élastique au-dessus des genoux, pieds à plat. Monte le bassin en écartant les genoux, tiens 2 s en haut.',
    seconds: 45,
    reps: '12 répétitions',
    needs: 'elastique',
    variant: {
      name: 'Pont fessier unilatéral',
      how: 'Une jambe tendue en l’air, monte le bassin avec l’autre. Garde le bassin bien horizontal.',
      seconds: 45,
      reps: '8 répétitions par jambe',
    },
  },
  copenhague: {
    id: 'copenhague',
    name: 'Copenhague (adducteurs)',
    how: 'Sur le côté, genou du dessus posé sur une chaise. Monte le bassin et tiens la position, corps aligné.',
    seconds: 40,
    reps: '20 s par côté',
  },
  fentesHalteres: {
    id: 'fentesHalteres',
    name: 'Fentes arrière avec haltères',
    how: 'Un haltère dans chaque main, recule une jambe et descends le genou près du sol. Genou avant aligné avec le pied.',
    seconds: 60,
    reps: '8 répétitions par jambe',
    needs: 'halteres',
    variant: {
      name: 'Fentes arrière au poids du corps',
      how: 'Mains sur les hanches, recule une jambe et descends lentement. Pousse sur le talon avant pour remonter.',
      seconds: 60,
      reps: '10 répétitions par jambe',
    },
  },
  equilibre: {
    id: 'equilibre',
    name: 'Équilibre unipodal',
    how: 'Sur une jambe, genou légèrement fléchi. Ferme les yeux si c’est trop facile. Change de jambe à mi-temps.',
    seconds: 60,
  },
  mollets: {
    id: 'mollets',
    name: 'Montées sur pointes',
    how: 'Sur une marche, monte sur la pointe des pieds puis descends le talon sous le niveau de la marche, lentement.',
    seconds: 45,
    reps: '15 répétitions',
  },
  monsterWalk: {
    id: 'monsterWalk',
    name: 'Marche latérale élastique',
    how: 'Élastique aux chevilles, demi-squat. Pas chassés latéraux en gardant la tension, 10 pas de chaque côté.',
    seconds: 45,
    needs: 'elastique',
    variant: {
      name: 'Pas chassés en demi-squat',
      how: 'Sans élastique, garde le demi-squat et pousse fort avec la jambe d’appui. 10 pas de chaque côté.',
      seconds: 45,
    },
  },
  gainageFace: {
    id: 'gainageFace',
    name: 'Gainage face',
    how: 'Sur les avant-bras, corps aligné des épaules aux chevilles. Serre les fessiers, ne creuse pas le dos.',
    seconds: 40,
  },
  gainageLat: {
    id: 'gainageLat',
    name: 'Gainage latéral',
    how: "Sur un avant-bras, bassin haut. 20 s de chaque côté.",
    seconds: 40,
  },
  deadBug: {
    id: 'deadBug',
    name: 'Dead bug',
    how: 'Sur le dos, bras et jambes en l’air. Allonge un bras et la jambe opposée sans décoller le bas du dos.',
    seconds: 45,
    reps: '10 répétitions',
  },
  rowHalteres: {
    id: 'rowHalteres',
    name: 'Rowing haltère',
    how: 'Une main sur une chaise, dos plat. Tire l’haltère vers la hanche, coude près du corps.',
    seconds: 45,
    reps: '10 par bras',
    needs: 'halteres',
    variant: {
      name: 'Superman',
      how: 'À plat ventre, décolle bras et jambes du sol, tiens 2 s puis relâche.',
      seconds: 45,
      reps: '12 répétitions',
    },
  },
  hanche9090: {
    id: 'hanche9090',
    name: 'Mobilité hanche 90/90',
    how: 'Assis, jambes pliées à 90°. Bascule les genoux d’un côté à l’autre, buste droit.',
    seconds: 60,
  },
  fenteEtirement: {
    id: 'fenteEtirement',
    name: 'Étirement psoas en fente',
    how: 'Genou arrière au sol, pousse le bassin vers l’avant, bras levé du même côté. 30 s par côté.',
    seconds: 60,
  },
  chatVache: {
    id: 'chatVache',
    name: 'Chat-vache',
    how: 'À quatre pattes, enroule le dos en expirant puis creuse en inspirant. Mouvement lent.',
    seconds: 45,
  },
  rotationThoracique: {
    id: 'rotationThoracique',
    name: 'Ouverture thoracique',
    how: 'Allongé sur le côté, genoux pliés. Ouvre le bras du dessus vers l’arrière en suivant la main du regard.',
    seconds: 60,
  },
  chevilles: {
    id: 'chevilles',
    name: 'Mobilité chevilles',
    how: 'Face au mur, pied à 10 cm. Amène le genou vers le mur sans décoller le talon. 10 par côté.',
    seconds: 45,
  },
  elastiqueIschios: {
    id: 'elastiqueIschios',
    name: 'Étirement ischios à l’élastique',
    how: 'Sur le dos, élastique sous le pied, monte la jambe tendue jusqu’à sentir l’étirement. 30 s par jambe.',
    seconds: 60,
    needs: 'elastique',
    variant: {
      name: 'Étirement ischios au sol',
      how: 'Sur le dos, attrape l’arrière de la cuisse avec les mains et tends la jambe progressivement. 30 s par jambe.',
      seconds: 60,
    },
  },
  respiration: {
    id: 'respiration',
    name: 'Respiration de récupération',
    how: 'Allongé, jambes surélevées. Inspire 4 s, expire 6 s. Relâche tout le corps.',
    seconds: 90,
  },
  activation: {
    id: 'activation',
    name: 'Montées de genoux & talons-fesses',
    how: 'Alterne 15 s de montées de genoux et 15 s de talons-fesses, sans forcer.',
    seconds: 60,
  },
  squatSaut: {
    id: 'squatSaut',
    name: 'Squats dynamiques',
    how: 'Squat contrôlé, remontée explosive sur la pointe des pieds. Réveille les jambes sans t’épuiser.',
    seconds: 30,
    reps: '8 répétitions',
  },
};

export const SESSIONS: Record<string, SessionTemplate> = {
  recup: {
    id: 'recup',
    name: 'Récupération post-match',
    tag: 'Récupération',
    goal: 'Relancer la circulation et relâcher les jambes après le match.',
    exercises: [EX.velo, EX.rouleauQuadri, EX.rouleauMollets, EX.elastiqueIschios, EX.hanche9090, EX.chatVache, EX.fenteEtirement, EX.respiration],
  },
  ischios: {
    id: 'ischios',
    name: 'Prévention — Ischios & adducteurs',
    tag: 'Prévention',
    goal: 'Renforcer les zones les plus touchées chez le footballeur.',
    exercises: [EX.activation, EX.nordic, EX.copenhague, EX.pontElastique, EX.fentesHalteres, EX.monsterWalk, EX.elastiqueIschios, EX.respiration],
  },
  chevilles: {
    id: 'chevilles',
    name: 'Prévention — Chevilles & genoux',
    tag: 'Prévention',
    goal: 'Stabiliser les appuis pour limiter entorses et douleurs au genou.',
    exercises: [EX.chevilles, EX.equilibre, EX.mollets, EX.monsterWalk, EX.fentesHalteres, EX.pontElastique, EX.rouleauMollets, EX.respiration],
  },
  mobilite: {
    id: 'mobilite',
    name: 'Mobilité — Hanches & dos',
    tag: 'Mobilité',
    goal: 'Gagner en amplitude pour courir, frapper et changer de direction.',
    exercises: [EX.chatVache, EX.hanche9090, EX.fenteEtirement, EX.rotationThoracique, EX.chevilles, EX.elastiqueIschios, EX.rouleauQuadri, EX.respiration],
  },
  gainage: {
    id: 'gainage',
    name: 'Gainage & stabilité',
    tag: 'Prévention',
    goal: 'Un tronc solide pour protéger le dos et mieux transmettre la force.',
    exercises: [EX.activation, EX.gainageFace, EX.gainageLat, EX.deadBug, EX.rowHalteres, EX.pontElastique, EX.equilibre, EX.chatVache],
  },
  activation: {
    id: 'activation',
    name: 'Activation jour de match',
    tag: 'Mobilité',
    goal: 'Réveiller le corps sans fatigue avant la rencontre.',
    exercises: [EX.chatVache, EX.hanche9090, EX.chevilles, EX.activation, EX.monsterWalk, EX.squatSaut, EX.equilibre, EX.respiration],
  },
};

/** Nombre de séances prévues par semaine : 7 avec un programme du préparateur (30 ou 45 min), sinon 6 (une journée de repos). */
export function sessionsPerWeek(data: PlayerData): number {
  return coachProgram(data) ? 7 : 6;
}

/**
 * Plan de la semaine : 6 séances + 1 jour de repos.
 * - jour de match : activation
 * - lendemain du match : récupération
 * - surlendemain : repos (ou le premier jour suivant sans entraînement)
 * - jours d'entraînement : prévention (alternée ischios / chevilles)
 * - autres jours : mobilité puis gainage
 */
export function weekPlan(data: PlayerData): (SessionTemplate | null)[] {
  const matchIdx = data.schedule?.matchDay ? DAYS.indexOf(data.schedule.matchDay as Day) : 5; // samedi par défaut
  const coach = coachProgram(data);
  if (coach) return weekPlanCoach(coach, coachDuration(data)!, matchIdx);
  const plan: (SessionTemplate | null | undefined)[] = new Array(7).fill(undefined);
  plan[matchIdx] = SESSIONS.activation;
  plan[(matchIdx + 1) % 7] = SESSIONS.recup;
  // Repos : le surlendemain du match, sauf si c'est un jour d'entraînement —
  // on prend alors le premier jour libre suivant (sans entraînement).
  const trainingSet = new Set((data.schedule?.trainingDays ?? []).map((d) => DAYS.indexOf(d)));
  let restIdx = (matchIdx + 2) % 7;
  for (let k = 2; k < 7; k++) {
    const i = (matchIdx + k) % 7;
    if (plan[i] === undefined && !trainingSet.has(i)) {
      restIdx = i;
      break;
    }
  }
  if (plan[restIdx] === undefined) plan[restIdx] = null;

  const training = (data.schedule?.trainingDays ?? []).map((d) => DAYS.indexOf(d)).sort((a, b) => a - b);
  let prevention = 0;
  for (const i of training) {
    if (plan[i] === undefined) {
      plan[i] = prevention++ % 2 === 0 ? SESSIONS.ischios : SESSIONS.chevilles;
    }
  }
  const fillers = [SESSIONS.mobilite, SESSIONS.gainage];
  let f = 0;
  for (let i = 0; i < 7; i++) {
    if (plan[i] === undefined) plan[i] = fillers[f++ % 2];
  }
  return plan as (SessionTemplate | null)[];
}

/**
 * Programmes 30 et 45 min du préparateur : une séance chaque jour, J+1 le lendemain du match et ainsi de suite
 * jusqu'au Jour J. Les entraînements en club ne changent pas le plan (choix du préparateur).
 */
function weekPlanCoach(sessions: Session45[], duration: CoachDuration, matchIdx: number): SessionTemplate[] {
  const plan: SessionTemplate[] = new Array(7);
  for (const s of sessions) {
    // J+1 → 1 jour après le match … J-1 → 6 jours après, Jour J → le jour même
    const offset = (DAY_CODES.indexOf(s.day) + 1) % 7;
    plan[(matchIdx + offset) % 7] = {
      id: `j${duration}:${s.day}`,
      name: s.title,
      tag: TAG_45[s.day],
      goal: `${s.day === 'J' ? 'Jour J' : s.day} · ${dayLabel(s.day)}`,
      exercises: [],
      blocks: s.blocks,
      day: s.day,
    };
  }
  return plan;
}

/** Retrouve une séance par son identifiant (lien /seance?s=…), y compris celles des programmes 30 et 45 min. */
export function sessionById(data: PlayerData, id: string): SessionTemplate | null {
  return SESSIONS[id] ?? weekPlan(data).find((s) => s?.id === id) ?? null;
}

export function sessionForDate(data: PlayerData, date: Date): SessionTemplate | null {
  return weekPlan(data)[dayIndex(date)];
}

/** Nombre d'exercices selon le temps disponible (le nombre de tours est calculé pour coller à la durée). */
export function exerciseCount(duration: Duration | 0): number {
  return duration === 15 ? 6 : 8;
}

export interface ResolvedExercise extends Omit<Exercise, 'variant'> {
  isVariant: boolean;
  originalName?: string;
}

/** Applique le format et remplace les exercices dont le matériel manque par leur variante. */
export function buildSession(data: PlayerData, tpl: SessionTemplate): { exercises: ResolvedExercise[]; rounds: number; minutes: number } {
  if (tpl.blocks) return { exercises: [], rounds: 1, minutes: Math.round(tpl.blocks.reduce((s, b) => s + b.seconds, 0) / 60) };
  const owned = new Set(data.availability?.noEquipment ? [] : data.availability?.equipment ?? []);
  const target = (data.availability?.duration || 15) * 60;
  const exercises = tpl.exercises.slice(0, exerciseCount(data.availability?.duration ?? 15)).map<ResolvedExercise>((ex) => {
    if (ex.needs && !owned.has(ex.needs) && ex.variant) {
      return { id: ex.id, ...ex.variant, isVariant: true, originalName: ex.name };
    }
    const { variant: _v, ...rest } = ex;
    return { ...rest, isVariant: false };
  });
  const rest = data.settings.restSeconds;
  const perRound = exercises.reduce((s, e) => s + e.seconds + rest, 0);
  const rounds = Math.min(4, Math.max(1, Math.round(target / perRound)));
  const total = perRound * rounds;
  return { exercises, rounds, minutes: Math.max(5, Math.round(total / 60)) };
}

export type RecoveryLevel = 'good' | 'warn' | 'bad';

/** Niveau selon le nombre de séances manquées : 0-1 excellente, 2-3 correcte, au-delà à relancer. */
export function recoveryLevel(score: number, total = 6): { level: RecoveryLevel; label: string } {
  if (score >= total - 1) return { level: 'good', label: 'Excellente' };
  if (score >= total - 3) return { level: 'warn', label: 'Correcte' };
  return { level: 'bad', label: 'À relancer' };
}

export type DayState = 'done' | 'missed' | 'planned' | 'rest' | 'rest-done';

/** État d'un jour du calendrier par rapport au programme. */
export function dayState(data: PlayerData, date: Date, today = new Date()): DayState {
  const iso = toISO(date);
  const done = data.completed.includes(iso);
  const planned = sessionForDate(data, date);
  if (!planned) return done ? 'rest-done' : 'rest';
  if (done) return 'done';
  return iso < toISO(today) && iso >= toISO(new Date(data.createdAt)) ? 'missed' : 'planned';
}

/**
 * Série en cours : nombre de séances prévues réalisées d'affilée (les jours de repos ne cassent pas la série,
 * et la séance du jour non encore faite non plus).
 */
export function currentStreak(data: PlayerData, today = new Date()): number {
  const done = new Set(data.completed);
  // Joker : une séance manquée par semaine (lundi → dimanche) ne casse pas la série.
  const jokers = new Set<string>();
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = addDays(today, -i);
    const iso = toISO(d);
    const planned = sessionForDate(data, d);
    if (done.has(iso)) streak++;
    else if (!planned) continue;
    else if (i === 0) continue;
    else {
      const week = toISO(startOfWeek(d));
      if (jokers.has(week)) break;
      jokers.add(week);
    }
  }
  return streak;
}

/** Le joker de la semaine est-il encore disponible (aucune séance manquée depuis lundi) ? */
export function jokerAvailable(data: PlayerData, today = new Date()): boolean {
  const start = startOfWeek(today);
  for (let i = 0; i < dayIndex(today); i++) if (dayState(data, addDays(start, i), today) === 'missed') return false;
  return true;
}

/**
 * Récupération de la semaine : séances réalisées (`done`) sur séances déjà passées (`total`).
 * Lundi réalisée : 1/1 ; lundi et mardi réalisées : 2/2 ; lundi manquée puis mardi réalisée : 1/2.
 * La séance du jour n'entre dans le total qu'une fois réalisée (elle n'est pas encore manquée).
 * `done` ne compte que les séances prévues : une séance bonus un jour de repos n'entre pas dans le total.
 * `score` (séances prévues de la semaine moins les manquées) donne le niveau : Excellente, Correcte, À relancer.
 */
export function recoveryScore(data: PlayerData, today = new Date()): { score: number; missed: number; done: number; total: number } {
  const plan = weekPlan(data);
  const start = startOfWeek(today);
  const done = new Set(data.completed);
  let missed = 0;
  let doneCount = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const iso = toISO(d);
    if (done.has(iso) && plan[i]) doneCount++;
    // une séance n'est « manquée » que si le joueur était déjà inscrit ce jour-là
    if (i < dayIndex(today) && plan[i] && !done.has(iso) && iso >= toISO(new Date(data.createdAt))) missed++;
  }
  return { score: Math.max(0, sessionsPerWeek(data) - missed), missed, done: doneCount, total: doneCount + missed };
}
