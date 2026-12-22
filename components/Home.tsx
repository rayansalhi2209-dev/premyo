'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Icon, tagIcon, type IconName } from './ui';
import { usePlayer } from './PlayerProvider';
import {
  SESSIONS,
  buildSession,
  dayState,
  recoveryLevel,
  recoveryScore,
  sessionForDate,
  weekPlan,
  sessionsPerWeek,
  type DayState,
  type SessionTemplate,
} from '@/lib/program';
import { recoveryAdvice, streakInfo, todayNudge } from '@/lib/motivation';
import { EQUIPMENT, addDays, dayIndex, formatLongDate, startOfWeek, toISO, type PlayerData } from '@/lib/store';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const TAGS: SessionTemplate['tag'][] = ['Prévention', 'Mobilité', 'Récupération'];
const STATE_LABEL: Record<DayState, string> = {
  done: 'séance réalisée',
  'rest-done': 'séance bonus réalisée',
  missed: 'séance manquée',
  planned: 'séance prévue',
  rest: 'repos',
};
const ROW_STATE: Record<DayState, string> = {
  done: 'Réalisée',
  'rest-done': 'Bonus réalisée',
  missed: 'Manquée',
  planned: 'Prévue',
  rest: 'Repos',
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
 * Anneau de récupération : toutes les séances de la semaine (6, ou 7 avec le programme 45 min) = anneau plein.
 * Le chiffre au centre porte l'information (lisible sans la couleur) ; couleur + icône + libellé donnent le niveau.
 */
function RecoveryRing({ score, total }: { score: number; total: number }) {
  const shown = useCountUp(score);
  const { level, label } = recoveryLevel(score, total);
  const R = 64;
  const C = 2 * Math.PI * R;
  return (
    <div
      className={`ring ring--${level}`}
      role="meter"
      aria-label="Récupération de la semaine"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={score}
      aria-valuetext={`${score} sur ${total}, ${label}`}
    >
      <svg viewBox="0 0 150 150" aria-hidden="true">
        <circle className="ring__track" cx="75" cy="75" r={R} />
        <circle className="ring__value" cx="75" cy="75" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - score / total)} />
      </svg>
      <div className="ring__center" aria-hidden="true">
        <strong>{shown}</strong>
        <span>sur {total}</span>
        <small>
          <Icon name={LEVEL_ICON[level]} size={12} /> {label}
        </small>
      </div>
    </div>
  );
}

