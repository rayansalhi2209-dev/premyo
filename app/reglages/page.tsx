'use client';

import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { usePlayer } from '@/components/PlayerProvider';
import { SettingsPage } from '@/components/SettingsPage';
import { SubscriptionCard } from '@/components/SubscriptionCard';
import { playerLink } from '@/lib/store';

export default function ReglagesPage() {
  const { data, update, notify, reset, playerId, href } = usePlayer();
  const router = useRouter();
  return (
    <AppShell title="Réglages">
      <SubscriptionCard />
      <SettingsPage
        initial={data.settings}
        link={playerId ? playerLink(playerId) : ''}
        onSave={(settings) => {
          update((d) => ({ ...d, settings }));
          notify('Modifications enregistrées');
        }}
        onReset={() => {
          reset();
          router.replace(href('/'));
        }}
      />
    </AppShell>
  );
}
