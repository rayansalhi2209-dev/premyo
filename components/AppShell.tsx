'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Icon, Logo } from './ui';
import { TabBar } from './TabBar';
import { usePlayer } from './PlayerProvider';
import { isSetupComplete } from '@/lib/store';
import { TEAM } from '@/lib/ambassadors';

export function Loading() {
  return (
    <div className="loading" aria-busy="true" aria-live="polite">
      <Logo />
    </div>
  );
}

/**
 * Habillage des pages une fois la configuration terminée : en-tête + barre d'onglets en bas.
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

  // Pages ouvertes depuis une autre (pas depuis la barre du bas) : bouton retour à gauche.
  const sub = pathname === '/reglages' || (pathname === '/disponibilites' && TEAM.length > 0);

  if (!ready || !setupDone) return <Loading />;

  return (
    <div className="app">
      {title && (
        <header className="appbar">
          {sub && (
            <button type="button" className="icon-btn" aria-label="Retour" onClick={() => (window.history.length > 1 ? router.back() : router.push(href('/profil')))}>
              <Icon name="chevL" />
            </button>
          )}
          <h1 className="appbar__title">{title}</h1>
          {pathname !== '/reglages' && (
            <Link href={href('/reglages')} className="icon-btn" aria-label="Réglages">
              <Icon name="gear" />
            </Link>
          )}
        </header>
      )}

      <main className="page page--enter" key={pathname}>
        {children}
      </main>

      <TabBar />
    </div>
  );
}
