'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ExerciseFigure, targetLabel } from '@/components/ExerciseFigure';
import { VISUALS } from '@/lib/exercise-visuals';

// Planche de contrôle des visuels (outil interne, non reliée au menu).
function Board() {
  const params = useSearchParams();
  const mode = params.get('mode') === 'demo' ? 'demo' : 'still';
  const only = params.get('k');
  const keys = only ? only.split(',') : Object.keys(VISUALS);
  const min = Number(params.get('w') ?? 260);
  return (
    <main className="page" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 12 }}>
        {keys.map((k) => (
          <figure key={k} style={{ margin: 0, padding: 12, borderRadius: 14, background: 'var(--surface)', ['--fig-sep' as string]: 'var(--surface)' }}>
            <ExerciseFigure vkey={k} mode={mode} />
            <figcaption style={{ fontSize: 13, color: 'var(--muted)' }}>
              <strong style={{ color: 'var(--text)' }}>{k}</strong> — {targetLabel(k)}
            </figcaption>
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
