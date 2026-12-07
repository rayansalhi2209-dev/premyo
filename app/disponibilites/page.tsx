'use client';

import { AppShell } from '@/components/AppShell';
import { AvailabilityForm } from '@/components/Forms';
import { usePlayer } from '@/components/PlayerProvider';

export default function DisponibilitesPage() {
  const { data, update, notify } = usePlayer();
  return (
    <AppShell title="Mes disponibilités et mon matériel">
      <AvailabilityForm
        initial={data.availability}
        mode="edit"
        onSubmit={(availability) => {
          update((d) => ({ ...d, availability }));
          notify('Modifications enregistrées');
        }}
      />
    </AppShell>
  );
}
