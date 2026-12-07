'use client';

// PROTOTYPE — jetable. Trois variantes structurellement différentes de l'accueil,
// comparées à l'accueil actuel (A). Question : quelle structure rend l'usage quotidien
// le plus confortable et le plus premium ? Ne pas fusionner dans main : on y reporte
// seulement la variante retenue, réécrite proprement.

import { useState } from 'react';
import './prototype.css';
import { Icon, tagIcon } from '../ui';
import { Calendar, RecoveryScore, StatTile, useCountUp } from '../Home';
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
import { EQUIPMENT, addDays, formatLongDate, startOfWeek, toISO, type PlayerData } from '@/lib/store';

type Props = { data: PlayerData; onStart: (s: SessionTemplate) => void };

/** Données communes : uniquement des calculs, aucune mise en page partagée. */
function useToday(data: PlayerData) {
  const today = new Date();
  const { score, missed, done } = recoveryScore(data, today);
  const tpl = sessionForDate(data, today);
  const session = tpl ?? SESSIONS.mobilite;
  const built = buildSession(data, session);
  const owned = new Set(built.exercises.filter((e) => e.needs && !e.isVariant).map((e) => e.needs!));
  return {
    today,
    score,
    missed,
    done,
    streak: currentStreak(data, today),
    tpl,
    session,
    built,
    gear: EQUIPMENT.filter((e) => owned.has(e.id)).map((e) => e.label),
    doneToday: data.completed.includes(toISO(today)),
    level: recoveryLevel(score),
  };
}

const startLabel = (doneToday: boolean, rest: boolean) => (doneToday ? 'Refaire la séance' : rest ? 'Commencer la mobilité' : 'Commencer');

// ───────────────────────── B · Pouce ─────────────────────────
// L'action d'abord : la séance occupe le premier écran, le bouton est ancré en bas
// (zone du pouce), le score devient une pastille dans l'en-tête.
export function VariantB({ data, onStart }: Props) {
  const t = useToday(data);
  const shown = useCountUp(t.score);
  return (
    <div className="pB">
      <header className="pB__head">
        <div>
          <p className="pB__date">{formatLongDate(t.today)}</p>
          <h1 className="pB__hello">Bonjour {data.profile?.firstName},</h1>
        </div>
        <div className={`pB__chip pB__chip--${t.level.level}`} role="meter" aria-label="Récupération de la semaine" aria-valuemin={0} aria-valuemax={SESSIONS_PER_WEEK} aria-valuenow={t.score} aria-valuetext={`${t.score} sur ${SESSIONS_PER_WEEK}, ${t.level.label}`}>
          <strong aria-hidden="true">
            {shown}
            <small>/{SESSIONS_PER_WEEK}</small>
          </strong>
          <span aria-hidden="true">récup</span>
        </div>
      </header>

      <section className="pB__hero" aria-labelledby="pB-title">
        <p className="pB__eyebrow">
          <Icon name={t.tpl ? tagIcon(t.session.tag) : 'moon'} size={16} /> {t.tpl ? `Séance du jour · ${t.session.tag}` : 'Jour de repos'}
        </p>
        <h2 className="pB__title" id="pB-title">
          {t.tpl ? t.tpl.name : 'Repos'}
        </h2>
        <p className="pB__goal">{t.tpl ? t.tpl.goal : 'Une mobilité légère est disponible si tu veux bouger.'}</p>
        <dl className="pB__facts">
          <div>
            <dt>Durée</dt>
            <dd>~{t.built.minutes} min</dd>
          </div>
          <div>
            <dt>Exercices</dt>
            <dd>{t.built.exercises.length}</dd>
          </div>
          <div>
            <dt>Matériel</dt>
            <dd>{t.gear.length ? t.gear.length : 'Aucun'}</dd>
          </div>
        </dl>
        <ol className="pB__list">
          {t.built.exercises.slice(0, 4).map((e, i) => (
            <li key={e.id + i}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {e.name}
              <em>{Math.round(e.seconds / 60) || '<1'} min</em>
            </li>
          ))}
          {t.built.exercises.length > 4 && <li className="pB__more">+ {t.built.exercises.length - 4} autres</li>}
        </ol>
        {t.doneToday && (
          <p className="pB__done" role="status">
            <Icon name="check" size={18} /> Séance du jour réalisée
          </p>
        )}
      </section>

      <div className="stats">
        <StatTile icon="target" label="Cette semaine" value={t.done} unit={`/${SESSIONS_PER_WEEK}`} />
        <StatTile icon="flame" label="Série" value={t.streak} />
        <StatTile icon="bolt" label="Au total" value={data.completed.length} />
      </div>
      <Calendar data={data} />

      <div className="pB__dock">
        <button type="button" className={t.doneToday ? 'btn btn--ghost btn--block btn--lg' : 'btn btn--primary btn--block btn--lg'} onClick={() => onStart(t.session)}>
          <Icon name="play" /> {startLabel(t.doneToday, !t.tpl)}
          <span className="pB__dock-min">{t.built.minutes} min</span>
        </button>
      </div>
    </div>
  );
}

// ───────────────────────── C · Timeline ─────────────────────────
// La semaine devient la structure : une frise verticale des 7 jours ;
// aujourd'hui est déplié dans la frise avec son bouton.
const NODE_LABEL: Record<DayState, string> = { done: 'réalisée', 'rest-done': 'bonus réalisé', missed: 'manquée', planned: 'prévue', rest: 'repos' };

