'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ChipGroup, Icon, tagIcon, type IconName } from './ui';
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
import { regularityAdvice, streakInfo, todayNudge } from '@/lib/motivation';
import { AVAILABLE_DURATION, DAYS, EQUIPMENT, addDays, dayIndex, formatLongDate, startOfWeek, toISO, type DayCheck, type PlayerData } from '@/lib/store';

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
 * Anneau de régularité (compact) : séances faites ou manquées de la semaine, rien d'autre.
 * Le chiffre au centre porte l'information ; couleur + icône + libellé donnent le niveau.
 */
function RegularityRing({ score, total }: { score: number; total: number }) {
  const shown = useCountUp(score);
  const { level, label } = recoveryLevel(score, total);
  const R = 64;
  const C = 2 * Math.PI * R;
  return (
    <div
      className={`ring ring--compact ring--${level}`}
      role="meter"
      aria-label="Régularité de la semaine"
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
      </div>
    </div>
  );
}

/** Où en est-on par rapport au match : la semaine s'organise autour de lui. */
function matchLine(data: PlayerData, today: Date): string | null {
  const matchDay = data.schedule?.matchDay;
  if (!matchDay) return null;
  const m = DAYS.indexOf(matchDay);
  const diff = (m - dayIndex(today) + 7) % 7;
  if (diff === 0) return 'Jour de match !';
  if (diff === 6) return 'Lendemain de match : place à la récupération';
  if (diff === 1) return 'Match demain';
  return `Match ${matchDay} · dans ${diff} jours`;
}

