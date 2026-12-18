'use client';

// Éléments communs aux deux lecteurs de séance (tours classiques et blocs du programme 45 min).

import { useEffect, useState } from 'react';
import { Icon } from './ui';
import { currentStreak, type SessionTemplate } from '@/lib/program';
import type { PlayerData } from '@/lib/store';

export interface SessionProps {
  data: PlayerData;
  tpl: SessionTemplate;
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

/** Écran de fin commun aux deux lecteurs : bravo, durée réelle, série, ressenti. */
export function SessionDone({ data, startedAt, count, onExit, onFeedback }: { data: PlayerData; startedAt: number; count: number; onExit: () => void; onFeedback: (value: number) => void }) {
  const [feeling, setFeeling] = useState<number | null>(null);
  const realMin = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  const streak = currentStreak(data);
  return (
    <div className="session session--done">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
      <div className="done__badge" aria-hidden="true">
        <Icon name="check" size={52} />
      </div>
      <h1 className="page-title">Séance validée !</h1>
      <p className="muted">Un point vert de plus sur ton calendrier.</p>
      <dl className="facts facts--center">
        <div>
          <dt>Durée</dt>
          <dd>{realMin} min</dd>
        </div>
        <div>
          <dt>Exercices</dt>
          <dd>{count}</dd>
        </div>
        <div>
          <dt>Série</dt>
          <dd>
            {streak} <Icon name="flame" size={16} />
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
        Retour à l'accueil
      </button>
    </div>
  );
}
