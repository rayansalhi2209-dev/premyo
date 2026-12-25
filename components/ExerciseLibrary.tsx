'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ExerciseAnim } from './ExerciseAnim';
import { Icon } from './ui';
import { EXERCISE_ANIMS } from './anim/catalog';
import { ANIM_LABEL } from './anim/match45';
import { EXERCISE_TYPE, EXERCISE_TYPES, EXERCISE_TYPE_LABEL, type ExerciseType } from '@/lib/exerciseTypes';

/** Régions du corps, dans l'ordre de la bibliothèque, et les muscles des démonstrations qui y appartiennent. */
const REGIONS = [
  { id: 'mollets', label: 'Mollets', muscles: ['calves', 'tibialis'] },
  { id: 'ischios', label: 'Ischios', muscles: ['hams'] },
  { id: 'quadri', label: 'Quadriceps', muscles: ['quads'] },
  { id: 'fessiers', label: 'Fessiers', muscles: ['glutes'] },
  { id: 'adducteurs', label: 'Adducteurs', muscles: ['adductors'] },
  { id: 'hanches', label: 'Hanches', muscles: ['hipflex'] },
  { id: 'tronc', label: 'Tronc', muscles: ['abs', 'lowback'] },
  { id: 'haut', label: 'Haut du corps', muscles: ['upperback', 'chest', 'shoulder', 'biceps'] },
] as const;
type RegionId = (typeof REGIONS)[number]['id'] | 'autres';

const MUSCLE_NAME: Record<string, string> = {
  calves: 'mollets',
  tibialis: 'releveurs du pied',
  hams: 'ischios',
  quads: 'quadriceps',
  glutes: 'fessiers',
  adductors: 'adducteurs',
  hipflex: 'fléchisseurs de hanche',
  abs: 'abdominaux',
  lowback: 'lombaires',
  upperback: 'haut du dos',
  chest: 'pectoraux',
  shoulder: 'épaules',
  biceps: 'biceps',
};

interface LibEx {
  id: string;
  name: string;
  /** régions travaillées, la principale en premier */
  regions: RegionId[];
  muscles: string[];
  /** échauffement, renforcement, mobilité ou récupération (lib/exerciseTypes.ts) */
  type: ExerciseType | null;
}

function regionOf(muscle: string): RegionId {
  return REGIONS.find((r) => (r.muscles as readonly string[]).includes(muscle))?.id ?? 'autres';
}

/** Toutes les démonstrations de l'app, une fois chacune (même nom qu'en séance), classées par région. */
function buildLibrary(): LibEx[] {
  const seen = new Set<string>();
  const list: LibEx[] = [];
  for (const [id, name] of Object.entries(ANIM_LABEL)) {
    const def = EXERCISE_ANIMS[id as keyof typeof EXERCISE_ANIMS];
    if (!def || seen.has(name)) continue;
    seen.add(name);
    const muscles = [...new Set(def.targets.map((t) => t.split(':')[0]))];
    const regions = [...new Set(muscles.map(regionOf))];
    list.push({ id, name, regions: regions.length ? regions : ['autres'], muscles, type: EXERCISE_TYPE[id] ?? null });
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

const ALL_REGIONS: { id: RegionId; label: string }[] = [...REGIONS.map((r) => ({ id: r.id, label: r.label })), { id: 'autres', label: 'Respiration' }];

/** Onglet Exercices : bibliothèque des exercices, classée par région (mollets, ischios…), puis par type une fois la région choisie. */
export function ExerciseLibrary() {
  const library = useMemo(buildLibrary, []);
  const [filter, setFilter] = useState<RegionId | 'tous'>('tous');
  const [open, setOpen] = useState<LibEx | null>(null);
  const regions = ALL_REGIONS.filter((r) => library.some((e) => e.regions.includes(r.id)));

  // « Tous » : une section par région principale.
  // Une région choisie : ses exercices par type, dans l'ordre d'une séance (échauffement, renforcement, mobilité, récupération).
  const region = regions.find((r) => r.id === filter);
  const sections = region
    ? (() => {
        const items = library.filter((e) => e.regions.includes(region.id));
        const byType = EXERCISE_TYPES.map((t) => ({ id: `${region.id}-${t}`, label: EXERCISE_TYPE_LABEL[t], items: items.filter((e) => e.type === t) }));
        // Exercice pas encore classé : à la fin, pour ne jamais le perdre.
        const other = { id: `${region.id}-autres`, label: 'Autres', items: items.filter((e) => !e.type) };
        return [...byType, other].filter((s) => s.items.length);
      })()
    : regions.map((r) => ({ ...r, items: library.filter((e) => e.regions[0] === r.id) })).filter((s) => s.items.length);

  return (
    <div className="lib">
      <p className="lib__intro">{library.length} exercices de tes séances, avec leur démonstration.</p>

      <div className="lib__filters" role="group" aria-label="Région du corps">
        {[{ id: 'tous' as const, label: 'Tous' }, ...regions].map((r) => (
          <button key={r.id} type="button" className={filter === r.id ? 'lib__chip lib__chip--on' : 'lib__chip'} aria-pressed={filter === r.id} onClick={() => setFilter(r.id)}>
            {r.label}
          </button>
        ))}
      </div>

      {sections.map((s) => (
        <section key={s.id} className="lib__section" aria-labelledby={`lib-${s.id}`}>
          <h2 className="section-title lib__title" id={`lib-${s.id}`}>
            {s.label} <span>{s.items.length}</span>
          </h2>
          <ul className="lib__grid">
            {s.items.map((e) => (
              <li key={e.id}>
                <button type="button" className="lib__card" onClick={() => setOpen(e)}>
                  <ExerciseAnim id={e.id} label={e.name} still className="lib__thumb" />
                  <strong>{e.name}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {open && <ExerciseSheet ex={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Fiche d'un exercice : démonstration animée et muscles travaillés. Le retour du téléphone la ferme. */
function ExerciseSheet({ ex, onClose }: { ex: LibEx; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const popped = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    if (!window.history.state?.premyoSheet) window.history.pushState({ ...window.history.state, premyoSheet: true }, '');
    const onPop = () => {
      if (window.history.state?.premyoSheet) return;
      popped.current = true;
      ref.current?.close();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const handleClose = () => {
    if (!popped.current && window.history.state?.premyoSheet) window.history.back();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      className="exsheet"
      aria-labelledby="exsheet-title"
      onClose={handleClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="exsheet__box">
        <button type="button" className="icon-btn icon-btn--sm exsheet__close" aria-label="Fermer" onClick={() => ref.current?.close()}>
          <Icon name="close" size={18} />
        </button>
        <ExerciseAnim id={ex.id} label={ex.name} className="exsheet__anim" />
        <h2 className="exsheet__title" id="exsheet-title">
          {ex.name}
        </h2>
        <div className="exsheet__facts">
          {ex.type && (
            <p className="exsheet__muscles">
              <span>Type</span>
              {EXERCISE_TYPE_LABEL[ex.type]}
            </p>
          )}
          {ex.muscles.length > 0 && (
            <p className="exsheet__muscles">
              <span>Muscles travaillés</span>
              {ex.muscles.map((m) => MUSCLE_NAME[m] ?? m).join(', ')}
            </p>
          )}
        </div>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => ref.current?.close()}>
          Fermer
        </button>
      </div>
    </dialog>
  );
}
