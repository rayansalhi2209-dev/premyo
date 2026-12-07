'use client';

import { useMemo, useState } from 'react';
import { Icon } from './ui';
import { SESSIONS, SESSIONS_PER_WEEK, buildSession, recoveryScore, sessionForDate, weekPlan, type SessionTemplate } from '@/lib/program';
import { DAYS, addDays, dayIndex, startOfWeek, toISO, type PlayerData } from '@/lib/store';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Couleur de la jauge : rouge (0) → orange → vert (6) */
export function scoreColor(score: number): string {
  const hue = Math.round((score / SESSIONS_PER_WEEK) * 130); // 0 = rouge, 130 = vert
  return `hsl(${hue} 82% 50%)`;
}

function Gauge({ score }: { score: number }) {
  const ratio = score / SESSIONS_PER_WEEK;
  const r = 52;
  const len = Math.PI * r;
  const label = score >= 5 ? 'Excellente' : score >= 3 ? 'Correcte' : 'À relancer';
  return (
    <div className="gauge" role="meter" aria-valuemin={0} aria-valuemax={6} aria-valuenow={score} aria-label={`Récupération ${score} sur 6`}>
      <svg viewBox="0 0 128 74" aria-hidden="true">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" x2="1">
            <stop offset="0" stopColor="hsl(0 82% 52%)" />
            <stop offset="0.5" stopColor="hsl(40 92% 52%)" />
            <stop offset="1" stopColor="hsl(130 70% 45%)" />
          </linearGradient>
        </defs>
        <path d="M12 66 A52 52 0 0 1 116 66" className="gauge__track" />
        <path
          d="M12 66 A52 52 0 0 1 116 66"
          className="gauge__value"
          stroke="url(#gaugeGrad)"
          strokeDasharray={`${len * ratio} ${len}`}
        />
      </svg>
      <div className="gauge__center">
        <strong style={{ color: scoreColor(score) }}>
          {score}
          <small>/6</small>
        </strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function Calendar({ data }: { data: PlayerData }) {
  const today = new Date();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const done = useMemo(() => new Set(data.completed), [data.completed]);
  const plan = weekPlan(data);
  const todayIso = toISO(today);

  const dayCell = (d: Date, inMonth = true) => {
    const iso = toISO(d);
    const isDone = done.has(iso);
    const isRest = !plan[dayIndex(d)];
    const cls = ['cal__day', iso === todayIso && 'cal__day--today', !inMonth && 'cal__day--out', isRest && 'cal__day--rest']
      .filter(Boolean)
      .join(' ');
    return (
      <div key={iso} className={cls} aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]}${isDone ? ', séance réalisée' : ''}`}>
        <span>{d.getDate()}</span>
        <i className={isDone ? 'cal__dot cal__dot--on' : 'cal__dot'} aria-hidden="true" />
      </div>
    );
  };

  const weekStart = startOfWeek(today);
  const monthCells: Date[] = [];
  if (open) {
    const first = startOfWeek(cursor);
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    for (let d = first; d <= last || dayIndex(d) !== 0; d = addDays(d, 1)) monthCells.push(d);
  }

  return (
    <section className="card cal">
      <button type="button" className="cal__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="card__title">
          {open ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}` : 'Ma semaine'}
        </span>
        <span className={open ? 'cal__toggle cal__toggle--open' : 'cal__toggle'}>
          {open ? 'Réduire' : 'Voir le mois'} <Icon name="chevD" />
        </span>
      </button>

      <div className="cal__grid cal__grid--labels" aria-hidden="true">
        {SHORT.map((s, i) => (
          <span key={i}>{s}</span>
        ))}
      </div>

      {!open ? (
        <div className="cal__grid">{DAYS.map((_, i) => dayCell(addDays(weekStart, i)))}</div>
      ) : (
        <>
          <div className="cal__grid">{monthCells.map((d) => dayCell(d, d.getMonth() === cursor.getMonth()))}</div>
          <div className="cal__nav">
            <button type="button" className="icon-btn" aria-label="Mois précédent" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
              <Icon name="chevL" />
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
            >
              Aujourd'hui
            </button>
            <button type="button" className="icon-btn" aria-label="Mois suivant" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
              <Icon name="chevR" />
            </button>
          </div>
        </>
      )}
      <p className="cal__legend">
        <i className="cal__dot cal__dot--on" aria-hidden="true" /> Séance réalisée
      </p>
    </section>
  );
}

export function Home({ data, onStart }: { data: PlayerData; onStart: (s: SessionTemplate) => void }) {
  const today = new Date();
  const { score, missed } = recoveryScore(data, today);
  const tpl = sessionForDate(data, today);
  const doneToday = data.completed.includes(toISO(today));
  const session = tpl ?? SESSIONS.mobilite;
  const built = buildSession(data, session);
  const variants = built.exercises.filter((e) => e.isVariant).length;

  return (
    <div className="home">
      <section className="hero">
        <p className="hero__hello">Bonjour {data.profile?.firstName},</p>
        <p className="hero__text">aujourd'hui ta récupération est de</p>
        <Gauge score={score} />
        <p className="hero__note">
          {missed === 0
            ? 'Aucune séance manquée cette semaine. Continue comme ça !'
            : `${missed} séance${missed > 1 ? 's' : ''} manquée${missed > 1 ? 's' : ''} cette semaine.`}
        </p>
      </section>

      <Calendar data={data} />

      <section className="card today">
        <p className="today__eyebrow">{tpl ? 'Séance du jour' : 'Jour de repos'}</p>
        <h2 className="today__name">{tpl ? tpl.name : 'Repos — laisse ton corps récupérer'}</h2>
        {!tpl && <p className="today__goal">Envie de bouger quand même ? Une séance de mobilité légère est disponible.</p>}
        {tpl && <p className="today__goal">{tpl.goal}</p>}
        <div className="today__meta">
          <span className="pill pill--tag">{session.tag}</span>
          <span className="pill">
            <Icon name="clock" /> ~{built.minutes} min
          </span>
          <span className="pill">{built.exercises.length} exercices</span>
          {variants > 0 && <span className="pill">{variants} variante{variants > 1 ? 's' : ''}</span>}
        </div>
        {doneToday && (
          <p className="today__done" role="status">
            ✓ Séance du jour réalisée. Bravo !
          </p>
        )}
        <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => onStart(session)}>
          <Icon name="play" /> {doneToday ? 'Refaire la séance' : tpl ? 'Commencer' : 'Commencer la mobilité'}
        </button>
      </section>
    </div>
  );
}
