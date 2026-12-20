'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon, tagIcon, type IconName } from './ui';
import {
  SESSIONS,
  buildSession,
  currentStreak,
  dayState,
  recoveryLevel,
  recoveryScore,
  sessionForDate,
  sessionsPerWeek,
  type DayState,
  type SessionTemplate,
} from '@/lib/program';
import { addDays, dayIndex, formatLongDate, startOfWeek, toISO, type PlayerData } from '@/lib/store';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const STATE_LABEL: Record<DayState, string> = {
  done: 'séance réalisée',
  'rest-done': 'séance bonus réalisée',
  missed: 'séance manquée',
  planned: 'séance prévue',
  rest: 'repos',
};
const LEVEL_ICON: Record<string, IconName> = { good: 'check', warn: 'alert', bad: 'alert' };

/** Compte de 0 à la valeur au premier affichage (désactivé si l'utilisateur réduit les animations). */
function useCountUp(target: number, ms = 700) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/**
 * Score de récupération : un segment par séance prévue dans la semaine (6, ou 7 avec le programme 45 min).
 * Le chiffre et le nombre de segments remplis portent l'information (lisible sans la couleur) ;
 * la couleur et l'icône donnent le niveau (bon / correct / à relancer).
 */
function RecoveryScore({ score, total }: { score: number; total: number }) {
  const shown = useCountUp(score);
  const { level, label } = recoveryLevel(score, total);
  return (
    <div className={`score score--${level}`} role="meter" aria-label="Récupération de la semaine" aria-valuemin={0} aria-valuemax={total} aria-valuenow={score} aria-valuetext={`${score} sur ${total}, ${label}`}>
      <strong className="score__num" aria-hidden="true">
        {shown}
        <small>/{total}</small>
      </strong>
      <div className="score__side" aria-hidden="true">
        <span className="score__label">
          <Icon name={LEVEL_ICON[level]} size={14} /> {label}
        </span>
        <div className="score__bars" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < shown ? 'on' : undefined} style={{ transitionDelay: `${i * 60}ms` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatTile({ icon, label, value, unit }: { icon: IconName; label: string; value: number | string; unit?: string }) {
  return (
    <div className="stat">
      <span className="stat__icon" aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <span className="stat__value">
        {value}
        {unit && <small>{unit}</small>}
      </span>
      <span className="stat__label">{label}</span>
    </div>
  );
}

function Calendar({ data }: { data: PlayerData }) {
  const today = useMemo(() => new Date(), []);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => toISO(today));
  const todayIso = toISO(today);

  const weekStart = startOfWeek(today);
  const days: { d: Date; inMonth: boolean }[] = [];
  if (open) {
    const first = startOfWeek(cursor);
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    for (let d = first; d <= last || dayIndex(d) !== 0; d = addDays(d, 1)) days.push({ d, inMonth: d.getMonth() === cursor.getMonth() });
  } else {
    for (let i = 0; i < 7; i++) days.push({ d: addDays(weekStart, i), inMonth: true });
  }

  const selDate = new Date(selected + 'T12:00:00');
  const selSession = sessionForDate(data, selDate);
  const selState = dayState(data, selDate, today);

  return (
    <section className="card cal" aria-labelledby="cal-title">
      <div className="cal__head">
        <h2 className="card__title" id="cal-title">
          {open ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}` : 'Ma semaine'}
        </h2>
        <button type="button" className={open ? 'cal__toggle cal__toggle--open' : 'cal__toggle'} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Voir la semaine' : 'Voir le mois'} <Icon name="chevD" size={18} />
        </button>
      </div>

      <div className="cal__grid cal__grid--labels" aria-hidden="true">
        {SHORT.map((s, i) => (
          <span key={i}>{s}</span>
        ))}
      </div>

      <div className="cal__grid" role="group" aria-labelledby="cal-title">
        {days.map(({ d, inMonth }) => {
          const iso = toISO(d);
          const st = dayState(data, d, today);
          const cls = ['cal__day', `cal__day--${st}`, iso === todayIso && 'cal__day--today', iso === selected && 'cal__day--sel', !inMonth && 'cal__day--out']
            .filter(Boolean)
            .join(' ');
          return (
            <button
              type="button"
              key={iso}
              className={cls}
              aria-pressed={iso === selected}
              aria-label={`${formatLongDate(d)}, ${STATE_LABEL[st]}${iso === todayIso ? ", aujourd'hui" : ''}`}
              onClick={() => setSelected(iso)}
            >
              <span className="cal__num">{d.getDate()}</span>
              <i className="cal__mark" aria-hidden="true">
                {(st === 'done' || st === 'rest-done') && <Icon name="check" size={10} />}
              </i>
            </button>
          );
        })}
      </div>

      {open && (
        <div className="cal__nav">
          <button type="button" className="icon-btn" aria-label="Mois précédent" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <Icon name="chevL" />
          </button>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelected(todayIso);
            }}
          >
            Aujourd'hui
          </button>
          <button type="button" className="icon-btn" aria-label="Mois suivant" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <Icon name="chevR" />
          </button>
        </div>
      )}

      <div className="cal__detail" aria-live="polite">
        <span className={`cal__detail-dot cal__detail-dot--${selState}`} aria-hidden="true" />
        <div>
          <strong>{selected === todayIso ? "Aujourd'hui" : formatLongDate(selDate)}</strong>
          <span>
            {selSession ? selSession.name : 'Repos'} · {STATE_LABEL[selState]}
          </span>
        </div>
      </div>

      <ul className="cal__legend" aria-label="Légende">
        <li>
          <i className="lg lg--done" aria-hidden="true" /> Réalisée
        </li>
        <li>
          <i className="lg lg--planned" aria-hidden="true" /> Prévue
        </li>
        <li>
          <i className="lg lg--missed" aria-hidden="true" /> Manquée
        </li>
      </ul>
    </section>
  );
}

export function Home({ data, onStart }: { data: PlayerData; onStart: (s: SessionTemplate) => void }) {
  const today = new Date();
  const { score, missed, done } = recoveryScore(data, today);
  const perWeek = sessionsPerWeek(data);
  const streak = currentStreak(data, today);
  const tpl = sessionForDate(data, today);
  const doneToday = data.completed.includes(toISO(today));
  const session = tpl ?? SESSIONS.mobilite;
  const built = buildSession(data, session);
  const variants = built.exercises.filter((e) => e.isVariant).length;

  return (
    <div className="home">
      <section className="hero">
        <p className="hero__date">{formatLongDate(today)}</p>
        <h1 className="hero__hello">Bonjour {data.profile?.firstName},</h1>
        <p className="hero__text">aujourd'hui ta récupération est de</p>
        <RecoveryScore score={score} total={perWeek} />
        <p className="hero__note">
          {missed === 0
            ? done > 0
              ? 'Aucune séance manquée cette semaine. Continue comme ça !'
              : 'Nouvelle semaine, compteur au max. À toi de le garder !'
            : `${missed} séance${missed > 1 ? 's' : ''} manquée${missed > 1 ? 's' : ''} cette semaine : chaque séance faite compte.`}
        </p>
      </section>

      <div className="stats">
        <StatTile icon="target" label="Cette semaine" value={done} unit={`/${perWeek}`} />
        <StatTile icon="flame" label={streak > 1 ? 'Séances de suite' : 'Série en cours'} value={streak} />
        <StatTile icon="bolt" label="Au total" value={data.completed.length} />
      </div>

      <Calendar data={data} />

      <section className="card today" aria-labelledby="today-title">
        <div className="today__top">
          <span className="today__icon" aria-hidden="true">
            <Icon name={tpl ? tagIcon(session.tag) : 'moon'} size={26} />
          </span>
          <div>
            <p className="today__eyebrow">{tpl ? 'Séance du jour' : 'Jour de repos'}</p>
            <h2 className={tpl && tpl.name.length > 28 ? 'today__name today__name--long' : 'today__name'} id="today-title">
              {tpl ? tpl.name : 'Repos, laisse ton corps récupérer'}
            </h2>
          </div>
        </div>
        <p className="today__goal">{tpl ? tpl.goal : 'Envie de bouger quand même ? Une séance de mobilité légère est disponible.'}</p>
        <div className="today__meta">
          <span className="pill pill--tag">{session.tag}</span>
          <span className="pill">
            <Icon name="clock" size={15} /> ~{built.minutes} min
          </span>
          <span className="pill">{session.blocks ? `${session.blocks.length} étapes` : `${built.exercises.length} exercices`}</span>
          {variants > 0 && <span className="pill">{variants} variante{variants > 1 ? 's' : ''}</span>}
        </div>
        {doneToday && (
          <p className="today__done" role="status">
            <Icon name="check" size={18} /> Séance du jour réalisée. Bravo !
          </p>
        )}
        <button type="button" className={doneToday ? 'btn btn--ghost btn--block btn--lg' : 'btn btn--primary btn--block btn--lg'} onClick={() => onStart(session)}>
          <Icon name="play" /> {doneToday ? 'Refaire la séance' : tpl ? 'Commencer' : 'Commencer la mobilité'}
        </button>
      </section>
    </div>
  );
}
