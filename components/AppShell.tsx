'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Logo } from './ui';
import { usePlayer } from './PlayerProvider';
import { RequireAccess } from './Paywall';
import { isSetupComplete } from '@/lib/store';

const MENU: { path: string; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { path: '/', label: 'Accueil', icon: 'home' },
  { path: '/profil', label: 'Mon profil', icon: 'user' },
  { path: '/entrainements', label: 'Mes entraînements et mes matchs', icon: 'calendar' },
  { path: '/disponibilites', label: 'Mes disponibilités et mon matériel', icon: 'bag' },
  { path: '/reglages', label: 'Réglages', icon: 'gear' },
];

export function Loading() {
  return (
    <div className="loading" aria-busy="true" aria-live="polite">
      <Logo />
    </div>
  );
}

/**
 * Habillage des pages une fois la configuration terminée : barre du haut + menu latéral.
 * Si le joueur n'a pas terminé sa configuration, il est renvoyé vers l'accueil (parcours d'inscription).
 * Sans abonnement en cours (ni essai), l'écran d'abonnement remplace la page.
 */
export function AppShell({ title, children }: { title?: string; children: ReactNode }) {
  const { ready, data, href } = usePlayer();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const setupDone = isSetupComplete(data);

  useEffect(() => {
    if (ready && !setupDone && pathname !== '/') router.replace(href('/'));
  }, [ready, setupDone, pathname, router, href]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Focus : on entre dans le menu à l'ouverture, on revient sur le bouton à la fermeture.
  useEffect(() => {
    if (open) closeBtn.current?.focus();
    else if (wasOpen.current) menuBtn.current?.focus();
    wasOpen.current = open;
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!ready || !setupDone) return <Loading />;

  const p = data.profile;

  return (
    <RequireAccess>
      <div className="app">
        <header className="topbar">
          <button ref={menuBtn} type="button" className="icon-btn" aria-label="Ouvrir le menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon name="menu" />
          </button>
          <Logo compact />
          <span className="topbar__spacer" />
        </header>

        <div className={open ? 'drawer drawer--open' : 'drawer'} aria-hidden={!open} inert={!open}>
          <div className="drawer__backdrop" onClick={() => setOpen(false)} />
          <nav className="drawer__panel" aria-label="Menu principal">
            <div className="drawer__head">
              <Logo withMark />
              <button ref={closeBtn} type="button" className="icon-btn" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="drawer__player">
              <span className="avatar">{(p?.firstName[0] ?? '') + (p?.lastName[0] ?? '')}</span>
              <div>
                <strong>
                  {p?.firstName} {p?.lastName}
                </strong>
                <small>
                  {p?.position} · {p?.level === 'Autre' ? p?.levelOther : p?.level}
                </small>
              </div>
            </div>
            <ul>
              {MENU.map((m) => {
                const on = pathname === m.path;
                return (
                  <li key={m.path}>
                    <Link
                      href={href(m.path)}
                      className={on ? 'drawer__link drawer__link--on' : 'drawer__link'}
                      aria-current={on ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <Icon name={m.icon} /> {m.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <main className="page page--enter" key={pathname}>
          {title && <h1 className="page-title">{title}</h1>}
          {children}
        </main>
      </div>
    </RequireAccess>
  );
}