export function VariantC({ data, onStart }: Props) {
  const t = useToday(data);
  const plan = weekPlan(data);
  const start = startOfWeek(t.today);
  const todayIso = toISO(t.today);
  return (
    <div className="pC">
      <header className="pC__head">
        <p className="pC__date">{formatLongDate(t.today)}</p>
        <h1 className="pC__hello">Bonjour {data.profile?.firstName},</h1>
        <p className="pC__sub">aujourd'hui ta récupération est de</p>
        <RecoveryScore score={t.score} />
      </header>

      <ol className="pC__line" aria-label="Ta semaine">
        {plan.map((s, i) => {
          const d = addDays(start, i);
          const iso = toISO(d);
          const st = dayState(data, d, t.today);
          const isToday = iso === todayIso;
          const past = iso < todayIso;
          return (
            <li key={iso} className={`pC__row pC__row--${st}${isToday ? ' pC__row--today' : ''}${past ? ' pC__row--past' : ''}`}>
              <div className="pC__day" aria-hidden="true">
                <span>{d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
                <b>{d.getDate()}</b>
              </div>
              <span className="pC__node" aria-hidden="true">
                {(st === 'done' || st === 'rest-done') && <Icon name="check" size={12} />}
                {st === 'rest' && <Icon name="moon" size={12} />}
              </span>
              {isToday ? (
                <div className="pC__today">
                  <p className="pC__eyebrow">Aujourd'hui · {s ? s.tag : 'Repos'}</p>
                  <h2 className="pC__title">{s ? s.name : 'Repos, laisse ton corps récupérer'}</h2>
                  <p className="pC__meta">
                    <Icon name="clock" size={15} /> ~{t.built.minutes} min · {t.built.exercises.length} exercices
                    {t.gear.length > 0 && ` · ${t.gear.join(', ')}`}
                  </p>
                  <button type="button" className={t.doneToday ? 'btn btn--ghost btn--block btn--lg' : 'btn btn--primary btn--block btn--lg'} onClick={() => onStart(t.session)}>
                    <Icon name="play" /> {startLabel(t.doneToday, !t.tpl)}
                  </button>
                </div>
              ) : (
                <div className="pC__item">
                  <strong>{s ? s.name : 'Repos'}</strong>
                  <small>{NODE_LABEL[st]}</small>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="pC__foot">
        <b>{t.done}</b>/{SESSIONS_PER_WEEK} cette semaine · série <b>{t.streak}</b> · <b>{data.completed.length}</b> au total
      </p>
    </div>
  );
}

// ───────────────────────── D · Focus ─────────────────────────
// Un seul écran, une seule action : le nom de la séance et un grand bouton rond.
// Le score tient en une ligne ; semaine et stats se déplient à la demande.
export function VariantD({ data, onStart }: Props) {
  const t = useToday(data);
  const [more, setMore] = useState(false);
  return (
    <div className="pD">
      <section className="pD__stage" aria-labelledby="pD-title">
        <p className="pD__date">
          {formatLongDate(t.today)} · Bonjour {data.profile?.firstName}
        </p>
        <p className="pD__eyebrow">{t.tpl ? 'Ta séance du jour' : 'Jour de repos'}</p>
        <h1 className="pD__title" id="pD-title">
          {t.tpl ? t.tpl.name : 'Repos'}
        </h1>
        <p className="pD__meta">
          {t.built.minutes} min · {t.built.exercises.length} exercices · {t.gear.length ? t.gear.join(', ') : 'sans matériel'}
        </p>
        <button type="button" className={`pD__go${t.doneToday ? ' pD__go--done' : ''}`} onClick={() => onStart(t.session)}>
          <span className="pD__go-disc" aria-hidden="true">
            <Icon name={t.doneToday ? 'check' : 'play'} size={44} />
          </span>
          <span className="pD__go-label">{startLabel(t.doneToday, !t.tpl)}</span>
        </button>
        <div className={`pD__score pD__score--${t.level.level}`} role="meter" aria-label="Récupération de la semaine" aria-valuemin={0} aria-valuemax={SESSIONS_PER_WEEK} aria-valuenow={t.score} aria-valuetext={`${t.score} sur ${SESSIONS_PER_WEEK}, ${t.level.label}`}>
          <span aria-hidden="true">
            Récupération <b>{t.score}/6</b> · {t.level.label}
          </span>
          <i aria-hidden="true">
            {Array.from({ length: SESSIONS_PER_WEEK }, (_, i) => (
              <em key={i} className={i < t.score ? 'on' : undefined} />
            ))}
          </i>
        </div>
      </section>

      <button type="button" className="pD__more" aria-expanded={more} onClick={() => setMore((m) => !m)}>
        {more ? 'Masquer ma semaine' : 'Voir ma semaine'} <Icon name="chevD" size={18} />
      </button>
      {more && (
        <div className="pD__drawer">
          <div className="stats">
            <StatTile icon="target" label="Cette semaine" value={t.done} unit={`/${SESSIONS_PER_WEEK}`} />
            <StatTile icon="flame" label="Série" value={t.streak} />
            <StatTile icon="bolt" label="Au total" value={data.completed.length} />
          </div>
          <Calendar data={data} />
        </div>
      )}
    </div>
  );
}

export const HOME_VARIANTS = ['A', 'B', 'C', 'D'] as const;
export const HOME_VARIANT_LABELS: Record<string, string> = { A: 'Actuel', B: 'Pouce', C: 'Timeline', D: 'Focus' };
