'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon, tagIcon, type IconName } from './ui';
import {
  SESSIONS,
  SESSIONS_PER_WEEK,
  buildSession,
  currentStreak,
  dayState,
  recoveryLevel,
  recoveryScore,
  sessionForDate,
  weekPlan,
  type DayState,
  type SessionTemplate,
} from '@/lib/program';
import { EQUIPMENT, addDays, dayIndex, formatLongDate, startOfWeek, toISO, type PlayerData } from '@/lib/store';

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
 * Score de récupération : 6 segments = 6 séances de la semaine.
 * Le chiffre et le nombre de segments remplis portent l'information (lisible sans la couleur) ;
 * la couleur et l'icône donnent le niveau (bon / correct / à relancer).
 */
function RecoveryScore({ score }: { score: number }) {
  const shown = useCountUp(score);
  const { level, label } = recoveryLevel(score);
  return (
    <div className={`score score--${level}`} role="meter" aria-label="Récupération de la semaine" aria-valuemin={0} aria-valuemax={SESSIONS_PER_WEEK} aria-valuenow={score} aria-valuetext={`${score} sur ${SESSIONS_PER_WEEK}, ${label}`}>
      <strong className="score__num" aria-hidden="true">
        {shown}
        <small>/{SESSIONS_PER_WEEK}</small>
      </strong>
      <div className="score__side" aria-hidden="true">
        <span className="score__label">
          <Icon name={LEVEL_ICON[level]} size={14} /> {label}
        </span>
        <div className="score__bars">
          {Array.from({ length: SESSIONS_PER_WEEK }, (_, i) => (
            <i key={i} className={i < shown ? 'on' : undefined} style={{ transitionDelay: `${i * 60}ms` }} />
          ))}
        </div>
      </div>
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
  const streak = currentStreak(data, today);
  const tpl = sessionForDate(data, today);
  const doneToday = data.completed.includes(toISO(today));
  const session = tpl ?? SESSIONS.mobilite;
  const built = buildSession(data, session);
  const variants = built.exercises.filter((e) => e.isVariant).length;
  const gearIds = new Set(built.exercises.filter((e) => e.needs && !e.isVariant).map((e) => e.needs!));
  const gear = EQUIPMENT.filter((e) => gearIds.has(e.id)).map((e) => e.label);

  return (
    <div className="home">
      <section className="hero">
        <p className="hero__date">{formatLongDate(today)}</p>
        <h1 className="hero__hello">Bonjour {data.profile?.firstName},</h1>
        <p className="hero__text">aujourd'hui ta récupération est de</p>
        <RecoveryScore score={score} />
        <p className="hero__note">
          {missed === 0
            ? done > 0
              ? 'Aucune séance manquée cette semaine. Continue comme ça !'
              : 'Nouvelle semaine, compteur au max. À toi de le garder !'
            : `${missed} séance${missed > 1 ? 's' : ''} manquée${missed > 1 ? 's' : ''} cette semaine : chaque séance faite compte.`}
        </p>
      </section>

      <WeekTimeline data={data} today={today}>
        <section className="timeline__today" aria-labelledby="today-title">
          <p className="timeline__eyebrow">
            <Icon name={tpl ? tagIcon(session.tag) : 'moon'} size={15} /> Aujourd'hui · {tpl ? session.tag : 'Repos'}
          </p>
          <h2 className="timeline__title" id="today-title">
            {tpl ? tpl.name : 'Repos, laisse ton corps récupérer'}
          </h2>
          {!tpl && <p className="timeline__goal">Envie de bouger quand même ? Une séance de mobilité légère est disponible.</p>}
          <p className="timeline__meta">
            <Icon name="clock" size={15} /> ~{built.minutes} min · {built.exercises.length} exercices · {gear.length ? gear.join(', ') : 'sans matériel'}
            {variants > 0 && ` · ${variants} variante${variants > 1 ? 's' : ''}`}
          </p>
          {doneToday && (
            <p className="timeline__done" role="status">
              <Icon name="check" size={18} /> Séance du jour réalisée. Bravo !
            </p>
          )}
          <button type="button" className={doneToday ? 'btn btn--ghost btn--block btn--lg' : 'btn btn--primary btn--block btn--lg'} onClick={() => onStart(session)}>
            <Icon name="play" /> {doneToday ? 'Refaire la séance' : tpl ? 'Commencer' : 'Commencer la mobilité'}
          </button>
        </section>
      </WeekTimeline>

      <Calendar data={data} />

      <p className="totals">
        <span>
          <b>{done}</b>/{SESSIONS_PER_WEEK} cette semaine
        </span>
        <span>
          {streak > 1 ? 'séances de suite' : 'série'} <b>{streak}</b>
        </span>
        <span>
          <b>{data.completed.length}</b> au total
        </span>
      </p>
    </div>
  );
}

const DAY_ABBR = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const TIMELINE_STATE: Record<DayState, string> = {
  done: 'Réalisée',
  'rest-done': 'Séance bonus réalisée',
  missed: 'Manquée',
  planned: 'Prévue',
  rest: '',
};

/**
 * Frise de la semaine (lundi → dimanche), structure principale de l'accueil.
 * La ligne du jour accueille la séance du jour (passée en enfant) avec son bouton.
 */
function WeekTimeline({ data, today, children }: { data: PlayerData; today: Date; children: ReactNode }) {
  const plan = weekPlan(data);
  const start = startOfWeek(today);
  const todayIso = toISO(today);
  return (
    <ol className="timeline" aria-label="Ta semaine">
      {plan.map((s, i) => {
        const d = addDays(start, i);
        const iso = toISO(d);
        const st = dayState(data, d, today);
        const isToday = iso === todayIso;
        const past = iso < todayIso;
        // Jour passé encore « prévu » = avant l'inscription : ni manqué, ni à venir, donc sans libellé.
        const label = past && st === 'planned' ? '' : TIMELINE_STATE[st];
        const cls = ['timeline__row', `timeline__row--${st}`, isToday && 'timeline__row--today', past && 'timeline__row--past']
          .filter(Boolean)
          .join(' ');
        return (
          <li key={iso} className={cls} aria-current={isToday ? 'date' : undefined}>
            <span className="timeline__day" aria-hidden="true">
              <span>{DAY_ABBR[i]}</span>
              <b>{d.getDate()}</b>
            </span>
            <span className="timeline__node" aria-hidden="true">
              {(st === 'done' || st === 'rest-done') && <Icon name="check" size={12} />}
              {st === 'rest' && <Icon name="moon" size={12} />}
            </span>
            {isToday ? (
              children
            ) : (
              <div className="timeline__item">
                <span className="sr-only">{formatLongDate(d)} : </span>
                <strong>{s ? s.name : 'Repos'}</strong>
                {label && <small>{label}</small>}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
