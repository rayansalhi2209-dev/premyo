'use client';

// Lecteur des séances des programmes 30 et 45 min, sur le modèle d'un lecteur de stories / de musique :
// - en haut, une barre segmentée (un segment par exercice) ;
// - au centre, l'athlète en grand et le nom de l'exercice ;
// - en bas, toujours visibles : minuteur, Précédent, Mi-temps (pause), Suivant.
// Exercice chronométré : compte à rebours puis passage automatique au suivant.
// Exercice en répétitions : le joueur valide sa série.
// Séance quittée : la progression est gardée (barre « Reprendre » sur l'accueil, le jour même).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmDialog, Icon, tagIcon } from './ui';
import { ExerciseAnim } from './ExerciseAnim';
import { TabBar } from './TabBar';
import { usePlayer } from './PlayerProvider';
import { SessionDone, beep, buzz, fmt, useWakeLock, whistle, type SessionProps } from './SessionShared';
import { ANIM_LABEL, animFor, animsIn } from './anim/match45';
import type { Block45, Work45 } from '@/lib/program45';
import { comboFor } from '@/lib/program45';
import { bestStreak } from '@/lib/motivation';
import { fr } from '@/lib/names';
import { EQUIPMENT, clearProgress, loadProgress, saveProgress, toISO, type SessionProgress } from '@/lib/store';

type Step =
  | { kind: 'block'; block: number; unit: number; title: string; seconds: number; items: string[]; demos: string[] }
  | { kind: 'set'; block: number; unit: number; title: string; work: Work45; set: number; seconds: number; notes: string[]; demo: string | null }
  | { kind: 'rest'; block: number; unit: number; seconds: number };

type Phase = 'overview' | 'ready' | 'live' | 'done';

/** Démonstrations d'un bloc en texte : celles citées dans son titre et ses consignes. */
const blockDemos = (b: Block45) => animsIn([b.title, ...b.items].join(' ; '));

