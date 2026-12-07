'use client';

import { Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell, Loading } from '@/components/AppShell';
import { Home } from '@/components/Home';
import { Onboarding } from '@/components/Onboarding';
import { usePlayer } from '@/components/PlayerProvider';
import { isSetupComplete } from '@/lib/store';
import type { SessionTemplate } from '@/lib/program';
// PROTOTYPE — variantes de l'accueil (?variant=A|B|C|D), à retirer une fois la variante choisie.
import { HOME_VARIANTS, HOME_VARIANT_LABELS, VariantB, VariantC, VariantD } from '@/components/prototype/HomeVariants';
import { PrototypeSwitcher, useVariant } from '@/components/prototype/PrototypeSwitcher';

function HomeWithVariants() {
  const { data, href } = usePlayer();
  const router = useRouter();
  const variant = useVariant(HOME_VARIANTS);
  const onStart = (s: SessionTemplate) => router.push(href('/seance', { s: s.id }));
  return (
    <AppShell>
      {variant === 'A' && <Home data={data} onStart={onStart} />}
      {variant === 'B' && <VariantB data={data} onStart={onStart} />}
      {variant === 'C' && <VariantC data={data} onStart={onStart} />}
      {variant === 'D' && <VariantD data={data} onStart={onStart} />}
      <PrototypeSwitcher variants={HOME_VARIANTS} labels={HOME_VARIANT_LABELS} />
    </AppShell>
  );
}

export default function HomePage() {
  const { ready, data } = usePlayer();

  if (!ready) return <Loading />;
  if (!isSetupComplete(data)) return <Onboarding />;

  return (
    <Suspense fallback={<Loading />}>
      <HomeWithVariants />
    </Suspense>
  );
}
