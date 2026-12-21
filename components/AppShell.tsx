'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Icon, Logo, type IconName } from './ui';
import { usePlayer } from './PlayerProvider';
import { isSetupComplete } from '@/lib/store';
import { SESSIONS, sessionForDate } from '@/lib/program';

/** Onglets du bas (icônes seules) : deux de chaque côté du bouton central « Commencer ». Profil = initiales. */
const TABS: { path: string; label: string; icon: IconName }[][] = [
  [
    { path: '/', label: 'Journal', icon: 'home' },
    { path: '/entrainements', label: 'Planning', icon: 'calendar' },
  ],
  [
    { path: '/disponibilites', label: 'Matériel', icon: 'bag' },
    { path: '/profil', label: 'Profil', icon: 'user' },
  ],
];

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

  if (!ready || !setupDone) return <Loading />;

  const today = sessionForDate(data, new Date()) ?? SESSIONS.mobilite;
  const initials = (data.profile?.firstName[0] ?? '') + (data.profile?.lastName[0] ?? '');

  const tab = (t: { path: string; label: string; icon: IconName }) => {
    const on = pathname === t.path;
    return (
      <li key={t.path}>
        <Link href={href(t.path)} className={on ? 'tabbar__tab tabbar__tab--on' : 'tabbar__tab'} aria-current={on ? 'page' : undefined}>
          {t.path === '/profil' ? (
            <span className="tabbar__avatar" aria-hidden="true">
              {initials}
            </span>
          ) : (
            <Icon name={t.icon} size={27} filled={on} />
          )}
          <span className="sr-only">{t.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="app">
      {title && (
        <header className="appbar">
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

      <nav className="tabbar" aria-label="Navigation principale">
        <ul>
          {TABS[0].map(tab)}
          <li>
            <button type="button" className="tabbar__tab" aria-label={`Commencer la séance du jour : ${today.name}`} onClick={() => router.push(href('/seance', { s: today.id }))}>
              <Icon name="playSquare" size={27} />
            </button>
          </li>
          {TABS[1].map(tab)}
        </ul>
      </nav>
    </div>
  );
}
