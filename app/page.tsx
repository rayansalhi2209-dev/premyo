'use client';

import { useRouter } from 'next/navigation';
import { AppShell, Loading } from '@/components/AppShell';
import { Home } from '@/components/Home';
import { Onboarding } from '@/components/Onboarding';
import { usePlayer } from '@/components/PlayerProvider';
import { isSetupComplete } from '@/lib/store';

export default function HomePage() {
  const { ready, data, href } = usePlayer();
  const router = useRouter();

  if (!ready) return <Loading />;
  if (!isSetupComplete(data)) return <Onboarding />;

  return (
    <AppShell>
      <Home data={data} onStart={(s) => router.push(href('/seance', { s: s.id }))} />
    </AppShell>
  );
}
