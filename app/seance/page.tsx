'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect } from 'react';
import { Loading } from '@/components/AppShell';
import { usePlayer } from '@/components/PlayerProvider';
import { RequireAccess } from '@/components/Paywall';
import { SessionPage } from '@/components/Session';
import { sessionById } from '@/lib/program';
import { isSetupComplete, toISO } from '@/lib/store';

function Seance() {
  const { ready, data, update, href } = usePlayer();
  const router = useRouter();
  const params = useSearchParams();
  const tpl = ready ? sessionById(data, params.get('s') ?? '') : null;

  useEffect(() => {
    if (ready && (!tpl || !isSetupComplete(data))) router.replace(href('/'));
  }, [ready, tpl, data, router, href]);

  const onComplete = useCallback(
    () =>
      update((d) => {
        const iso = toISO(new Date());
        return d.completed.includes(iso) ? d : { ...d, completed: [...d.completed, iso] };
      }),
    [update],
  );

  if (!ready || !tpl || !isSetupComplete(data)) return <Loading />;

  return (
    <RequireAccess>
      <div className="app">
        <main className="page">
          <SessionPage
            data={data}
            tpl={tpl}
            onExit={() => router.push(href('/'))}
            onComplete={onComplete}
            onFeedback={(v) => update((d) => ({ ...d, feedback: { ...d.feedback, [toISO(new Date())]: v } }))}
          />
        </main>
      </div>
    </RequireAccess>
  );
}

export default function SeancePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Seance />
    </Suspense>
  );
}
