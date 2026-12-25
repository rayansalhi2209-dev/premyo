'use client';

// Éléments communs aux deux lecteurs de séance (tours classiques et blocs des programmes 30 et 45 min).

import { useEffect, useState } from 'react';
import { Icon } from './ui';
import { ExerciseAnim } from './ExerciseAnim';
import { currentStreak, dayState, type SessionTemplate } from '@/lib/program';
import { bestStreak, celebration } from '@/lib/motivation';
import { addDays, startOfWeek, toISO, type PlayerData } from '@/lib/store';

const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export interface SessionProps {
  data: PlayerData;
  tpl: SessionTemplate;
  /** Arrivée depuis la barre « Reprendre » : reprendre directement la séance en cours. */
  resume?: boolean;
  onExit: () => void;
  onComplete: () => void;
  onFeedback: (value: number) => void;
}

const FEELINGS = [
  { v: 1, label: 'Très dur' },
  { v: 2, label: 'Dur' },
  { v: 3, label: 'Correct' },
  { v: 4, label: 'Facile' },
  { v: 5, label: 'Très facile' },
];

let audioCtx: AudioContext | null = null;
export function beep(enabled: boolean, freq = 880, ms = 160) {
  if (!enabled) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = audioCtx ?? new Ctx();
    const ctx = audioCtx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000);
  } catch {
    /* audio indisponible */
  }
}

/**
 * Coup de sifflet d'arbitre, généré par le code (aucun fichier son) : une note aiguë
 * « roulée » par la bille du sifflet (modulation rapide du volume).
 * 1 coup court au coup d'envoi, 3 au coup de sifflet final (le dernier plus long).
 */
export function whistle(enabled: boolean, count = 1) {
  if (!enabled) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = audioCtx ?? new Ctx();
    const ctx = audioCtx;
    for (let i = 0; i < count; i++) {
      const t0 = ctx.currentTime + 0.05 + i * 0.42;
      const len = count > 1 && i === count - 1 ? 0.85 : 0.28;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(2750, t0);
      o.frequency.linearRampToValueAtTime(2900, t0 + 0.06);
      lfo.frequency.value = 32;
      depth.gain.value = 0.05;
      lfo.connect(depth).connect(g.gain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      g.gain.setValueAtTime(0.12, t0 + len - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      lfo.start(t0);
      o.stop(t0 + len + 0.02);
      lfo.stop(t0 + len + 0.02);
    }
  } catch {
    /* audio indisponible */
  }
}

export function buzz(enabled: boolean, pattern: number | number[]) {
  if (enabled && 'vibrate' in navigator) navigator.vibrate(pattern);
}

/** Garde l'écran allumé pendant la séance (si le navigateur le permet). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = () =>
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (cancelled) l.release();
          else lock = l;
        })
        .catch(() => {});
    request();
    const onVis = () => document.visibilityState === 'visible' && request();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => {});
    };
  }, [active]);
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Écran de fin commun aux deux lecteurs : la flamme et la série qui monte d'un cran,
 * un message selon le palier ou le record, la semaine, puis le ressenti.
 * `prevBest` : record avant la séance (capturé au lancement), pour savoir s'il vient d'être battu.
 */
export function SessionDone({
  data,
  startedAt,
  count,
  prevBest,
  onExit,
  onFeedback,
}: {
  data: PlayerData;
  startedAt: number;
  count: number;
  prevBest: number;
  onExit: () => void;
  onFeedback: (value: number) => void;
}) {
  const [feeling, setFeeling] = useState<number | null>(null);
  const streakNow = currentStreak(data);
  // La série « monte » d'un cran sous les yeux du joueur.
  const [streakShown, setStreakShown] = useState(() => Math.max(0, streakNow - 1));
  useEffect(() => {
    setStreakShown(Math.max(0, streakNow - 1));
    const t = setTimeout(() => setStreakShown(streakNow), 650);
    return () => clearTimeout(t);
  }, [streakNow]);
  const realMin = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  const best = bestStreak(data);
  const msg = celebration(streakNow, best, prevBest);
  const today = new Date();
  const monday = startOfWeek(today);
  return (
    <div className="session session--done">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
      <div className="win">
        <div className="win__hero" aria-hidden="true">
          <ExerciseAnim id="squatSaut" label="L’athlète PREMYO saute de joie" className="exanim exanim--win" />
        </div>
        <p className="win__count" aria-hidden="true">
          <span className="win__flame">
            <Icon name="flame" size={40} filled />
          </span>
          <b key={streakShown}>{streakShown}</b>
        </p>
        <p className="win__unit">{streakNow > 1 ? 'séances de suite' : 'séance de suite'}</p>
        <span className="sr-only">
          Série : {streakNow} séance{streakNow > 1 ? 's' : ''} de suite.
        </span>
        {msg.record && msg.milestone && <span className="win__badge">Nouveau record</span>}
        <h1 className="win__title">
          <Icon name="flag" size={22} /> Coup de sifflet final
        </h1>
        <p className="win__sub">{msg.title}</p>
        <p className="win__text">{msg.text}</p>
      </div>

      <ol className="win__week" aria-label="Ta semaine">
        {WEEK_LETTERS.map((l, i) => {
          const d = addDays(monday, i);
          const st = dayState(data, d, today);
          const ok = st === 'done' || st === 'rest-done';
          const isToday = toISO(d) === toISO(today);
          return (
            <li key={i} className={['win__day', ok && 'win__day--ok', st === 'missed' && 'win__day--missed', isToday && 'win__day--today'].filter(Boolean).join(' ')}>
              <span aria-hidden="true">{l}</span>
              <i aria-hidden="true">{ok && <Icon name="check" size={14} />}</i>
            </li>
          );
        })}
      </ol>

      <dl className="wk-stats wk-stats--3">
        <div>
          <dt>Durée</dt>
          <dd>{realMin} min</dd>
        </div>
        <div>
          <dt>Exercices</dt>
          <dd>{count}</dd>
        </div>
        <div>
          <dt>Record</dt>
          <dd>
            {best} <Icon name="flame" size={16} filled />
          </dd>
        </div>
      </dl>

      <fieldset className="feel">
        <legend>Comment tu te sens ?</legend>
        <div className="feel__row">
          {FEELINGS.map((f) => (
            <button
              key={f.v}
              type="button"
              className={feeling === f.v ? 'feel__btn feel__btn--on' : 'feel__btn'}
              aria-pressed={feeling === f.v}
              onClick={() => {
                setFeeling(f.v);
                onFeedback(f.v);
              }}
            >
              <span className="feel__bar" aria-hidden="true" style={{ ['--h' as string]: `${f.v * 20}%` }} />
              {f.label}
            </button>
          ))}
        </div>
        {feeling && (
          <p className="feel__thanks" role="status">
            Noté, merci !
          </p>
        )}
      </fieldset>

      <button type="button" className="btn btn--primary btn--block btn--lg" onClick={onExit}>
        Continuer
      </button>
    </div>
  );
}
