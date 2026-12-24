'use client';

import { AppShell } from '@/components/AppShell';
import { ExerciseLibrary } from '@/components/ExerciseLibrary';

export default function ExercicesPage() {
  return (
    <AppShell title="Exercices">
      <ExerciseLibrary />
    </AppShell>
  );
}
