'use client';

// Team PREMYO : les ambassadeurs (joueurs pros), en page à part et en bande sur l'écran Bienvenue.

import Link from 'next/link';
import { ExerciseAnim } from './ExerciseAnim';
import { usePlayer } from './PlayerProvider';
import { Icon } from './ui';
import { TEAM, type Ambassador } from '@/lib/ambassadors';
import { weekPlan } from '@/lib/program';

/** Photo du joueur ; pour une fiche d'exemple, l'athlète PREMYO à la place. */
function Portrait({ a, still = false }: { a: Ambassador; still?: boolean }) {
  return (
    <div className="amb__photo">
      {a.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.photo} alt={`${a.firstName} ${a.lastName}`} loading="lazy" />
      ) : (
        <ExerciseAnim id="squatSaut" label="" still={still} className="amb__athlete" />
      )}
      {a.example && <span className="amb__example">Exemple</span>}
    </div>
  );
}

/** Fiche complète (page Team PREMYO). */
function AmbassadorCard({ a }: { a: Ambassador }) {
  const { data, href } = usePlayer();
  const fav = a.favorite ? weekPlan(data).find((s) => s?.blocks && s.day === a.favorite) : null;
  return (
    <li className="amb">
      <figure className="amb__figure">
        <Portrait a={a} />
        <figcaption className="amb__id">
          <span className="amb__name">
            {a.firstName} <strong>{a.lastName}</strong>
          </span>
          <span className="amb__club">
            {a.club} · {a.position}
          </span>
        </figcaption>
      </figure>
      <blockquote className="amb__quote">
        <p>« {a.quote} »</p>
      </blockquote>
      {fav && (
        <Link className="btn btn--ghost btn--block" href={href('/seance', { s: fav.id })}>
          <Icon name="playSquare" size={18} /> Sa séance préférée : {fav.name}
        </Link>
      )}
    </li>
  );
}

export function TeamPage() {
  return (
    <>
      <p className="team__lead">Des joueurs pros qui préparent leur corps avec PREMYO.</p>
      <ul className="team">
        {TEAM.map((a) => (
          <AmbassadorCard key={a.id} a={a} />
        ))}
      </ul>
    </>
  );
}

/** Bande de l'écran Bienvenue : photos et citations à faire défiler du doigt. */
export function TeamStrip() {
  if (!TEAM.length) return null;
  return (
    <section className="tstrip" aria-labelledby="tstrip-title">
      <h2 className="tstrip__title" id="tstrip-title">
        La Team PREMYO
      </h2>
      <ul className="tstrip__list">
        {TEAM.map((a) => (
          <li key={a.id} className="tstrip__card">
            <Portrait a={a} still />
            <p className="tstrip__quote">« {a.quote} »</p>
            <p className="tstrip__who">
              <strong>
                {a.firstName} {a.lastName}
              </strong>
              <span>{a.club}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
