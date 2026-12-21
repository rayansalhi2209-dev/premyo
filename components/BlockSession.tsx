'use client';

// Lecteur des séances du programme 45 min : la séance suit les blocs du préparateur.
// - bloc en texte (échauffement, mobilité, récupération…) : consignes + minuteur de la durée du bloc,
//   et la démonstration de chaque mouvement cité, l'une après l'autre ;
// - bloc en séries (travail principal) : une étape par série, chronométrée si l'effort est en secondes,
//   sinon « Série terminée » quand le joueur a fini ses répétitions ; puis le repos prévu.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, tagIcon } from './ui';
import { ExerciseAnim } from './ExerciseAnim';
import { SessionDone, beep, buzz, fmt, useWakeLock, type SessionProps } from './SessionShared';
import { ANIM_LABEL, animFor, animsIn } from './anim/match45';
import type { Block45, Work45 } from '@/lib/program45';
import { comboFor } from '@/lib/program45';
import { bestStreak } from '@/lib/motivation';
import { EQUIPMENT } from '@/lib/store';

type Step =
  | { kind: 'block'; block: number; title: string; seconds: number; items: string[]; demos: string[] }
  | { kind: 'set'; block: number; title: string; work: Work45; set: number; seconds: number; notes: string[]; demo: string | null }
  | { kind: 'rest'; block: number; seconds: number };

type Phase = 'overview' | 'ready' | 'live' | 'done';

/** Démonstrations d'un bloc en texte : celles citées dans son titre et ses consignes. */
const blockDemos = (b: Block45) => animsIn([b.title, ...b.items].join(' ; '));

