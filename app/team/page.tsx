'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppShell } from '@/components/AppShell';
import { usePlayer } from '@/components/PlayerProvider';
import { TeamPage } from '@/components/Team';
import { TEAM } from '@/lib/ambassadors';

export default function Team() {
  const router = useRouter();
  const { href } = usePlayer();
  // Pas encore d'ambassadeur en ligne : la page n'existe pas pour le joueur.
  useEffect(() => {
    if (!TEAM.length) router.replace(href('/'));
  }, [router, href]);
  return <AppShell title="Team PREMYO">{TEAM.length ? <TeamPage /> : null}</AppShell>;
}
