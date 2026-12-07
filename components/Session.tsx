'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui';
import { buildSession, type SessionTemplate } from '@/lib/program';
import type { PlayerData } from '@/lib/store';

type Phase = 'overview' | 'work' | 'rest' | 'done';

function beep(enabled: boolean, freq = 880) {
  if (!enabled) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
    o.onended = () => ctx.close();
  } catch {
    /* audio indisponible */
  }
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function SessionPage({ data, tpl, onExit, onComplete }: { data: PlayerData; tpl: SessionTemplate; onExit: () => void; onComplete: () => void }) {
  const { exercises, rounds, minutes } = useMemo(() => buildSession(data, tpl), [data, tpl]);
  const steps = useMemo(() => Array.from({ length: rounds }, (_, r) => exercises.map((e) => ({ ...e, round: r + 1 }))).flat(), [exercises, rounds]);
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const { sound, vibration, restSeconds } = data.settings;
  const completedRef = useRef(false);

  const current = steps[idx];

  const goWork = (i: number) => {
    setIdx(i);
    setLeft(steps[i].seconds);
    setPhase('work');
    setPaused(false);
  };

  const next = () => {
    if (idx + 1 >= steps.length) {
      setPhase('done');
      return;
    }
    if (phase === 'work' && restSeconds > 0) {
      setPhase('rest');
      setLeft(restSeconds);
    } else {
      goWork(idx + 1);
    }
  };

  useEffect(() => {
    if (phase !== 'work' && phase !== 'rest') return;
    if (paused) return;
    if (left <= 0) {
      beep(sound, phase === 'work' ? 660 : 990);
      if (vibration && 'vibrate' in navigator) navigator.vibrate(200);
      if (phase === 'rest') goWork(idx + 1);
      else next();
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left, paused]);

  useEffect(() => {
    if (phase === 'done' && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [phase, onComplete]);

  if (phase === 'overview') {
    return (
      <div className="session">
        <header className="session__head">
          <span className="pill pill--tag">{tpl.tag}</span>
          <h1 className="page-title">{tpl.name}</h1>
          <p className="muted">{tpl.goal}</p>
          <div className="today__meta">
            <span className="pill">
              <Icon name="clock" /> ~{minutes} min
            </span>
            <span className="pill">
              {rounds} tour{rounds > 1 ? 's' : ''}
            </span>
            <span className="pill">Repos {restSeconds} s</span>
          </div>
        </header>
        <ol className="exlist">
          {exercises.map((e, i) => (
            <li key={e.id + i} className="exlist__item">
              <span className="exlist__num">{i + 1}</span>
              <div>
                <strong>{e.name}</strong>
                <p>{e.how}</p>
                <div className="exlist__meta">
                  <span>{e.reps ?? fmt(e.seconds)}</span>
                  {e.isVariant && <span className="badge">Variante · remplace « {e.originalName} »</span>}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="sticky-actions">
          <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => goWork(0)}>
            <Icon name="play" /> Lancer la séance
          </button>
          <button type="button" className="btn btn--ghost btn--block" onClick={onExit}>
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="session session--done">
        <div className="done__badge" aria-hidden="true">
          ✓
        </div>
        <h1 className="page-title">Séance terminée !</h1>
        <p className="muted">Bien joué. Ta séance est enregistrée : un point vert apparaît sur ton calendrier.</p>
        <button type="button" className="btn btn--primary btn--block btn--lg" onClick={onExit}>
          Retour à l'accueil
        </button>
      </div>
    );
  }

  const total = phase === 'rest' ? restSeconds : current.seconds;
  const pct = total ? ((total - left) / total) * 100 : 0;
  const upcoming = steps[idx + 1];

  return (
    <div className="session session--live">
      <div className="live__progress" aria-hidden="true">
        <span style={{ width: `${((idx + (phase === 'rest' ? 1 : 0)) / steps.length) * 100}%` }} />
      </div>
      <p className="live__count">
        Exercice {Math.min(idx + 1, steps.length)}/{steps.length}
        {rounds > 1 && ` · Tour ${current.round}/${rounds}`}
      </p>

      {phase === 'rest' ? (
        <>
          <p className="live__phase">Récupère</p>
          <h1 className="live__name">À suivre : {upcoming?.name}</h1>
        </>
      ) : (
        <>
          <p className="live__phase">{current.isVariant ? 'Variante' : 'En cours'}</p>
          <h1 className="live__name">{current.name}</h1>
          <p className="live__how">{current.how}</p>
          {current.reps && <p className="live__reps">{current.reps}</p>}
        </>
      )}

      <div className={phase === 'rest' ? 'timer timer--rest' : 'timer'} role="timer" aria-live="off">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className="timer__track" />
          <circle cx="60" cy="60" r="52" className="timer__value" strokeLinecap={pct > 0 ? 'round' : 'butt'} strokeDasharray={`${(pct / 100) * 326.7} 326.7`} />
        </svg>
        <span>{fmt(Math.max(0, left))}</span>
      </div>

      <div className="live__actions">
        <button type="button" className="btn btn--ghost" onClick={() => setPaused((p) => !p)}>
          {paused ? 'Reprendre' : 'Pause'}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => (phase === 'rest' ? goWork(idx + 1) : next())}>
          {phase === 'rest' ? 'Passer le repos' : idx + 1 >= steps.length ? 'Terminer' : 'Exercice suivant'}
        </button>
      </div>
      <button type="button" className="link-btn live__quit" onClick={onExit}>
        Quitter la séance
      </button>
    </div>
  );
}