function buildSteps(blocks: Block45[], defaultRest: number): Step[] {
  const steps: Step[] = [];
  blocks.forEach((b, bi) => {
    if (!b.work.length) {
      steps.push({ kind: 'block', block: bi, title: b.title, seconds: b.seconds, items: b.items, demos: blockDemos(b) });
      return;
    }
    for (const w of b.work) {
      for (let set = 1; set <= w.sets; set++) {
        steps.push({ kind: 'set', block: bi, title: b.title, work: w, set, seconds: w.seconds, notes: b.items, demo: animFor(w.name) });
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
const label = (key: string) => ANIM_LABEL[key] ?? key;

export function BlockSession({ data, tpl, blocks, onExit, onComplete, onFeedback }: SessionProps & { blocks: Block45[] }) {
  const { sound, vibration, restSeconds } = data.settings;
  const [steps] = useState(() => buildSteps(blocks, restSeconds));
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [elapsed, setElapsed] = useState(0);
  // Démonstration choisie à la main dans un bloc en texte (null : elles défilent avec le minuteur)
  const [picked, setPicked] = useState<number | null>(null);
  const completedRef = useRef(false);
  const startedAt = useRef(0);
  // Record avant cette séance, pour savoir si on vient de le battre.
  const [prevBest] = useState(() => bestStreak(data));
  const live = phase === 'ready' || phase === 'live';
  useWakeLock(live);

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
      setPicked(null);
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

  // Durée écoulée depuis le démarrage (chrono de séance)
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [live]);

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

        <dl className="wk-stats wk-stats--3">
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
        <p className="wk-gear">
          <Icon name="bag" size={16} /> {needed.length ? `Matériel : ${needed.join(', ')}` : 'Aucun matériel nécessaire'}
        </p>

        <ol className="wk-list">
          {blocks.map((b, i) => {
            const isOpen = open === i;
            const demos = b.work.length ? b.work.map((w) => animFor(w.name)).filter((k): k is string => !!k) : blockDemos(b);
            return (
              <li key={i} className="wk-ex">
                <button type="button" className="wk-ex__head" aria-expanded={isOpen} aria-controls={`bloc-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  <span className={demos[0] ? 'wk-ex__thumb wk-ex__thumb--anim' : 'wk-ex__thumb'} aria-hidden="true">
                    {demos[0] ? <ExerciseAnim id={demos[0]} label={label(demos[0])} still className="wk-ex__thumbsvg" /> : i + 1}
                  </span>
                  <span className="wk-ex__name">
                    {b.title}
                    <small className="wk-ex__sub">
                      {dur(b.seconds)}
                      {b.work.length > 0 && ` · ${b.work.length} exercices en séries`}
                    </small>
                  </span>
                  <span className={isOpen ? 'wk-ex__chev wk-ex__chev--open' : 'wk-ex__chev'} aria-hidden="true">
                    <Icon name="chevD" size={18} />
                  </span>
                </button>
                <div className="wk-ex__how" id={`bloc-${i}`} hidden={!isOpen}>
                  {b.work.length > 0 ? (
                    <ul className="wk-moves">
                      {b.work.map((w, k) => {
                        const demo = animFor(w.name);
                        return (
                          <li key={k} className="wk-move">
                            {demo && isOpen && <ExerciseAnim id={demo} label={w.name} className="wk-move__anim" />}
                            <span className="wk-move__text">
                              <strong>{w.name}</strong>
                              <span>
                                {workLine(w)}
                                {w.rest != null && ` · repos ${dur(w.rest)}`}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    isOpen &&
                    demos.length > 0 && (
                      <ul className="wk-demos" aria-label="Mouvements du bloc">
                        {demos.map((d) => (
                          <li key={d} className="wk-demo">
                            <ExerciseAnim id={d} label={label(d)} className="wk-demo__anim" />
                            <span>{label(d)}</span>
                          </li>
                        ))}
                      </ul>
                    )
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
      </div>
    );
  }

  if (phase === 'done') return <SessionDone data={data} startedAt={startedAt.current} count={exerciseCount} prevBest={prevBest} onExit={onExit} onFeedback={onFeedback} />;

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
  const nextLabel = (s: Step | undefined) => (!s ? null : s.kind === 'set' ? `${s.work.name} · série ${s.set}/${s.work.sets}` : s.kind === 'block' ? s.title : null);
  const upcoming = step.kind === 'rest' ? next : next?.kind === 'rest' ? steps[idx + 2] : next;
  const pct = step.seconds ? ((step.seconds - left) / step.seconds) * 100 : 0;
  const isLast = idx + 1 >= steps.length;
  // Bloc en texte : les démonstrations défilent au rythme du minuteur, sauf si le joueur en choisit une.
  const demoIdx =
    step.kind === 'block' && step.demos.length
      ? (picked ?? Math.min(step.demos.length - 1, Math.floor(((step.seconds - left) / Math.max(1, step.seconds)) * step.demos.length)))
      : 0;
  const shownDemo = step.kind === 'block' ? (step.demos[demoIdx] ?? null) : step.kind === 'set' ? step.demo : upcoming?.kind === 'set' ? upcoming.demo : upcoming?.kind === 'block' ? (upcoming.demos[0] ?? null) : null;
  const timer = (
    <div className={paused ? 'timer timer--paused' : 'timer'} role="timer" aria-live="off" aria-label={`Temps restant ${fmt(Math.max(0, left))}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" className="timer__track" />
        <circle cx="60" cy="60" r="52" className="timer__value" strokeLinecap={pct > 0 ? 'round' : 'butt'} strokeDasharray={`${(pct / 100) * 326.7} 326.7`} />
      </svg>
      <span>{fmt(Math.max(0, left))}</span>
      {paused && <em>En pause</em>}
    </div>
  );

  return (
    <div className={`session wk wk--live${step.kind === 'rest' ? ' wk--rest' : ''}`}>
      <header className="wk-bar">
        <div className="wk-bar__row">
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Quitter la séance" onClick={onExit}>
            <Icon name="close" size={18} />
          </button>
          <span className="wk-top__title">{tpl.name}</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => goTo(idx + 1)}>
            {isLast ? 'Terminer' : 'Suivant'}
          </button>
        </div>
        <dl className="wk-bar__stats">
          <div>
            <dt>Durée</dt>
            <dd className="wk-accent">{fmt(elapsed)}</dd>
          </div>
          <div>
            <dt>Étape</dt>
            <dd>
              {step.block + 1}/{blocks.length}
            </dd>
          </div>
          <div>
            <dt>{step.kind === 'set' ? 'Série' : 'Bloc'}</dt>
            <dd>{step.kind === 'set' ? `${step.set}/${step.work.sets}` : dur(step.seconds)}</dd>
          </div>
        </dl>
        <div className="wk-bar__progress" role="progressbar" aria-label="Progression de la séance" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={idx}>
          <i style={{ width: `${(idx / steps.length) * 100}%` }} />
        </div>
      </header>

      {step.kind === 'rest' ? (
        <>
          {shownDemo && (
            <section className="wk-now wk-now--next" aria-label="À suivre">
              <ExerciseAnim key={`next${idx}`} id={shownDemo} label={label(shownDemo)} className="exanim exanim--now" />
              <p className="wk-now__eyebrow">À suivre</p>
              <h2 className="wk-now__name">{nextLabel(upcoming)}</h2>
            </section>
          )}
          <div className="wk-rest" role="timer" aria-live="polite" aria-label={`Repos, ${fmt(Math.max(0, left))} restantes`}>
            <div className="wk-rest__bar" aria-hidden="true">
              <i style={{ width: `${100 - pct}%` }} />
            </div>
            <p className="wk-rest__label">Repos</p>
            <p className="wk-rest__time">{fmt(Math.max(0, left))}</p>
            <div className="wk-rest__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setLeft((l) => Math.max(1, l - 15))}>
                −15 s
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
                <Icon name={paused ? 'play' : 'pause'} size={16} /> {paused ? 'Reprendre' : 'Pause'}
              </button>
              <button type="button" className="btn btn--primary" onClick={() => goTo(idx + 1)}>
                Passer
              </button>
            </div>
          </div>
        </>
      ) : (
        <section className="wk-now" aria-live="polite">
          {shownDemo && <ExerciseAnim key={`${idx}:${shownDemo}`} id={shownDemo} label={label(shownDemo)} className="exanim exanim--now" />}
          {step.kind === 'set' ? (
            <>
              <p className="wk-now__eyebrow">
                Série {step.set}/{step.work.sets}
              </p>
              <h1 className="wk-now__name">{step.work.name}</h1>
              <p className="wk-now__reps">{repsLabel(step.work.reps)}</p>
              {step.notes.length > 0 && step.set === 1 && blocks[step.block].work[0] === step.work && <p className="wk-now__how">{step.notes.join(' ')}</p>}
            </>
          ) : (
            <>
              <p className="wk-now__eyebrow">{step.title}</p>
              <h1 className="wk-now__name">{shownDemo ? label(shownDemo) : step.title}</h1>
              {step.demos.length > 1 && (
                <div className="wk-chips" role="group" aria-label="Mouvements du bloc">
                  {step.demos.map((d, k) => (
                    <button key={d} type="button" className={k === demoIdx ? 'wk-chip wk-chip--on' : 'wk-chip'} aria-pressed={k === demoIdx} onClick={() => setPicked(k)}>
                      {label(d)}
                    </button>
                  ))}
                </div>
              )}
              <ul className="blocklist blocklist--live">
                {step.items.map((t, k) => (
                  <li key={k}>{t}</li>
                ))}
              </ul>
            </>
          )}
          {step.seconds > 0 ? (
            <>
              <div className="wk-now__timer">{timer}</div>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
                <Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? 'Reprendre' : 'Pause'}
              </button>
            </>
          ) : (
            <>
              <p className="wk-now__self">À ton rythme, puis valide la série.</p>
              <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => goTo(idx + 1)}>
                <Icon name="check" size={18} /> Série terminée
              </button>
            </>
          )}
        </section>
      )}

      {step.kind !== 'rest' && upcoming && <p className="live__next">Ensuite : {nextLabel(upcoming)}</p>}
    </div>
  );
}

function tagKey(tag: string) {
  if (tag === 'Récupération') return 'recup';
  if (tag === 'Mobilité') return 'mob';
  return 'prev';
}
