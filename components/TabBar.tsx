'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon, type IconName } from './ui';
import { usePlayer } from './PlayerProvider';
import { SESSIONS, sessionForDate } from '@/lib/program';
import { loadProgress, type SessionProgress } from '@/lib/store';
import { TEAM } from '@/lib/ambassadors';

/**
 * Barre du bas, comme dans les apps que les joueurs connaissent : 5 onglets, ordre fixe, avec libellés.
 * Masquée seulement pendant la séance. « Team PREMYO » remplace « Matériel » quand il y a des ambassadeurs. « Séance » ouvre l'aperçu de la séance du jour (Coup d'envoi = 2e touche).
 */
export function TabBar() {
  const { data, href, playerId } = usePlayer();
  const pathname = usePathname();
  const today = sessionForDate(data, new Date()) ?? SESSIONS.mobilite;
  const initials = (data.profile?.firstName[0] ?? '') + (data.profile?.lastName[0] ?? '');

  const tabs: { path: string; label: string; aria?: string; icon: IconName; to: string }[] = [
    { path: '/', label: 'Accueil', icon: 'home', to: href('/') },
    { path: '/entrainements', label: 'Planning', icon: 'calendar', to: href('/entrainements') },
    { path: '/seance', label: 'Séance', icon: 'playSquare', to: href('/seance', { s: today.id }) },
    // Team PREMYO prend la place de Matériel dès qu'il y a des ambassadeurs ; Matériel passe dans le Profil.
    TEAM.length
      ? { path: '/team', label: 'Team', aria: 'Team PREMYO', icon: 'team', to: href('/team') }
      : { path: '/disponibilites', label: 'Matériel', icon: 'bag', to: href('/disponibilites') },
    { path: '/profil', label: 'Profil', icon: 'user', to: href('/profil') },
  ];

  return (
    <>
      <ResumeBar playerId={playerId} hidden={pathname === '/seance'} />
      <nav className="tabbar" aria-label="Navigation principale">
        <ul>
          {tabs.map((t) => {
            const on = pathname === t.path;
            return (
              <li key={t.path}>
                <Link href={t.to} className={on ? 'tabbar__tab tabbar__tab--on' : 'tabbar__tab'} aria-current={on ? 'page' : undefined} aria-label={t.aria}>
                  {t.path === '/profil' && initials ? (
                    <span className="tabbar__avatar" aria-hidden="true">
                      {initials}
                    </span>
                  ) : (
                    <Icon name={t.icon} size={24} filled={on} />
                  )}
                  <span className="tabbar__label">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

/** Séance quittée en cours de route : une barre « Reprendre » au-dessus de la barre du bas (comme un lecteur de musique). */
function ResumeBar({ playerId, hidden }: { playerId: string; hidden: boolean }) {
  const { href } = usePlayer();
  const [progress, setProgress] = useState<SessionProgress | null>(null);
  useEffect(() => {
    if (playerId) setProgress(loadProgress(playerId));
  }, [playerId]);
  if (!progress || hidden) return null;
  const remaining = Math.max(1, Math.round((progress.total - progress.elapsed) / 60));
  return (
    <Link href={href('/seance', { s: progress.tplId, reprendre: '1' })} className="resume" aria-label={`Reprendre la séance ${progress.name}, environ ${remaining} minutes restantes`}>
      <span className="resume__bar" aria-hidden="true">
        <i style={{ width: `${Math.min(100, (progress.elapsed / Math.max(1, progress.total)) * 100)}%` }} />
      </span>
      <span className="resume__text">
        <strong>{progress.name}</strong>
        <span>Environ {remaining} min restantes</span>
      </span>
      <span className="resume__btn" aria-hidden="true">
        <Icon name="play" size={20} />
      </span>
    </Link>
  );
}