/** Frise horizontale des 7 jours, en haut du journal. */
function WeekStrip({ data, today }: { data: PlayerData; today: Date }) {
  const start = startOfWeek(today);
  const todayIso = toISO(today);
  return (
    <ol className="strip" aria-label="Ta semaine">
      {SHORT.map((letter, i) => {
        const d = addDays(start, i);
        const iso = toISO(d);
        const st = dayState(data, d, today);
        const isToday = iso === todayIso;
        const cls = ['strip__day', `strip__day--${st}`, isToday && 'strip__day--today', iso > todayIso && 'strip__day--future'].filter(Boolean).join(' ');
        return (
          <li key={iso} className={cls} aria-current={isToday ? 'date' : undefined}>
            <span className="strip__letter" aria-hidden="true">
              {letter}
            </span>
            <span className="strip__num" aria-hidden="true">
              {st === 'done' || st === 'rest-done' ? <Icon name="check" size={14} /> : d.getDate()}
            </span>
            <span className="sr-only">
              {formatLongDate(d)} : {STATE_LABEL[st]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Calendar({ data }: { data: PlayerData }) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => toISO(today));
  const todayIso = toISO(today);

  const days: { d: Date; inMonth: boolean }[] = [];
  const first = startOfWeek(cursor);
  const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  for (let d = first; d <= last || dayIndex(d) !== 0; d = addDays(d, 1)) days.push({ d, inMonth: d.getMonth() === cursor.getMonth() });

  const selDate = new Date(selected + 'T12:00:00');
  const selSession = sessionForDate(data, selDate);
  const selState = dayState(data, selDate, today);

  return (
    <section className="card cal" aria-labelledby="cal-title">
      <div className="cal__head">
        <button type="button" className="icon-btn icon-btn--sm" aria-label="Mois précédent" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
          <Icon name="chevL" size={18} />
        </button>
        <h2 className="cal__title" id="cal-title">
          {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
        </h2>
        <button type="button" className="icon-btn icon-btn--sm" aria-label="Mois suivant" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
          <Icon name="chevR" size={18} />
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
            </button>
          );
        })}
      </div>

      <ul className="cal__legend" aria-label="Légende">
        <li>
          <i className="cal__legend-done" aria-hidden="true" /> Réalisée
        </li>
        <li>
          <i className="rcard" aria-hidden="true" /> Manquée
        </li>
        <li>
          <i className="cal__legend-today" aria-hidden="true" /> Aujourd'hui
        </li>
      </ul>

      <div className="cal__detail" aria-live="polite">
        <span className={`cal__dot cal__dot--${selState}`} aria-hidden="true" />
        <div>
          <strong>{selected === todayIso ? "Aujourd'hui" : formatLongDate(selDate)}</strong>
          <span>
            {selSession ? selSession.name : 'Repos'} · {STATE_LABEL[selState]}
          </span>
        </div>
        {(cursor.getMonth() !== today.getMonth() || selected !== todayIso) && (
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
        )}
      </div>
    </section>
  );
}

export function Home({ data, onStart }: { data: PlayerData; onStart: (s: SessionTemplate) => void }) {
  const { href } = usePlayer();
  const today = new Date();
  const todayIso = toISO(today);
  const { score, missed, done } = recoveryScore(data, today);
  const perWeek = sessionsPerWeek(data);
  const { level } = recoveryLevel(score, perWeek);
  const info = streakInfo(data, today);
  const streak = info.streak;
  const tpl = sessionForDate(data, today);
  const doneToday = data.completed.includes(todayIso);
  const session = tpl ?? SESSIONS.mobilite;
  const built = buildSession(data, session);
  const variants = built.exercises.filter((e) => e.isVariant).length;
  const gearIds = new Set(built.exercises.filter((e) => e.needs && !e.isVariant).map((e) => e.needs!));
  const gear = EQUIPMENT.filter((e) => gearIds.has(e.id)).map((e) => e.label);
  const plan = weekPlan(data);
  const start = startOfWeek(today);
  const p = data.profile;

  // Répartition par type de séance (façon « macros ») : séances réalisées / prévues cette semaine.
  const byTag = TAGS.map((tag) => {
    let total = 0;
    let ok = 0;
    plan.forEach((s, i) => {
      if (s?.tag !== tag) return;
      total++;
      if (dayState(data, addDays(start, i), today) === 'done') ok++;
    });
    return { tag, total, ok };
  }).filter((t) => t.total > 0);

  return (
    <div className="journal">
      <header className="jhead">
        <div>
          <p className="jhead__date">{formatLongDate(today)}</p>
          <h1 className="jhead__hello">Bonjour {p?.firstName}</h1>
        </div>
        <span
          className={info.doneToday ? 'streak streak--lit' : 'streak'}
          aria-label={`Série : ${streak} séance${streak > 1 ? 's' : ''} de suite${info.doneToday ? ', séance du jour faite' : ''}`}
        >
          <Icon name="flame" size={20} filled />
          <b aria-hidden="true">{streak}</b>
        </span>
        <Link href={href('/profil')} className="avatar" aria-label="Mon profil">
          {(p?.firstName[0] ?? '') + (p?.lastName[0] ?? '')}
        </Link>
      </header>

      <WeekStrip data={data} today={today} />

      <section className={`card summary summary--${level}`} aria-labelledby="summary-title">
        <h2 className="sr-only" id="summary-title">
          Ta récupération cette semaine
        </h2>
        <div className="summary__top">
          <div className="summary__stat">
            <b>{done}</b>
            <span>réalisées</span>
          </div>
          <RecoveryRing score={score} total={perWeek} />
          <div className="summary__stat summary__stat--missed">
            <b>
              {missed}
              <i className="rcard" aria-hidden="true" />
            </b>
            <span>manquées</span>
          </div>
        </div>
        <p className="summary__advice">
          <Icon name={level === 'good' ? 'check' : 'alert'} size={16} /> {recoveryAdvice(level)}
        </p>
        <ul className="macros">
          {byTag.map((t) => (
            <li key={t.tag} className={`macro macro--${tagKey(t.tag)}`}>
              <span className="macro__label">{t.tag}</span>
              <span className="macro__bar" aria-hidden="true">
                <i style={{ width: `${(t.ok / t.total) * 100}%` }} />
              </span>
              <span className="macro__val">
                {t.ok} / {t.total}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="section-head section-head--stack">
        <h2 className="section-title">Aujourd'hui</h2>
        <p className="nudge">{todayNudge(info)}</p>
      </div>

      <article className={`card entry entry--big entry--${tagKey(session.tag)}${doneToday ? ' entry--done' : ''}`} aria-labelledby="today-title">
        <span className="entry__icon" aria-hidden="true">
          <Icon name={tpl ? tagIcon(session.tag) : 'moon'} size={26} />
        </span>
        <div className="entry__body">
          <span className="entry__eyebrow">{tpl ? session.tag : 'Repos'}</span>
          <h3 className="entry__title" id="today-title">
            {tpl ? tpl.name : 'Mobilité légère (optionnelle)'}
          </h3>
          <p className="entry__meta">
            ~{built.minutes} min · {session.blocks ? `${session.blocks.length} étapes` : `${built.exercises.length} exercices · ${gear.length ? gear.join(', ') : 'sans matériel'}`}
            {variants > 0 && ` · ${variants} variante${variants > 1 ? 's' : ''}`}
          </p>
          {doneToday && (
            <p className="entry__done" role="status">
              <Icon name="check" size={14} /> Réalisée. Bravo !
            </p>
          )}
        </div>
        <button
          type="button"
          className="entry__add"
          aria-label={doneToday ? 'Refaire la séance' : 'Commencer la séance'}
          onClick={() => onStart(session)}
        >
          <Icon name={doneToday ? 'check' : 'play'} size={22} />
        </button>
      </article>

      <div className="section-head">
        <h2 className="section-title">Ma semaine</h2>
        {info.best > 1 && <span className="section-aside">Record : {info.best}</span>}
      </div>

      <ul className="entries">
        {plan.map((s, i) => {
          const d = addDays(start, i);
          const iso = toISO(d);
          if (iso === todayIso) return null;
          const st = dayState(data, d, today);
          const past = iso < todayIso;
          const label = past && st === 'planned' ? '' : ROW_STATE[st];
          return (
            <li key={iso} className={`entry entry--${s ? tagKey(s.tag) : 'rest'} entry--${st}${past ? ' entry--past' : ''}`}>
              <span className="entry__icon" aria-hidden="true">
                <Icon name={s ? tagIcon(s.tag) : 'moon'} size={20} />
              </span>
              <div className="entry__body">
                <span className="entry__eyebrow">
                  {DAY_NAMES[i]} {d.getDate()}
                </span>
                <strong className="entry__title">{s ? s.name : 'Repos'}</strong>
              </div>
              {label && s && <span className={`state state--${st}`}>{label}</span>}
            </li>
          );
        })}
      </ul>

      <div className="section-head">
        <h2 className="section-title">Historique</h2>
        <span className="section-aside">{data.completed.length} au total</span>
      </div>
      <Calendar data={data} />
    </div>
  );
}

function tagKey(tag: string) {
  if (tag === 'Récupération') return 'recup';
  if (tag === 'Mobilité') return 'mob';
  return 'prev';
}