/** Frise horizontale des 7 jours, le match marqué d'un ballon. */
function WeekStrip({ data, today }: { data: PlayerData; today: Date }) {
  const start = startOfWeek(today);
  const todayIso = toISO(today);
  const matchIdx = data.schedule?.matchDay ? DAYS.indexOf(data.schedule.matchDay) : -1;
  return (
    <ol className="strip" aria-label="Ta semaine">
      {SHORT.map((letter, i) => {
        const d = addDays(start, i);
        const iso = toISO(d);
        const st = dayState(data, d, today);
        const isToday = iso === todayIso;
        const isMatch = i === matchIdx;
        const cls = ['strip__day', `strip__day--${st}`, isToday && 'strip__day--today', iso > todayIso && 'strip__day--future'].filter(Boolean).join(' ');
        return (
          <li key={iso} className={cls} aria-current={isToday ? 'date' : undefined}>
            <span className="strip__letter" aria-hidden="true">
              {letter}
            </span>
            <span className="strip__num" aria-hidden="true">
              {st === 'done' || st === 'rest-done' ? <Icon name="check" size={14} /> : d.getDate()}
            </span>
            <span className="strip__match" aria-hidden="true">
              {isMatch && <Icon name="ball" size={14} />}
            </span>
            <span className="sr-only">
              {formatLongDate(d)} : {STATE_LABEL[st]}
              {isMatch ? ', jour de match' : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const SCALE = [
  { id: 1, label: '1' },
  { id: 2, label: '2' },
  { id: 3, label: '3' },
  { id: 4, label: '4' },
  { id: 5, label: '5' },
] as const;
const PAIN: readonly { id: DayCheck['pain']; label: string }[] = [
  { id: 'none', label: 'Aucune' },
  { id: 'light', label: 'Légère' },
  { id: 'strong', label: 'Forte' },
];
const PAIN_LABEL: Record<DayCheck['pain'], string> = { none: 'aucune douleur', light: 'douleur légère', strong: 'douleur forte' };

/** État du jour, rempli par le joueur : fatigue, douleurs, sommeil. Facultatif, une fois par jour. */
function DayCheckCard({ data, todayIso }: { data: PlayerData; todayIso: string }) {
  const { update, notify } = usePlayer();
  const saved = data.dayCheck[todayIso];
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<DayCheck>>(saved ?? {});
  const complete = Boolean(draft.fatigue && draft.sleep && draft.pain);

  if (!open) {
    return (
      <section className="card daycheck" aria-labelledby="daycheck-title">
        <div className="daycheck__row">
          <div>
            <h2 className="daycheck__title" id="daycheck-title">
              État du jour
            </h2>
            <p className="daycheck__text">
              {saved
                ? `Fatigue ${saved.fatigue}/5 · sommeil ${saved.sleep}/5 · ${PAIN_LABEL[saved.pain]}${saved.zone ? ` (${saved.zone})` : ''}`
                : 'Fatigue, douleurs, sommeil : 20 secondes.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setDraft(saved ?? {});
              setOpen(true);
            }}
          >
            {saved ? 'Modifier' : 'Remplir'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card daycheck daycheck--open" aria-labelledby="daycheck-title">
      <h2 className="daycheck__title" id="daycheck-title">
        État du jour
      </h2>
      <p className="daycheck__q" id="dc-fatigue">
        Fatigue <span>1 = aucune, 5 = épuisé</span>
      </p>
      <ChipGroup name="Fatigue" describedBy="dc-fatigue" options={SCALE} value={draft.fatigue ? [draft.fatigue] : []} onChange={(v) => setDraft({ ...draft, fatigue: v[0] })} columns={5} />
      <p className="daycheck__q" id="dc-sleep">
        Sommeil <span>1 = très mauvais, 5 = très bon</span>
      </p>
      <ChipGroup name="Sommeil" describedBy="dc-sleep" options={SCALE} value={draft.sleep ? [draft.sleep] : []} onChange={(v) => setDraft({ ...draft, sleep: v[0] })} columns={5} />
      <p className="daycheck__q">Douleurs</p>
      <ChipGroup name="Douleurs" options={PAIN} value={draft.pain ? [draft.pain] : []} onChange={(v) => setDraft({ ...draft, pain: v[0] })} columns={3} />
      {draft.pain && draft.pain !== 'none' && (
        <label className="daycheck__zone">
          <span>Où ? (facultatif)</span>
          <input className="input" type="text" placeholder="Ex. : genou droit" value={draft.zone ?? ''} maxLength={40} onChange={(e) => setDraft({ ...draft, zone: e.target.value })} />
        </label>
      )}
      {draft.pain === 'strong' && (
        <p className="note">
          <Icon name="alert" size={16} /> Douleur forte : parles-en à ton staff ou à un professionnel de santé avant ta séance.
        </p>
      )}
      {!complete && <p className="daycheck__hint">Réponds aux trois questions pour enregistrer.</p>}
      <div className="daycheck__actions">
        <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>
          Annuler
        </button>
        <button
          type="button"
          className="btn btn--primary"
          disabled={!complete}
          onClick={() => {
            const value: DayCheck = {
              fatigue: draft.fatigue!,
              sleep: draft.sleep!,
              pain: draft.pain!,
              ...(draft.pain !== 'none' && draft.zone?.trim() ? { zone: draft.zone.trim() } : {}),
            };
            update((d) => ({ ...d, dayCheck: { ...d.dayCheck, [todayIso]: value } }));
            notify('État du jour enregistré');
            setOpen(false);
          }}
        >
          Enregistrer
        </button>
      </div>
    </section>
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
  const monthKey = toISO(cursor).slice(0, 7);
  const monthDone = data.completed.filter((iso) => iso.startsWith(monthKey)).length;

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
      <p className="cal__total">
        {monthDone > 0
          ? `${monthDone} séance${monthDone > 1 ? 's' : ''} faite${monthDone > 1 ? 's' : ''} ce mois-ci. Chacune compte !`
          : 'Pas encore de séance ce mois-ci : la prochaine lance le compteur.'}
      </p>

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
  const { href, update, notify } = usePlayer();
  const today = new Date();
  const todayIso = toISO(today);
  const { score, missed, done } = recoveryScore(data, today);
  const perWeek = sessionsPerWeek(data);
  const { level, label: levelLabel } = recoveryLevel(score, perWeek);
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
  const match = matchLine(data, today);
  const oldDuration = data.availability && data.availability.duration !== AVAILABLE_DURATION ? data.availability.duration : null;

  // Répartition par type de séance : séances réalisées / prévues cette semaine.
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
      {match && (
        <p className="matchline">
          <Icon name="ball" size={16} /> {match}
        </p>
      )}

      {oldDuration ? (
        <section className="card soonbanner" aria-labelledby="soon-title">
          <h2 className="soonbanner__title" id="soon-title">
            Les séances de {oldDuration} min arrivent bientôt
          </h2>
          <p className="soonbanner__text">En attendant, passe au programme 45 min pour avoir ta séance chaque jour.</p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => {
              update((d) => ({ ...d, availability: d.availability ? { ...d.availability, duration: AVAILABLE_DURATION } : d.availability }));
              notify('Programme 45 min activé');
            }}
          >
            Passer à 45 min
          </button>
        </section>
      ) : (
        <>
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
            <button type="button" className="entry__add" aria-label={doneToday ? 'Revoir la séance du jour' : 'Voir la séance du jour'} onClick={() => onStart(session)}>
              <Icon name={doneToday ? 'check' : 'play'} size={22} />
            </button>
          </article>
        </>
      )}

      <DayCheckCard data={data} todayIso={todayIso} />

      <section className={`card summary summary--compact summary--${level}`} aria-labelledby="summary-title">
        <div className="summary__row">
          <RegularityRing score={score} total={perWeek} />
          <div className="summary__side">
            <h2 className="summary__title" id="summary-title">
              Régularité
            </h2>
            <p className="summary__level">
              <Icon name={LEVEL_ICON[level]} size={14} /> {levelLabel}
            </p>
            <p className="summary__counts">
              <span>
                <b>{done}</b> réalisée{done > 1 ? 's' : ''}
              </span>
              <span>
                <b>{missed}</b> manquée{missed > 1 ? 's' : ''} {missed > 0 && <i className="rcard" aria-hidden="true" />}
              </span>
            </p>
          </div>
        </div>
        <p className="summary__advice">{regularityAdvice(level, info.joker)}</p>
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
                  {s?.blocks && s.goal ? ` · ${s.goal.split(' · ')[0]}` : ''}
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
