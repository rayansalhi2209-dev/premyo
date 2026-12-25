'use client';

import { useState } from 'react';
import { ChipGroup, Field, Icon, tagIcon } from './ui';
import { usePlayer } from './PlayerProvider';
import { weekPlan } from '@/lib/program';
import { coachProgram } from '@/lib/program45';
import {
  AVAILABLE_DURATION,
  isDurationAvailable,
  DAYS,
  DURATIONS,
  EQUIPMENT,
  LEVELS,
  POSITIONS,
  type Availability,
  type Day,
  type Duration,
  type EquipmentId,
  type Profile,
  type Schedule,
} from '@/lib/store';

interface FormProps<T> {
  initial: T | null;
  mode: 'setup' | 'edit';
  onSubmit: (value: T) => void;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const DAY_OPTIONS = DAYS.map((d) => ({ id: d, label: cap(d), short: d[0].toUpperCase() }));

function SubmitButton({ mode }: { mode: 'setup' | 'edit' }) {
  return (
    <div className="form__actions">
      <button type="submit" className="btn btn--primary btn--block">
        {mode === 'setup' ? 'Continuer' : 'Enregistrer'}
      </button>
    </div>
  );
}

function focusFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('.field--error input, .field--error select, .field--error button');
    el?.focus();
  });
}

// ---------------- Page 1 : profil ----------------
export function ProfileForm({ initial, mode, onSubmit }: FormProps<Profile>) {
  const [v, setV] = useState<Profile>(
    initial ?? { lastName: '', firstName: '', age: '', level: '', levelOther: '', club: '', position: '' },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  const set = (k: keyof Profile, val: string) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof Profile, string>> = {};
    if (!v.lastName.trim()) e.lastName = 'Indique ton nom.';
    if (!v.firstName.trim()) e.firstName = 'Indique ton prénom.';
    const age = Number(v.age);
    if (!v.age.trim()) e.age = 'Indique ton âge.';
    else if (!Number.isInteger(age) || age < 10 || age > 60) e.age = 'Ton âge doit être compris entre 10 et 60 ans.';
    if (!v.level) e.level = 'Choisis ton niveau.';
    else if (v.level === 'Autre' && !v.levelOther.trim()) e.levelOther = 'Précise ton niveau (ex. U19 Nationaux, Futsal…).';
    if (!v.club.trim()) e.club = 'Indique le nom de ton club.';
    if (!v.position) e.position = 'Choisis ton poste.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <form
      className="form"
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        if (validate()) onSubmit({ ...v, lastName: v.lastName.trim(), firstName: v.firstName.trim(), club: v.club.trim() });
        else focusFirstError();
      }}
    >
      <div className="grid-2">
        <Field label="Nom" htmlFor="lastName" error={errors.lastName}>
          <input
            id="lastName"
            className="input"
            autoComplete="family-name"
            value={v.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            aria-invalid={!!errors.lastName}
            aria-describedby={errors.lastName ? 'lastName-error' : undefined}
          />
        </Field>
        <Field label="Prénom" htmlFor="firstName" error={errors.firstName}>
          <input
            id="firstName"
            className="input"
            autoComplete="given-name"
            value={v.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            aria-invalid={!!errors.firstName}
            aria-describedby={errors.firstName ? 'firstName-error' : undefined}
          />
        </Field>
      </div>

      <div className="grid-2">
        <Field label="Âge" htmlFor="age" error={errors.age}>
          <input
            id="age"
            className="input"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            value={v.age}
            onChange={(e) => set('age', e.target.value.replace(/\D/g, ''))}
            aria-invalid={!!errors.age}
            aria-describedby={errors.age ? 'age-error' : undefined}
          />
        </Field>
        <Field label="Niveau" htmlFor="level" error={errors.level}>
          <div className="select">
            <select
              id="level"
              className="input"
              value={v.level}
              onChange={(e) => set('level', e.target.value)}
              aria-invalid={!!errors.level}
              aria-describedby={errors.level ? 'level-error' : undefined}
            >
              <option value="" disabled>
                Choisir
              </option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l === 'Autre' ? 'Autres' : l}
                </option>
              ))}
            </select>
          </div>
        </Field>
      </div>

      {v.level === 'Autre' && (
        <Field label="Précise ton niveau" htmlFor="levelOther" error={errors.levelOther}>
          <input
            id="levelOther"
            className="input"
            value={v.levelOther}
            onChange={(e) => set('levelOther', e.target.value)}
            aria-invalid={!!errors.levelOther}
            aria-describedby={errors.levelOther ? 'levelOther-error' : undefined}
          />
        </Field>
      )}

      <Field label="Club" htmlFor="club" error={errors.club}>
        <input
          id="club"
          className="input"
          autoComplete="organization"
          value={v.club}
          onChange={(e) => set('club', e.target.value)}
          aria-invalid={!!errors.club}
          aria-describedby={errors.club ? 'club-error' : undefined}
        />
      </Field>

      <Field label="Poste" error={errors.position} htmlFor="position">
        <ChipGroup
          name="Poste"
          options={POSITIONS.map((p) => ({ id: p, label: p }))}
          value={v.position ? [v.position] : []}
          onChange={(n) => set('position', n[0] ?? '')}
          describedBy={errors.position ? 'position-error' : undefined}
          columns={2}
        />
      </Field>

      <SubmitButton mode={mode} />
    </form>
  );
}

