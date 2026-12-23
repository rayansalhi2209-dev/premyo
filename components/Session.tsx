'use client';

import { ExerciseAnim } from './ExerciseAnim';
import { BlockSession } from './BlockSession';
import { usePlayer } from './PlayerProvider';
import type { SessionProps } from './SessionShared';
import { AVAILABLE_DURATION } from '@/lib/store';

/** Séance en blocs (programme 45 min) ; les séances de 15 et 30 min ne sont pas encore disponibles. */
export function SessionPage(props: SessionProps) {
  return props.tpl.blocks ? <BlockSession {...props} blocks={props.tpl.blocks} /> : <SessionSoon onExit={props.onExit} />;
}

/** Séances de 15 et 30 min : pas encore disponibles, seul le programme 45 min est ouvert. */
function SessionSoon({ onExit }: { onExit: () => void }) {
  const { update } = usePlayer();
  return (
    <div className="session session--done session--soon">
      <div className="win">
        <div className="win__hero" aria-hidden="true">
          <ExerciseAnim id="squatSaut" label="" still className="exanim exanim--win" />
        </div>
        <h1 className="win__title">Bientôt disponible</h1>
        <p className="win__text">
          Les séances de 15 et 30 min sont indisponibles pour le moment. Elles arrivent très bientôt&nbsp;!
        </p>
        <p className="win__text soon__hint">En attendant, passe au programme 45 min pour avoir ta séance chaque jour.</p>
      </div>
      <div className="soon__actions">
        <button
          type="button"
          className="btn btn--primary btn--block btn--lg"
          onClick={() => {
            update((d) => ({ ...d, availability: d.availability ? { ...d.availability, duration: AVAILABLE_DURATION } : d.availability }));
            onExit();
          }}
        >
          Passer à 45 min
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={onExit}>
          Retour à l'accueil
        </button>
      </div>
    </div>
  );
}
