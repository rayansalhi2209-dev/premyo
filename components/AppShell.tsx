'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Logo } from './ui';
import { TabBar } from './TabBar';
import { TopBar } from './TopBar';
import { usePlayer } from './PlayerProvider';
import { isSetupComplete } from '@/lib/store';

export function Loading() {
  return (
    <div className="loading" aria-busy="true" aria-live="polite">
      <Logo />
    </div>
  );
}

/** Pages ouvertes depuis une autre (Profil ou menu), pas depuis la barre du bas : bouton retour, et où revenir par défaut. */
const SUB_PAGES: Record<string, string> = {
  '/entrainements': '/profil',
  '/disponibilites': '/profil',
  '/reglages': '/',
  '/team': '/',
};

/**
 * Habillage des pages une fois la configuration terminée : barre du haut (menu, PREMYO, série),
 * titre de la page, barre d'onglets en bas.
 * Si le joueur n'a pas terminé sa configuration, il est renvoyé vers l'accueil (parcours d'inscription).
 */
export function AppShell({ title, children }: { title?: string; children: ReactNode }) {
  const { ready, data, href } = usePlayer();
  const pathname = usePathname();
  const router = useRouter();
  const setupDone = isSetupComplete(data);

  useEffect(() => {
    if (ready && !setupDone && pathname !== '/') router.replace(href('/'));
  }, [ready, setupDone, pathname, router, href]);

  const parent = SUB_PAGES[pathname];

  if (!ready || !setupDone) return <Loading />;

  return (
    <div className="app">
      <TopBar back={Boolean(parent)} onBack={() => (window.history.length > 1 ? router.back() : router.push(href(parent ?? '/')))} />

      <main className="page page--enter" key={pathname}>
        {title && <h1 className="page-title">{title}</h1>}
        {children}
      </main>

      <TabBar />
    </div>
  );
}
