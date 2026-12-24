'use client';

import { AppShell } from '@/components/AppShell';
import { Calendar } from '@/components/Calendar';
import { usePlayer } from '@/components/PlayerProvider';

export default function PlanningPage() {
  const { data } = usePlayer();
  return (
    <AppShell title="Mon planning">
      <Calendar data={data} />
    </AppShell>
  );
}
