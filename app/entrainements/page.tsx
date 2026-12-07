'use client';

import { AppShell } from '@/components/AppShell';
import { ScheduleForm } from '@/components/Forms';
import { usePlayer } from '@/components/PlayerProvider';

export default function EntrainementsPage() {
  const { data, update, notify } = usePlayer();
  return (
    <AppShell title="Mes entraînements et mes matchs">
      <ScheduleForm
        initial={data.schedule}
        mode="edit"
        onSubmit={(schedule) => {
          update((d) => ({ ...d, schedule }));
          notify('Modifications enregistrées');
        }}
      />
    </AppShell>
  );
}
