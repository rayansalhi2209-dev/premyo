'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, tagIcon } from './ui';
import { ExerciseAnim, animKey } from './ExerciseAnim';
import { buildSession, currentStreak, dayState, type SessionTemplate } from '@/lib/program';
import { bestStreak, celebration } from '@/lib/motivation';
import { EQUIPMENT, addDays, startOfWeek, toISO, type PlayerData } from '@/lib/store';

const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

type Phase = 'overview' | 'ready' | 'work' | 'rest' | 'done';

const FEELINGS = [
  { v: 1, label: 'Très dur' },
  { v: 2, label: 'Dur' },
  { v: 3, label: 'Correct' },
  { v: 4, label: 'Facile' },
  { v: 5, label: 'Très facile' },
];

let audioCtx: AudioContext | null = null;
function beep(enabled: boolean, freq = 880, ms = 160) {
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

function buzz(enabled: boolean, pattern: number | number[]) {
  if (enabled && 'vibrate' in navigator) navigator.vibrate(pattern);
}

/** Garde l'écran allumé pendant la séance (si le navigateur le permet). */
function useWakeLock(active: boolean) {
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

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function SessionPage({
  data,
  tpl,
  onExit,
  onComplete,
  onFeedback,
}: {
  data: PlayerData;
  tpl: SessionTemplate;
  onExit: () => void;
  onComplete: () => void;
  onFeedback: (value: number) => void;
}) {
  // Le contenu de la séance est figé au lancement (la validation ne doit pas le recalculer).
  const [{ exercises, rounds, minutes }] = useState(() => buildSession(data, tpl));
  const steps = useMemo(() => Array.from({ length: rounds }, (_, r) => exercises.map((e) => ({ ...e, round: r + 1 }))).flat(), [exercises, rounds]);
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [openEx, setOpenEx] = useState<number | null>(null);
  const [feeling, setFeeling] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  // Record avant cette séance, pour savoir si on vient de le battre.
  const [prevBest] = useState(() => bestStreak(data));
  const streakNow = currentStreak(data);
  // La série « monte » d'un cran sous les yeux du joueur à l'écran de fin.
  const [streakShown, setStreakShown] = useState(0);
  const { sound, vibration, restSeconds } = data.settings;
  const completedRef = useRef(false);
  const startedAt = useRef(0);
  const live = phase === 'ready' || phase === 'work' || phase === 'rest';
  useWakeLock(live);

  const needed = useMemo(() => {
    const ids = new Set(exercises.filter((e) => e.needs && !e.isVariant).map((e) => e.needs!));
    return EQUIPMENT.filter((e) => ids.has(e.id)).map((e) => e.label);
  }, [exercises]);

  const current = steps[idx];

  const goWork = useCallback(
    (i: number) => {
      setIdx(i);
      setLeft(steps[i].seconds);
      setPhase('work');
      setPaused(false);
    },
    [steps],
  );

  const next = useCallback(() => {
    if (idx + 1 >= steps.length) {
      setPhase('done');
      return;
    }
    if (restSeconds > 0) {
      setPhase('rest');
      setLeft(restSeconds);
      setRestTotal(restSeconds);
    } else {
      goWork(idx + 1);
    }
  }, [idx, steps.length, restSeconds, goWork]);

  const start = () => {
    startedAt.current = Date.now();
    beep(sound, 0, 1); // débloque l'audio sur iOS (geste utilisateur)
    setPhase('ready');
    setLeft(3);
    setPaused(false);
  };

  // Durée écoulée depuis le démarrage (comme un chrono de séance, elle continue pendant la pause)
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [live]);

  // Minuteur
  useEffect(() => {
    if (!live || paused) return;
    if (left <= 0) {
      if (phase === 'ready') {
        beep(sound, 1180, 260);
        buzz(vibration, 120);
        goWork(0);
      } else if (phase === 'rest') {
        beep(sound, 1180, 260);
        buzz(vibration, 120);
        goWork(idx + 1);
      } else {
        beep(sound, 660, 320);
        buzz(vibration, [120, 80, 120]);
        next();
      }
      return;
    }
    if (left <= 3 && phase !== 'ready') beep(sound, 880, 110);
    if (phase === 'ready') beep(sound, 880, 110);
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left, paused]);

  useEffect(() => {
    if (phase !== 'done') return;
    setStreakShown(Math.max(0, streakNow - 1));
    const t = setTimeout(() => setStreakShown(streakNow), 650);
    return () => clearTimeout(t);
  }, [phase, streakNow]);

  useEffect(() => {
    if (phase === 'done' && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [phase, onComplete]);

  // Espace = pause, flèche droite = suivant (pratique sur ordinateur / clavier)
  useEffect(() => {
    if (phase !== 'work' && phase !== 'rest') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('button')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'ArrowRight') {
        if (phase === 'rest') goWork(idx + 1);
        else next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, goWork, next]);

  // ---------------- Aperçu (façon « routine ») ----------------
  if (phase === 'overview') {
    return (
      <div className="session wk">
        <header className="wk-top">
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Retour à l'accueil" onClick={onExit}>
            <Icon name="chevL" size={20} />
          </button>
          <span className="wk-top__title">Séance</span>
          <span className="wk-top__spacer" />
        </header>

        <div className="wk-intro">
          <span className={`wk-tag wk-tag--${tagKey(tpl.tag)}`}>
            <Icon name={tagIcon(tpl.tag)} size={14} /> {tpl.tag}
          </span>
          <h1 className="wk-title">{tpl.name}</h1>
          <p className="wk-goal">{tpl.goal}</p>
        </div>

        <button type="button" className="btn btn--primary btn--block btn--lg" onClick={start}>
          <Icon name="play" /> Démarrer la séance
        </button>

        <dl className="wk-stats">
          <div>
            <dt>Durée</dt>
            <dd>~{minutes} min</dd>
          </div>
          <div>
            <dt>Exercices</dt>
            <dd>{exercises.length}</dd>
          </div>
          <div>
            <dt>Tours</dt>
            <dd>{rounds}</dd>
          </div>
          <div>
            <dt>Repos</dt>
            <dd>{restSeconds} s</dd>
          </div>
        </dl>
        <p className="wk-gear">
          <Icon name="bag" size={16} /> {needed.length ? `Matériel : ${needed.join(', ')}` : 'Aucun matériel nécessaire'}
        </p>

        <ol className="wk-list">
          {exercises.map((e, i) => {
            const isOpen = openEx === i;
            const anim = animKey(e.id, e.isVariant);
            return (
              <li key={e.id + i} className="wk-ex">
                <button type="button" className="wk-ex__head" aria-expanded={isOpen} aria-controls={`ex-${i}`} onClick={() => setOpenEx(isOpen ? null : i)}>
                  <span className={anim ? 'wk-ex__thumb wk-ex__thumb--anim' : 'wk-ex__thumb'} aria-hidden="true">
                    {anim ? <ExerciseAnim id={anim} label={e.name} still className="wk-ex__thumbsvg" /> : i + 1}
                  </span>
                  <span className="wk-ex__name">
                    {e.name}
                    {e.isVariant && <span className="wk-variant">Variante</span>}
                  </span>
                  <span className={isOpen ? 'wk-ex__chev wk-ex__chev--open' : 'wk-ex__chev'} aria-hidden="true">
                    <Icon name="chevD" size={18} />
                  </span>
                </button>
                <div className="wk-ex__how" id={`ex-${i}`} hidden={!isOpen}>
                  {isOpen && anim && <ExerciseAnim id={anim} label={e.name} className="exanim" />}
                  <p>{e.how}</p>
                  {e.isVariant && <p className="wk-ex__variant">Remplace « {e.originalName} » : tu n'as pas le matériel.</p>}
                </div>
                <table className="wk-sets">
                  <thead>
                    <tr>
                      <th scope="col">Tour</th>
                      <th scope="col">{e.reps ? 'Consigne' : 'Durée'}</th>
                      <th scope="col">Repos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: rounds }, (_, r) => (
                      <tr key={r}>
                        <td>{r + 1}</td>
                        <td>{e.reps ?? fmt(e.seconds)}</td>
                        <td>{restSeconds ? `${restSeconds} s` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // ---------------- Fin ----------------
  if (phase === 'done') {
    const realMin = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000));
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
          <div className="win__flame" aria-hidden="true">
            <Icon name="flame" size={96} filled />
          </div>
          <p className="win__count" aria-hidden="true">
            <b key={streakShown}>{streakShown}</b>
          </p>
          <p className="win__unit">{streakNow > 1 ? 'séances de suite' : 'séance de suite'}</p>
          <span className="sr-only">
            Série : {streakNow} séance{streakNow > 1 ? 's' : ''} de suite.
          </span>
          {msg.record && msg.milestone && <span className="win__badge">Nouveau record</span>}
          <h1 className="win__title">{msg.title}</h1>
          <p className="win__text">{msg.text}</p>
        </div>

        <ol className="win__week" aria-label="Ta semaine">
          {WEEK_LETTERS.map((l, i) => {
            const d = addDays(monday, i);
            const st = dayState(data, d, today);
            const ok = st === 'done' || st === 'rest-done';
            const isToday = toISO(d) === toISO(today);
            return (
              <li key={i} className={['win__day', ok && 'win__day--ok', isToday && 'win__day--today'].filter(Boolean).join(' ')}>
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
            <dd>{steps.length}</dd>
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

  // ---------------- Compte à rebours ----------------
  if (phase === 'ready') {
    return (
      <div className="session session--ready" aria-live="assertive">
        <p className="live__phase">Prêt ?</p>
        <p className="ready__count" key={left}>
          {left > 0 ? left : 'Go'}
        </p>
        <p className="muted">Premier exercice : {steps[0].name}</p>
        <button type="button" className="btn btn--quiet" onClick={() => goWork(0)}>
          Passer
        </button>
      </div>
    );
  }

  // ---------------- En cours (façon carnet d'entraînement) ----------------
  const total = phase === 'rest' ? restTotal : current.seconds;
  const pct = total ? ((total - left) / total) * 100 : 0;
  const upcoming = steps[idx + 1];
  const doneCount = idx + (phase === 'rest' ? 1 : 0);
  const roundStart = (current.round - 1) * exercises.length;

  return (
    <div className={`session wk wk--live${phase === 'rest' ? ' wk--rest' : ''}`}>
      <header className="wk-bar">
        <div className="wk-bar__row">
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Quitter la séance" onClick={onExit}>
            <Icon name="close" size={18} />
          </button>
          <span className="wk-top__title">{tpl.name}</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => (phase === 'rest' ? goWork(idx + 1) : next())}>
            {idx + 1 >= steps.length && phase === 'work' ? 'Terminer' : 'Suivant'}
          </button>
        </div>
        <dl className="wk-bar__stats">
          <div>
            <dt>Durée</dt>
            <dd className="wk-accent">{fmt(elapsed)}</dd>
          </div>
          <div>
            <dt>Exercices</dt>
            <dd>
              {doneCount}/{steps.length}
            </dd>
          </div>
          <div>
            <dt>Tour</dt>
            <dd>
              {current.round}/{rounds}
            </dd>
          </div>
        </dl>
        <div className="wk-bar__progress" role="progressbar" aria-label="Progression de la séance" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount}>
          <i style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
      </header>

      {phase === 'work' && (
        <section className="wk-now" aria-live="polite">
          {animKey(current.id, current.isVariant) && <ExerciseAnim key={idx} id={animKey(current.id, current.isVariant)!} label={current.name} className="exanim exanim--now" />}
          <p className="wk-now__eyebrow">{current.isVariant ? 'Variante' : 'En cours'}</p>
          <h1 className="wk-now__name">{current.name}</h1>
          <p className="wk-now__how">{current.how}</p>
          <div className="wk-now__timer">
            <div className={paused ? 'timer timer--paused' : 'timer'} role="timer" aria-live="off" aria-label={`Temps restant ${fmt(Math.max(0, left))}`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" className="timer__track" />
                <circle cx="60" cy="60" r="52" className="timer__value" strokeLinecap={pct > 0 ? 'round' : 'butt'} strokeDasharray={`${(pct / 100) * 326.7} 326.7`} />
              </svg>
              <span>{fmt(Math.max(0, left))}</span>
              {paused && <em>En pause</em>}
            </div>
            {current.reps && <p className="wk-now__reps">{current.reps}</p>}
          </div>
          <button type="button" className="btn btn--ghost btn--block" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            <Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? 'Reprendre' : 'Pause'}
          </button>
        </section>
      )}

      <section className="wk-ex wk-ex--round" aria-label={`Tour ${current.round} sur ${rounds}`}>
        <p className="wk-ex__roundtitle">
          Tour {current.round} <span>sur {rounds}</span>
        </p>
        <table className="wk-sets wk-sets--live">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Exercice</th>
              <th scope="col">Temps</th>
              <th scope="col">
                <span className="sr-only">Fait</span>
                <Icon name="check" size={14} />
              </th>
            </tr>
          </thead>
          <tbody>
            {exercises.map((e, i) => {
              const s = roundStart + i;
              const done = s < idx || (s === idx && phase === 'rest');
              const cur = s === idx && phase === 'work';
              return (
                <tr key={e.id + i} className={done ? 'is-done' : cur ? 'is-current' : undefined} aria-current={cur ? 'step' : undefined}>
                  <td>{i + 1}</td>
                  <td className="wk-sets__name">{e.name}</td>
                  <td>{e.reps ?? fmt(e.seconds)}</td>
                  <td>
                    <span className="wk-check" aria-label={done ? 'fait' : cur ? 'en cours' : 'à faire'}>
                      <Icon name="check" size={14} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {phase === 'work' && upcoming && <p className="live__next">Ensuite : {upcoming.name}</p>}

      {phase === 'rest' && (
        <div className="wk-rest" role="timer" aria-live="polite" aria-label={`Repos, ${fmt(Math.max(0, left))} restantes`}>
          <div className="wk-rest__bar" aria-hidden="true">
            <i style={{ width: `${100 - pct}%` }} />
          </div>
          <p className="wk-rest__label">
            Repos <span>· à suivre : {upcoming?.name}</span>
          </p>
          <p className="wk-rest__time">{fmt(Math.max(0, left))}</p>
          <div className="wk-rest__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setLeft((l) => Math.max(1, l - 15))}>
              −15 s
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setLeft((l) => l + 15);
                setRestTotal((t) => t + 15);
              }}
            >
              +15 s
            </button>
            <button type="button" className="btn btn--primary" onClick={() => goWork(idx + 1)}>
              Passer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function tagKey(tag: string) {
  if (tag === 'Récupération') return 'recup';
  if (tag === 'Mobilité') return 'mob';
  return 'prev';
}
