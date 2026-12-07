'use client';

import { AppShell } from '@/components/AppShell';
import { ProfileForm } from '@/components/Forms';
import { usePlayer } from '@/components/PlayerProvider';

export default function ProfilPage() {
  const { data, update, notify } = usePlayer();
  return (
    <AppShell title="Mon profil joueur">
      <ProfileForm
        initial={data.profile}
        mode="edit"
        onSubmit={(profile) => {
          update((d) => ({ ...d, profile }));
          notify('Modifications enregistrées');
        }}
      />
    </AppShell>
  );
}
