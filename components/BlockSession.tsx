'use client';

// Lecteur des séances du programme 45 min : la séance suit les blocs du préparateur.
// - bloc en texte (échauffement, mobilité, récupération…) : consignes + minuteur de la durée du bloc ;
// - bloc en séries (travail principal) : une étape par série, chronométrée si l'effort est en secondes,
//   sinon « Série terminée » quand le joueur a fini ses répétitions ; puis le repos prévu.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, tagIcon } from './ui';
import { SessionDone, beep, buzz, fmt, useWakeLock, type SessionProps } from './SessionShared';
import type { Block45, Work45 } from '@/lib/program45';
import { comboFor } from '@/lib/program45';
import { EQUIPMENT } from '@/lib/store';

type Step =
  | { kind: 'block'; block: number; title: string; seconds: number; items: string[] }
  | { kind: 'set'; block: number; title: string; work: Work45; set: number; seconds: number; notes: string[] }
  | { kind: 'rest'; block: number; seconds: number };

type Phase = 'overview' | 'ready' | 'live' | 'done';

function buildSteps(blocks: Block45[], defaultRest: number): Step[] {
  const steps: Step[] = [];
  blocks.forEach((b, bi) => {
    if (!b.work.length) {
      steps.push({ kind: 'block', block: bi, title: b.title, seconds: b.seconds, items: b.items });
      return;
    }
    for (const w of b.work) {
      for (let set = 1; set <= w.sets; set++) {
        steps.push({ kind: 'set', block: bi, title: b.title, work: w, set, seconds: w.seconds, notes: b.items });
        steps.push({ kind: 'rest', block: bi, seconds: w.rest ?? defaultRest });
      }
    }
  });
  // Pas de repos après la dernière étape de la séance, ni de repos à 0 s.
  return steps.filter((s, i) => s.kind !== 'rest' || (s.seconds > 0 && i < steps.length - 1));
}

