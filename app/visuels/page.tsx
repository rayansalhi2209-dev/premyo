'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ExerciseAnim } from '@/components/ExerciseAnim';
import { EXERCISE_ANIMS } from '@/components/anim/catalog';

// Planche de contrôle des démonstrations (outil interne, non reliée au menu).
// ?k=velo,nordic pour n'en afficher que certaines ; ?w=200 pour la largeur des vignettes.
function Board() {
  const params = useSearchParams();
  const only = params.get('k');
  const keys = only ? only.split(',') : Object.keys(EXERCISE_ANIMS);
  const min = Number(params.get('w') ?? 220);
  return (
    <main className="page" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 12 }}>
        {keys.map((k) => (
          <figure key={k} style={{ margin: 0, padding: 8, borderRadius: 14, background: 'var(--surface)' }}>
            <ExerciseAnim id={k} label={k} className="exanim" />
            <figcaption style={{ fontSize: 13, color: 'var(--muted)', paddingTop: 6 }}>{k}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}

export default function VisuelsPage() {
  return (
    <Suspense>
      <Board />
    </Suspense>
  );
}