// ---------------- Page 2 : entraînements & matchs ----------------
export function ScheduleForm({ initial, mode, onSubmit }: FormProps<Schedule>) {
  const [training, setTraining] = useState<Day[]>(initial?.trainingDays ?? []);
  const [match, setMatch] = useState<Day | ''>(initial?.matchDay ?? '');
  const [errors, setErrors] = useState<{ training?: string; match?: string }>({});
  const { data } = usePlayer();

  return (
    <form
      className="form"
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const e: typeof errors = {};
        if (training.length === 0) e.training = "Choisis au moins un jour d'entraînement.";
        if (!match) e.match = 'Choisis ton jour de match habituel.';
        setErrors(e);
        if (Object.keys(e).length) return focusFirstError();
        const ordered = DAYS.filter((d) => training.includes(d));
        onSubmit({ trainingDays: ordered, matchDay: match });
      }}
    >
      <section className="card">
        <h2 className="card__title">Mes entraînements</h2>
        <Field label="Jours d'entraînement" error={errors.training} htmlFor="training" hint={training.length ? DAYS.filter((d) => training.includes(d)).map(cap).join(', ') : 'Tu peux en choisir plusieurs.'}>
          <ChipGroup
            name="Jours d'entraînement"
            multiple
            options={DAY_OPTIONS}
            value={training}
            onChange={(n) => {
              setTraining(n);
              setErrors((x) => ({ ...x, training: undefined }));
            }}
            describedBy={errors.training ? 'training-error' : undefined}
            variant="round"
          />
        </Field>
      </section>

      <section className="card">
        <h2 className="card__title">Mes matchs</h2>
        <Field label="Jour de match habituel" error={errors.match} htmlFor="match" hint={match ? `Match le ${match}` : undefined}>
          <ChipGroup
            name="Jour de match habituel"
            options={DAY_OPTIONS}
            value={match ? [match] : []}
            onChange={(n) => {
              setMatch(n[0] ?? '');
              setErrors((x) => ({ ...x, match: undefined }));
            }}
            describedBy={errors.match ? 'match-error' : undefined}
            variant="round"
          />
        </Field>
        {match && training.includes(match) && !coachProgram(data) && (
          <p className="note">
            <Icon name="ball" size={16} /> Ce jour-là, la séance d'activation d'avant-match remplace la prévention.
          </p>
        )}
      </section>

      {match && <WeekPreview training={training} match={match} />}

      <SubmitButton mode={mode} />
    </form>
  );
}