/** Étapes de la séance ; `unit` = numéro de l'exercice (un segment de la barre du haut). */
function buildSteps(blocks: Block45[], defaultRest: number): Step[] {
  const steps: Step[] = [];
  let unit = -1;
  blocks.forEach((b, bi) => {
    if (!b.work.length) {
      unit++;
      steps.push({ kind: 'block', block: bi, unit, title: b.title, seconds: b.seconds, items: b.items, demos: blockDemos(b) });
      return;
    }
    for (const w of b.work) {
      unit++;
      for (let set = 1; set <= w.sets; set++) {
        steps.push({ kind: 'set', block: bi, unit, title: b.title, work: w, set, seconds: w.seconds, notes: b.items, demo: animFor(w.name) });
        steps.push({ kind: 'rest', block: bi, unit, seconds: w.rest ?? defaultRest });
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

export function BlockSession({ data, tpl, blocks, resume, onExit, onComplete, onFeedback }: SessionProps & { blocks: Block45[] }) {
  const { playerId } = usePlayer();
  const { sound, vibration, restSeconds } = data.settings;
  const [steps] = useState(() => buildSteps(blocks, restSeconds));
  const units = steps.length ? steps[steps.length - 1].unit + 1 : 0;
  const total = blocks.reduce((s, b) => s + b.seconds, 0);
  const [saved] = useState<SessionProgress | null>(() => {
    const p = loadProgress(playerId);
    return p && p.tplId === tpl.id && p.step < steps.length ? p : null;
  });
  const [phase, setPhase] = useState<Phase>('overview');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [elapsed, setElapsed] = useState(0);
  const [confirmQuit, setConfirmQuit] = useState(false);
  // Démonstration choisie à la main dans un bloc en texte (null : elles défilent avec le minuteur)
  const [picked, setPicked] = useState<number | null>(null);
  // Étape où reprendre après le compte à rebours (0, ou l'étape enregistrée)
  const target = useRef<{ step: number; left: number | null }>({ step: 0, left: null });
  const completedRef = useRef(false);
  const startedAt = useRef(0);
  // Record avant cette séance, pour savoir si on vient de le battre.
  const [prevBest] = useState(() => bestStreak(data));
  const live = phase === 'ready' || phase === 'live';
  useWakeLock(live);

  const exerciseCount = blocks.reduce((n, b) => n + (b.work.length || 1), 0);
  const needed = useMemo(() => {
    const ids = new Set(comboFor(data).split('+'));
    return EQUIPMENT.filter((e) => ids.has(e.id)).map((e) => e.label);
  }, [data]);

  const step = steps[idx];

  const goTo = useCallback(
    (i: number, keepLeft?: number | null) => {
      if (i >= steps.length) {
        setPhase('done');
        return;
      }
      const j = Math.max(0, i);
      setIdx(j);
      setLeft(keepLeft ?? steps[j].seconds);
      setPhase('live');
      setPaused(false);
      setPicked(null);
    },
    [steps],
  );

  /** Coup d'envoi (ou reprise) : 3 secondes de compte à rebours, puis l'étape voulue. */
  const kickOff = useCallback(
    (from: SessionProgress | null) => {
      beep(sound, 0, 1); // débloque l'audio sur iOS (geste utilisateur)
      target.current = from ? { step: from.step, left: from.left } : { step: 0, left: null };
      setElapsed(from?.elapsed ?? 0);
      startedAt.current = Date.now() - (from?.elapsed ?? 0) * 1000;
      setPhase('ready');
      setLeft(3);
      setPaused(false);
      // Le retour du téléphone ne doit pas quitter la séance sans confirmation.
      window.history.pushState({ ...window.history.state, premyoSession: true }, '');
    },
    [sound],
  );

  // Arrivée depuis la barre « Reprendre » : on repart directement là où le joueur s'était arrêté.
  const resumed = useRef(false);
  useEffect(() => {
    if (resume && saved && !resumed.current) {
      resumed.current = true;
      kickOff(saved);
    }
  }, [resume, saved, kickOff]);

  // Chrono de séance (s'arrête pendant la mi-temps)
  useEffect(() => {
    if (phase !== 'live' || paused) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [phase, paused]);

  // Minuteur (les séries en répétitions n'ont pas de minuteur : le joueur valide lui-même)
  const timed = phase === 'ready' || (phase === 'live' && step.seconds > 0);
  useEffect(() => {
    if (!timed || paused || confirmQuit) return;
    if (left <= 0) {
      if (phase === 'ready') {
        whistle(sound, 1);
        buzz(vibration, 150);
        goTo(target.current.step, target.current.left);
        return;
      }
      if (step.kind === 'rest') {
        beep(sound, 1180, 260);
        buzz(vibration, 120);
      } else {
        beep(sound, 660, 320);
        buzz(vibration, [120, 80, 120]);
      }
      goTo(idx + 1);
      return;
    }
    if (left <= 3) beep(sound, 880, 110);
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left, paused, idx, confirmQuit]);

  // Progression gardée à chaque étape (et toutes les 5 s) pour la barre « Reprendre ».
  useEffect(() => {
    if (phase !== 'live' || !playerId) return;
    if (left % 5 !== 0 && step.seconds > 0) return;
    saveProgress(playerId, { tplId: tpl.id, name: tpl.name, date: toISO(new Date()), step: idx, left, elapsed, total });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, idx, left]);

  // Coup de sifflet final
  useEffect(() => {
    if (phase === 'done' && !completedRef.current) {
      completedRef.current = true;
      whistle(sound, 3);
      buzz(vibration, [200, 120, 200, 120, 400]);
      clearProgress(playerId);
      onComplete();
    }
  }, [phase, onComplete, sound, vibration, playerId]);

  // Retour du téléphone : pendant la séance, on demande confirmation ; après la fin, on rentre à l'accueil.
  useEffect(() => {
    if (!live && phase !== 'done') return;
    const onPop = () => {
      if (phase === 'done') {
        onExit();
        return;
      }
      window.history.pushState({ ...window.history.state, premyoSession: true }, '');
      setConfirmQuit(true);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [live, phase, onExit]);

  const prev = useCallback(() => {
    // Exercice chronométré commencé depuis plus de 3 s : on le recommence ; sinon on revient au précédent.
    if (step.seconds > 0 && step.seconds - left > 3) {
      setLeft(step.seconds);
      return;
    }
    let i = idx - 1;
    while (i > 0 && steps[i].kind === 'rest') i--;
    goTo(Math.max(0, i));
  }, [step, left, idx, steps, goTo]);

  // Clavier : espace = mi-temps, flèches = précédent / suivant
  useEffect(() => {
    if (phase !== 'live') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('button, input, dialog')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'ArrowRight') goTo(idx + 1);
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, goTo, prev]);

  const quit = () => {
    if (phase === 'live' && playerId) saveProgress(playerId, { tplId: tpl.id, name: tpl.name, date: toISO(new Date()), step: idx, left, elapsed, total });
    setConfirmQuit(false);
    onExit();
  };

  // ---------------- Aperçu ----------------
  if (phase === 'overview') {
    return (
      <>
        <div className="session wk wk--overview">
          <header className="wk-top">
            <button type="button" className="icon-btn icon-btn--sm" aria-label="Retour à l'accueil" onClick={onExit}>
              <Icon name="chevL" size={20} />
            </button>
            <span className="wk-top__title">Séance du jour</span>
            <span className="wk-top__spacer" />
          </header>

          <div className="wk-intro">
            <span className={`wk-tag wk-tag--${tagKey(tpl.tag)}`}>
              <Icon name={tagIcon(tpl.tag)} size={14} /> {tpl.tag}
            </span>
            <h1 className="wk-title">{tpl.name}</h1>
            <p className="wk-goal">{tpl.goal}</p>
          </div>

          {saved ? (
            <div className="wk-resume">
              <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => kickOff(saved)}>
                <Icon name="play" /> Reprendre
              </button>
              <p className="wk-resume__text">
                Tu t’es arrêté à l’exercice {steps[saved.step].unit + 1} sur {units}.
              </p>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => kickOff(null)}>
                Recommencer depuis le début
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => kickOff(null)}>
              <Icon name="play" /> Coup d’envoi
            </button>
          )}

          <dl className="wk-stats wk-stats--3">
            <div>
              <dt>Durée</dt>
              <dd>{Math.round(total / 60)} min</dd>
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
                      {fr(b.title)}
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
                              {demo && isOpen && <ExerciseAnim id={demo} label={fr(w.name)} className="wk-move__anim" />}
                              <span className="wk-move__text">
                                <strong>{fr(w.name)}</strong>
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
                          <li key={k}>{fr(t)}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <TabBar />
      </>
    );
  }

  if (phase === 'done') return <SessionDone data={data} startedAt={startedAt.current} count={exerciseCount} prevBest={prevBest} onExit={onExit} onFeedback={onFeedback} />;

  // ---------------- Compte à rebours ----------------
  if (phase === 'ready') {
    const first = steps[target.current.step];
    return (
      <div className="session session--ready" aria-live="assertive">
        <p className="live__phase">{target.current.step > 0 ? 'Reprise' : 'Coup d’envoi'}</p>
        <p className="ready__count" key={left}>
          {left > 0 ? left : 'Go'}
        </p>
        <p className="muted">{first.kind === 'set' ? fr(first.work.name) : fr(blocks[first.block].title)}</p>
        <button type="button" className="btn btn--ghost" onClick={() => goTo(target.current.step, target.current.left)}>
          Passer
        </button>
      </div>
    );
  }

  // ---------------- En cours ----------------
  const isRest = step.kind === 'rest';
  const next = steps[idx + 1];
  const nextLabel = (s: Step | undefined) => (!s ? null : s.kind === 'set' ? `${fr(s.work.name)} · série ${s.set}/${s.work.sets}` : s.kind === 'block' ? fr(s.title) : null);
  const upcoming = isRest ? next : next?.kind === 'rest' ? steps[idx + 2] : next;
  const pct = step.seconds ? (step.seconds - left) / step.seconds : 0;
  const isLast = idx + 1 >= steps.length;
  // Bloc en texte : les démonstrations défilent au rythme du minuteur, sauf si le joueur en choisit une.
  const demoIdx =
    step.kind === 'block' && step.demos.length
      ? (picked ?? Math.min(step.demos.length - 1, Math.floor(((step.seconds - left) / Math.max(1, step.seconds)) * step.demos.length)))
      : 0;
  const shownDemo =
    step.kind === 'block'
      ? (step.demos[demoIdx] ?? null)
      : step.kind === 'set'
        ? step.demo
        : upcoming?.kind === 'set'
          ? upcoming.demo
          : upcoming?.kind === 'block'
            ? (upcoming.demos[0] ?? null)
            : null;

  // Remplissage de chaque segment (exercice) de la barre du haut.
  const fill = (u: number) => {
    if (u < step.unit) return 1;
    if (u > step.unit) return 0;
    const mine = steps.map((s, i) => ({ s, i })).filter((x) => x.s.unit === u);
    const pos = mine.findIndex((x) => x.i === idx);
    return Math.min(1, (pos + (step.seconds ? pct : 0)) / mine.length);
  };

  return (
    <div className={`session play${isRest ? ' play--rest' : ''}${paused ? ' play--paused' : ''}`}>
      <header className="play__top">
        <ol className="play__segments" role="progressbar" aria-label="Progression de la séance" aria-valuemin={0} aria-valuemax={units} aria-valuenow={step.unit + 1} aria-valuetext={`Exercice ${step.unit + 1} sur ${units}`}>
          {Array.from({ length: units }, (_, u) => (
            <li key={u}>
              <i style={{ transform: `scaleX(${fill(u)})` }} />
            </li>
          ))}
        </ol>
        <div className="play__row">
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Quitter la séance" onClick={() => setConfirmQuit(true)}>
            <Icon name="close" size={20} />
          </button>
          <span className="play__block">{fr(blocks[step.block].title)}</span>
          <span className="play__count">
            {step.unit + 1}/{units}
          </span>
        </div>
      </header>

      <main className="play__stage" aria-live="polite">
        {shownDemo && <ExerciseAnim key={`${idx}:${shownDemo}`} id={shownDemo} label={label(shownDemo)} className="exanim exanim--play" />}
        {isRest ? (
          <>
            <p className="play__eyebrow">Repos · à suivre</p>
            <h1 className="play__name">{nextLabel(upcoming)}</h1>
          </>
        ) : step.kind === 'set' ? (
          <>
            <p className="play__eyebrow">
              Série {step.set}/{step.work.sets}
            </p>
            <h1 className="play__name">{fr(step.work.name)}</h1>
            <p className="play__reps">{repsLabel(step.work.reps)}</p>
            {step.notes.length > 0 && step.set === 1 && blocks[step.block].work[0] === step.work && <p className="play__how">{fr(step.notes.join(' '))}</p>}
          </>
        ) : (
          <>
            <h1 className="play__name">{shownDemo ? label(shownDemo) : fr(step.title)}</h1>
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
                <li key={k}>{fr(t)}</li>
              ))}
            </ul>
          </>
        )}
        {!isRest && upcoming && <p className="play__next">Ensuite : {nextLabel(upcoming)}</p>}
      </main>

      <footer className="play__dock">
        {step.seconds > 0 ? (
          <div className="play__timer" role="timer" aria-label={`${isRest ? 'Repos' : 'Temps restant'} ${fmt(Math.max(0, left))}`}>
            <span className="play__timerlabel">{paused ? 'Mi-temps' : isRest ? 'Repos' : 'Temps restant'}</span>
            <span className="play__time">{fmt(Math.max(0, left))}</span>
            <span className="play__timerbar" aria-hidden="true">
              <i style={{ transform: `scaleX(${pct})` }} />
            </span>
          </div>
        ) : (
          <button type="button" className="btn btn--primary btn--block btn--lg play__done" onClick={() => goTo(idx + 1)}>
            <Icon name={isLast ? 'flag' : 'check'} size={20} /> {isLast ? 'Coup de sifflet final' : 'Série terminée'}
          </button>
        )}
        <div className="play__controls">
          <button type="button" className="play__ctl" onClick={prev} disabled={idx === 0 && (step.seconds === 0 || step.seconds - left <= 3)}>
            <Icon name="skipBack" size={24} />
            <span>Précédent</span>
          </button>
          <button type="button" className="play__ctl play__ctl--main" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            <span className="play__pause" aria-hidden="true">
              <Icon name={paused ? 'play' : 'pause'} size={30} />
            </span>
            <span>{paused ? 'Reprendre' : 'Mi-temps'}</span>
          </button>
          <button type="button" className="play__ctl" onClick={() => goTo(idx + 1)}>
            <Icon name={isLast ? 'flag' : 'skip'} size={24} />
            <span>{isLast ? 'Terminer' : 'Suivant'}</span>
          </button>
        </div>
      </footer>

      <ConfirmDialog
        open={confirmQuit}
        title="Quitter la séance ?"
        text="Ta progression est gardée : tu pourras la reprendre aujourd’hui depuis l’accueil."
        confirmLabel="Quitter"
        cancelLabel="Continuer la séance"
        onConfirm={quit}
        onCancel={() => setConfirmQuit(false)}
      />
    </div>
  );
}

function tagKey(tag: string) {
  if (tag === 'Récupération') return 'recup';
  if (tag === 'Mobilité') return 'mob';
  return 'prev';
}