/** 90 → « 1 min 30 », 45 → « 45 s », 600 → « 10 min » */
const dur = (s: number) => (s % 60 ? (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s} s`) : `${s / 60} min`);
const workLine = (w: Work45) => `${w.sets} × ${w.reps}`;
/** « 4 » → « 4 répétitions », « 6-8 / jambe » → « 6-8 répétitions / jambe » ; le reste tel quel. */
const repsLabel = (r: string) => r.replace(/^(\d+(?:\s*[-–]\s*\d+)?)(?=\s*(?:\/|$))/, (n) => `${n} répétition${n === '1' ? '' : 's'}`);

export function BlockSession({ data, tpl, blocks, onExit, onComplete, onFeedback }: SessionProps & { blocks: Block45[] }) {
  const { sound, vibration, restSeconds } = data.settings;
  const [steps] = useState(() => buildSteps(blocks, restSeconds));
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const completedRef = useRef(false);
  const startedAt = useRef(0);
  useWakeLock(phase === 'ready' || phase === 'live');

  const minutes = Math.round(blocks.reduce((s, b) => s + b.seconds, 0) / 60);
  const exerciseCount = blocks.reduce((n, b) => n + (b.work.length || 1), 0);
  const needed = useMemo(() => {
    const ids = new Set(comboFor(data).split('+'));
    return EQUIPMENT.filter((e) => ids.has(e.id)).map((e) => e.label);
  }, [data]);

  const step = steps[idx];

  const goTo = useCallback(
    (i: number) => {
      if (i >= steps.length) {
        setPhase('done');
        return;
      }
      setIdx(i);
      setLeft(steps[i].seconds);
      setPhase('live');
      setPaused(false);
    },
    [steps],
  );

  const start = () => {
    startedAt.current = Date.now();
    beep(sound, 0, 1); // débloque l'audio sur iOS (geste utilisateur)
    setPhase('ready');
    setLeft(3);
    setPaused(false);
  };

  // Minuteur (les séries en répétitions n'ont pas de minuteur : le joueur valide lui-même)
  const timed = phase === 'ready' || (phase === 'live' && step.seconds > 0);
  useEffect(() => {
    if (!timed || paused) return;
    if (left <= 0) {
      if (phase === 'ready' || step.kind === 'rest') {
        beep(sound, 1180, 260);
        buzz(vibration, 120);
      } else {
        beep(sound, 660, 320);
        buzz(vibration, [120, 80, 120]);
      }
      goTo(phase === 'ready' ? 0 : idx + 1);
      return;
    }
    if (left <= 3) beep(sound, 880, 110);
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left, paused, idx]);

  useEffect(() => {
    if (phase === 'done' && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [phase, onComplete]);

  // Espace = pause, flèche droite = étape suivante
  useEffect(() => {
    if (phase !== 'live') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('button')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'ArrowRight') goTo(idx + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, goTo]);

  // ---------------- Aperçu ----------------
  if (phase === 'overview') {
    return (
      <div className="session">
        <header className="session__head">
          <span className="pill pill--tag">
            <Icon name={tagIcon(tpl.tag)} size={15} /> {tpl.goal}
          </span>
          <h1 className="page-title">{tpl.name}</h1>
          <dl className="facts">
            <div>
              <dt>Durée</dt>
              <dd>{minutes} min</dd>
            </div>
            <div>
              <dt>Étapes</dt>
              <dd>{blocks.length}</dd>
            </div>
            <div>
              <dt>Exercices</dt>
              <dd>{exerciseCount}</dd>
            </div>
          </dl>
          <p className="equip">
            <Icon name="bag" size={16} /> {needed.length ? `Prépare : ${needed.join(', ')}` : 'Aucun matériel nécessaire'}
          </p>
        </header>

        <ol className="exlist">
          {blocks.map((b, i) => {
            const isOpen = open === i;
            return (
              <li key={i} className={isOpen ? 'excard excard--open' : 'excard'}>
                <button type="button" className="excard__head" aria-expanded={isOpen} aria-controls={`bloc-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  <span className="excard__num">{i + 1}</span>
                  <span className="excard__title">
                    <strong>{b.title}</strong>
                    <small>
                      {dur(b.seconds)}{b.work.length > 0 && ` · ${b.work.length} exercices en séries`}
                    </small>
                  </span>
                  <span className="excard__chev" aria-hidden="true">
                    <Icon name="chevD" size={18} />
                  </span>
                </button>
                <div className="excard__body" id={`bloc-${i}`} hidden={!isOpen}>
                  {b.work.length > 0 && (
                    <ul className="blocklist blocklist--work">
                      {b.work.map((w, k) => (
                        <li key={k}>
                          <strong>{w.name}</strong>
                          <span>
                            {workLine(w)}
                            {w.rest != null && ` · repos ${dur(w.rest)}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {b.items.length > 0 && (
                    <ul className={b.work.length ? 'blocklist blocklist--notes' : 'blocklist'}>
                      {b.items.map((t, k) => (
                        <li key={k}>{t}</li>
                      ))}
                    </ul>
                  )}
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

  if (phase === 'done') return <SessionDone data={data} startedAt={startedAt.current} count={exerciseCount} onExit={onExit} onFeedback={onFeedback} />;

  // ---------------- Compte à rebours ----------------
  if (phase === 'ready') {
    return (
      <div className="session session--ready" aria-live="assertive">
        <p className="live__phase">Prêt ?</p>
        <p className="ready__count" key={left}>
          {left > 0 ? left : 'Go'}
        </p>
        <p className="muted">Première étape : {blocks[0].title}</p>
        <button type="button" className="btn btn--quiet" onClick={() => goTo(0)}>
          Passer
        </button>
      </div>
    );
  }

  // ---------------- En cours ----------------
  const next = steps[idx + 1];
  const nextLabel = (s: Step | undefined) =>
    !s ? null : s.kind === 'set' ? `${s.work.name} · série ${s.set}/${s.work.sets}` : s.kind === 'block' ? s.title : null;
  const upcoming = step.kind === 'rest' ? next : next?.kind === 'rest' ? steps[idx + 2] : next;
  const pct = step.seconds ? ((step.seconds - left) / step.seconds) * 100 : 0;
  const isLast = idx + 1 >= steps.length;

  return (
    <div className={`session session--live${step.kind === 'rest' ? ' session--rest' : ''}`}>
      <div className="live__progress" role="progressbar" aria-valuemin={0} aria-valuemax={blocks.length} aria-valuenow={step.block + 1} aria-label="Progression de la séance">
        {blocks.map((_, i) => (
          <span key={i} className={i < step.block ? 'on' : i === step.block ? 'cur' : ''} />
        ))}
      </div>
      <p className="live__count">
        Étape {step.block + 1}/{blocks.length} · {blocks[step.block].title}
      </p>

      {step.kind === 'rest' ? (
        <>
          <p className="live__phase">Récupère</p>
          <h1 className="live__name">Repos</h1>
          {upcoming && (
            <p className="live__how">
              À suivre : <strong>{nextLabel(upcoming)}</strong>
            </p>
          )}
        </>
      ) : step.kind === 'set' ? (
        <>
          <p className="live__phase">
            Série {step.set}/{step.work.sets}
          </p>
          <h1 className="live__name">{step.work.name}</h1>
          <p className="live__reps">{repsLabel(step.work.reps)}</p>
          {step.notes.length > 0 && step.set === 1 && blocks[step.block].work[0] === step.work && <p className="live__how">{step.notes.join(' ')}</p>}
        </>
      ) : (
        <>
          <p className="live__phase">En cours</p>
          <h1 className="live__name">{step.title}</h1>
          <ul className="blocklist blocklist--live">
            {step.items.map((t, k) => (
              <li key={k}>{t}</li>
            ))}
          </ul>
        </>
      )}

      {step.seconds > 0 ? (
        <div className={paused ? 'timer timer--paused' : 'timer'} role="timer" aria-live="off" aria-label={`Temps restant ${fmt(Math.max(0, left))}`}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" className="timer__track" />
            <circle cx="60" cy="60" r="52" className="timer__value" strokeLinecap={pct > 0 ? 'round' : 'butt'} strokeDasharray={`${(pct / 100) * 326.7} 326.7`} />
          </svg>
          <span>{fmt(Math.max(0, left))}</span>
          {paused && <em>En pause</em>}
        </div>
      ) : (
        <p className="live__self">À ton rythme, puis valide la série.</p>
      )}

      {step.kind !== 'rest' && upcoming && <p className="live__next">Ensuite : {nextLabel(upcoming)}</p>}

      <div className={step.seconds > 0 ? 'live__actions' : 'live__actions live__actions--single'}>
        {step.seconds > 0 && (
          <button type="button" className="btn btn--ghost" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            <Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? 'Reprendre' : 'Pause'}
          </button>
        )}
        <button type="button" className="btn btn--primary" onClick={() => goTo(idx + 1)}>
          {step.kind === 'rest' ? 'Passer le repos' : step.kind === 'set' && !step.seconds ? 'Série terminée' : isLast ? 'Terminer' : 'Suivant'} <Icon name="skip" size={18} />
        </button>
      </div>
      <button type="button" className="link-btn live__quit" onClick={onExit}>
        Quitter la séance
      </button>
    </div>
  );
}