/** Aperçu en direct de la semaine type générée à partir des jours choisis. */
function WeekPreview({ training, match }: { training: Day[]; match: Day }) {
  // Les données du joueur (poste, durée, matériel) décident du programme : 30 ou 45 min du préparateur, ou programme standard.
  const { data } = usePlayer();
  const plan = weekPlan({ ...data, schedule: { trainingDays: training, matchDay: match } });
  return (
    <section className="card week-preview" aria-labelledby="week-preview-title">
      <h2 className="card__title" id="week-preview-title">
        Ta semaine PREMYO
      </h2>
      <ol className="week-preview__list">
        {DAYS.map((d, i) => {
          const s = plan[i];
          return (
            <li key={d} className={s ? 'week-preview__row' : 'week-preview__row week-preview__row--rest'}>
              <span className="week-preview__day">{cap(d).slice(0, 3)}</span>
              <span className="week-preview__icon" aria-hidden="true">
                <Icon name={d === match ? 'ball' : s ? tagIcon(s.tag) : 'moon'} size={18} />
              </span>
              <span className="week-preview__name">
                {s ? s.name : 'Repos'}
                {training.includes(d) && <small>Entraînement</small>}
                {d === match && <small>Match</small>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ---------------- Page 3 : disponibilités & matériel ----------------
export function AvailabilityForm({ initial, mode, onSubmit }: FormProps<Availability>) {
  // 15 min n'est pas encore disponible : 45 min est choisi d'office, y compris pour ceux qui avaient 15.
  const [duration, setDuration] = useState<Duration | 0>(isDurationAvailable(initial?.duration) ? initial!.duration : AVAILABLE_DURATION);
  const hadSoon = initial?.duration && !isDurationAvailable(initial.duration) ? initial.duration : null;
  const [equipment, setEquipment] = useState<EquipmentId[]>(initial?.equipment ?? []);
  const [none, setNone] = useState<boolean>(initial?.noEquipment ?? false);
  const [errors, setErrors] = useState<{ duration?: string; equipment?: string }>({});

  return (
    <form
      className="form"
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const e: typeof errors = {};
        if (!duration) e.duration = 'Choisis le temps que tu peux consacrer à une séance.';
        if (!none && equipment.length === 0) e.equipment = 'Coche ton matériel, ou « Aucun matériel ».';
        setErrors(e);
        if (Object.keys(e).length) return focusFirstError();
        onSubmit({ duration, equipment: none ? [] : equipment, noEquipment: none });
      }}
    >
      <section className="card">
        <h2 className="card__title">Mes disponibilités</h2>
        <Field
          label="Temps par séance"
          error={errors.duration}
          htmlFor="duration"
          hint={hadSoon ? `Les séances de ${hadSoon} min arrivent bientôt : enregistre pour passer à 45 min en attendant.` : 'Les séances de 15 min arrivent bientôt.'}
        >
          <ChipGroup
            name="Temps par séance"
            options={DURATIONS}
            value={duration ? [duration] : []}
            onChange={(n) => {
              setDuration((n[0] ?? 0) as Duration | 0);
              setErrors((x) => ({ ...x, duration: undefined }));
            }}
            describedBy={errors.duration ? 'duration-error' : undefined}
            columns={3}
          />
        </Field>
      </section>

      <section className="card">
        <h2 className="card__title">Mon matériel</h2>
        <Field
          label="Ce que tu as à disposition"
          error={errors.equipment}
          htmlFor="equipment"
          hint="Si un exercice demande du matériel que tu n'as pas, PREMYO te propose une variante."
        >
          <div className="checklist" role="group" aria-label="Mon matériel" aria-describedby={errors.equipment ? 'equipment-error' : undefined}>
            {EQUIPMENT.map((eq) => (
              <label key={eq.id} className={`check ${none ? 'check--disabled' : ''}`}>
                <input
                  type="checkbox"
                  checked={!none && equipment.includes(eq.id)}
                  disabled={none}
                  onChange={(e) => {
                    setEquipment((cur) => (e.target.checked ? [...cur, eq.id] : cur.filter((x) => x !== eq.id)));
                    setErrors((x) => ({ ...x, equipment: undefined }));
                  }}
                />
                <span className="check__box" aria-hidden="true" />
                {eq.label}
              </label>
            ))}
            <label className="check check--none">
              <input
                type="checkbox"
                checked={none}
                onChange={(e) => {
                  setNone(e.target.checked);
                  setErrors((x) => ({ ...x, equipment: undefined }));
                }}
              />
              <span className="check__box" aria-hidden="true" />
              Aucun matériel
            </label>
          </div>
        </Field>
      </section>

      <SubmitButton mode={mode} />
    </form>
  );
}
