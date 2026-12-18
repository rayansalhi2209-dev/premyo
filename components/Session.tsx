'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, tagIcon } from './ui';
import { ExerciseFigure, targetLabel } from './ExerciseFigure';
import { visualKey } from '@/lib/exercise-visuals';
import { buildSession } from '@/lib/program';
import { EQUIPMENT } from '@/lib/store';
import { BlockSession } from './BlockSession';
import { SessionDone, beep, buzz, fmt, useWakeLock, type SessionProps } from './SessionShared';

type Phase = 'overview' | 'ready' | 'work' | 'rest' | 'done';

/** Séance en blocs (programme 45 min) ou séance classique en tours. */
export function SessionPage(props: SessionProps) {
  return props.tpl.blocks ? <BlockSession {...props} blocks={props.tpl.blocks} /> : <RoundSession {...props} />;
}

function RoundSession({ data, tpl, onExit, onComplete, onFeedback }: SessionProps) {
  // Le contenu de la séance est figé au lancement (la validation ne doit pas le recalculer).
  const [{ exercises, rounds, minutes }] = useState(() => buildSession(data, tpl));
  const steps = useMemo(() => Array.from({ length: rounds }, (_, r) => exercises.map((e) => ({ ...e, round: r + 1 }))).flat(), [exercises, rounds]);
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [openEx, setOpenEx] = useState<number | null>(null);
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

  // ---------------- Aperçu ----------------
  if (phase === 'overview') {
    return (
      <div className="session">
        <header className="session__head">
          <span className="pill pill--tag">
            <Icon name={tagIcon(tpl.tag)} size={15} /> {tpl.tag}
          </span>
          <h1 className="page-title">{tpl.name}</h1>
          <p className="muted">{tpl.goal}</p>
          <dl className="facts">
            <div>
              <dt>Durée</dt>
              <dd>~{minutes} min</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>
                {exercises.length} exos × {rounds}
              </dd>
            </div>
            <div>
              <dt>Repos</dt>
              <dd>{restSeconds} s</dd>
            </div>
          </dl>
          <p className="equip">
            <Icon name="bag" size={16} /> {needed.length ? `Prépare : ${needed.join(', ')}` : 'Aucun matériel nécessaire'}
          </p>
        </header>

        <ol className="exlist">
          {exercises.map((e, i) => {
            const isOpen = openEx === i;
            const vk = visualKey(e.id, e.isVariant);
            const target = targetLabel(vk);
            return (
              <li key={e.id + i} className={isOpen ? 'excard excard--open' : 'excard'}>
                <button type="button" className="excard__head" aria-expanded={isOpen} aria-controls={`ex-${i}`} onClick={() => setOpenEx(isOpen ? null : i)}>
                  <span className="excard__num">{i + 1}</span>
                  <span className="excard__thumb">
                    <ExerciseFigure vkey={vk} mode="still" />
                  </span>
                  <span className="excard__title">
                    <strong>{e.name}</strong>
                    <small>
                      {e.reps ?? fmt(e.seconds)}
                      {e.isVariant && <span className="badge">Variante</span>}
                    </small>
                  </span>
                  <span className="excard__chev" aria-hidden="true">
                    <Icon name="chevD" size={18} />
                  </span>
                </button>
                <div className="excard__body" id={`ex-${i}`} hidden={!isOpen}>
                  {isOpen && (
                    <figure className="stage stage--card">
                      <ExerciseFigure vkey={vk} label={`Démonstration du mouvement : ${e.name}`} />
                      {target && <figcaption className="stage__target">{target}</figcaption>}
                    </figure>
                  )}
                  <p>{e.how}</p>
                  {e.isVariant && <p className="excard__variant">Remplace « {e.originalName} » : tu n'as pas le matériel.</p>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="sticky-actions">
          <button type="button" className="btn btn--primary btn--block btn--lg" onClick={start}>
            <Icon name="play" /> Lancer la séance
          </button>
          <button type="button" className="btn btn--quiet btn--block" onClick={onExit}>
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  // ---------------- Fin ----------------
  if (phase === 'done') return <SessionDone data={data} startedAt={startedAt.current} count={steps.length} onExit={onExit} onFeedback={onFeedback} />;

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

  // ---------------- En cours ----------------
  const total = phase === 'rest' ? restSeconds : current.seconds;
  const pct = total ? ((total - left) / total) * 100 : 0;
  const upcoming = steps[idx + 1];
  const shown = phase === 'rest' ? upcoming : current;
  const shownKey = shown ? visualKey(shown.id, shown.isVariant) : null;
  const shownTarget = shownKey ? targetLabel(shownKey) : null;

  return (
    <div className={`session session--live${phase === 'rest' ? ' session--rest' : ''}`}>
      <div className="live__progress" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={idx + (phase === 'rest' ? 1 : 0)} aria-label="Progression de la séance">
        {steps.map((_, i) => (
          <span key={i} className={i < idx || (i === idx && phase === 'rest') ? 'on' : i === idx ? 'cur' : ''} />
        ))}
      </div>
      <p className="live__count">
        Exercice {Math.min(idx + 1, steps.length)}/{steps.length}
        {rounds > 1 && ` · Tour ${current.round}/${rounds}`}
      </p>

      {shownKey && (
        <figure className={phase === 'rest' ? 'stage stage--live stage--next' : 'stage stage--live'}>
          <ExerciseFigure key={shownKey + idx} vkey={shownKey} playing={!paused} label={`Démonstration du mouvement : ${shown!.name}`} />
          {shownTarget && <figcaption className="stage__target">{shownTarget}</figcaption>}
        </figure>
      )}

      {phase === 'rest' ? (
        <>
          <p className="live__phase">Récupère</p>
          <h1 className="live__name">Respire</h1>
          <p className="live__how">
            À suivre : <strong>{upcoming?.name}</strong>
          </p>
        </>
      ) : (
        <>
          <p className="live__phase">{current.isVariant ? 'Variante' : 'En cours'}</p>
          <h1 className="live__name">{current.name}</h1>
          <p className="live__how">{current.how}</p>
          {current.reps && <p className="live__reps">{current.reps}</p>}
        </>
      )}

      <div className={paused ? 'timer timer--paused' : 'timer'} role="timer" aria-live="off" aria-label={`Temps restant ${fmt(Math.max(0, left))}`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className="timer__track" />
          <circle cx="60" cy="60" r="52" className="timer__value" strokeLinecap={pct > 0 ? 'round' : 'butt'} strokeDasharray={`${(pct / 100) * 326.7} 326.7`} />
        </svg>
        <span>{fmt(Math.max(0, left))}</span>
        {paused && <em>En pause</em>}
      </div>

      {phase === 'work' && upcoming && <p className="live__next">Ensuite : {upcoming.name}</p>}

      <div className="live__actions">
        <button type="button" className="btn btn--ghost" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          <Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? 'Reprendre' : 'Pause'}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => (phase === 'rest' ? goWork(idx + 1) : next())}>
          {phase === 'rest' ? 'Passer le repos' : idx + 1 >= steps.length ? 'Terminer' : 'Suivant'} <Icon name="skip" size={18} />
        </button>
      </div>
      <button type="button" className="link-btn live__quit" onClick={onExit}>
        Quitter la séance
      </button>
    </div>
  );
}
