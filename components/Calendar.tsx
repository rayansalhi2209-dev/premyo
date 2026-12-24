'use client';

import { useMemo, useState } from 'react';
import { Icon } from './ui';
import { dayState, sessionForDate, type DayState } from '@/lib/program';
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

/** Calendrier du mois (onglet Planning) : séances réalisées, manquées, à venir ; détail du jour touché. */
export function Calendar({ data }: { data: PlayerData }) {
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
