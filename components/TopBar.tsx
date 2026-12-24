'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChipGroup, Icon, LogoMark } from './ui';
import { usePlayer } from './PlayerProvider';
import { useInstallGuide } from './InstallGuide';
import { streakInfo } from '@/lib/motivation';
import { TEAM } from '@/lib/ambassadors';
import type { Settings } from '@/lib/store';

/** L'animation du logo ne se joue qu'une fois par lancement (les changements de page la sautent). */
let introPlayed = false;

/**
 * Barre du haut, sur toutes les pages : menu (ou retour sur les sous-pages), PREMYO au centre, série à droite.
 * Au lancement, PREMYO apparaît lettre par lettre juste après l'animation d'ouverture, puis la flamme de régularité.
 */
export function TopBar({ back, onBack }: { back?: boolean; onBack?: () => void }) {
  const { data } = usePlayer();
  const [intro] = useState(() => !introPlayed);
  // Les lettres arrivent juste quand l'animation d'ouverture s'efface (≈ 2,1 s après le lancement).
  const [delay] = useState(() =>
    typeof window === 'undefined' || document.documentElement.classList.contains('splash-seen') ? 100 : Math.max(100, Math.round(2100 - performance.now())),
  );
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    introPlayed = true;
  }, []);
  const info = streakInfo(data, new Date());

  return (
    <header className={intro ? 'topbar topbar--intro' : 'topbar'} style={intro ? { ['--intro-delay' as string]: `${delay}ms` } : undefined}>
      {back ? (
        <button type="button" className="topbar__btn" aria-label="Retour" onClick={onBack}>
          <Icon name="chevL" />
        </button>
      ) : (
        <button type="button" className="topbar__btn" aria-label="Menu" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Icon name="menu" />
        </button>
      )}
      <span className="topbar__word" role="img" aria-label="PREMYO">
        {'PREMYO'.split('').map((l, i) => (
          <span key={i} className={l === 'Y' ? 'topbar__y' : undefined} style={{ ['--i' as string]: i }} aria-hidden="true">
            {l}
          </span>
        ))}
      </span>
      <span
        className={info.doneToday ? 'streak streak--lit topbar__streak' : 'streak topbar__streak'}
        role="img"
        aria-label={`Série : ${info.streak} séance${info.streak > 1 ? 's' : ''} de suite${info.doneToday ? ', séance du jour faite' : ''}`}
      >
        <Icon name="flame" size={20} filled />
        <b aria-hidden="true">{info.streak}</b>
      </span>
      {menu && <MenuSheet onClose={() => setMenu(false)} />}
    </header>
  );
}

/** Menu (☰) : thème et réglages, comme dans les apps que les joueurs connaissent. */
function MenuSheet({ onClose }: { onClose: () => void }) {
  const { data, update, notify, href } = usePlayer();
  const guide = useInstallGuide();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  // Quand le menu se ferme pour ouvrir autre chose, l'entrée d'historique est réutilisée au lieu d'être retirée.
  const leaving = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Le retour du téléphone ferme le menu au lieu de quitter la page (même principe que le tuto).
  useEffect(() => {
    if (!window.history.state?.premyoSheet) window.history.pushState({ ...window.history.state, premyoSheet: true }, '');
    const onPop = () => {
      if (window.history.state?.premyoSheet) return;
      leaving.current = true;
      ref.current?.close();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleClose = () => {
    if (!leaving.current && window.history.state?.premyoSheet) window.history.back();
    onClose();
  };
  const go = (path: string) => {
    leaving.current = true;
    ref.current?.close();
    router.replace(href(path));
  };

  const setTheme = (theme: Settings['theme']) => {
    update((d) => ({ ...d, settings: { ...d.settings, theme } }));
    notify('Enregistré');
  };

  return (
    <dialog
      ref={ref}
      className="menu"
      aria-labelledby="menu-title"
      onClose={handleClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="menu__panel">
        <div className="menu__head">
          <LogoMark size={36} />
          <h2 className="menu__title" id="menu-title">
            PREM<span>Y</span>O
          </h2>
          <button type="button" className="topbar__btn" aria-label="Fermer le menu" onClick={() => ref.current?.close()}>
            <Icon name="close" />
          </button>
        </div>

        <p className="menu__label" id="menu-theme">
          Thème
        </p>
        <ChipGroup
          name="Thème"
          describedBy="menu-theme"
          options={[
            { id: 'dark', label: 'Sombre' },
            { id: 'light', label: 'Clair' },
            { id: 'system', label: 'Auto' },
          ]}
          value={[data.settings.theme]}
          onChange={(n) => setTheme(n[0] as Settings['theme'])}
          columns={3}
        />

        <ul className="menu__list">
          <li>
            <button type="button" className="menu__row" onClick={() => go('/reglages')}>
              <Icon name="gear" size={20} />
              <span>
                <strong>Réglages</strong>
                <small>Sons, repos, vibration, mon lien</small>
              </span>
              <Icon name="chevR" size={18} />
            </button>
          </li>
          <li>
            <button
              type="button"
              className="menu__row"
              onClick={() => {
                leaving.current = true;
                ref.current?.close();
                guide.open();
              }}
            >
              <Icon name="playSquare" size={20} />
              <span>
                <strong>PREMYO sur l’écran d’accueil</strong>
                <small>{guide.installed ? 'Déjà installé' : 'Le tuto en 4 gestes'}</small>
              </span>
              <Icon name="chevR" size={18} />
            </button>
          </li>
          {TEAM.length > 0 && (
            <li>
              <button type="button" className="menu__row" onClick={() => go('/team')}>
                <Icon name="team" size={20} />
                <span>
                  <strong>Team PREMYO</strong>
                  <small>Les joueurs pros qui utilisent l’app</small>
                </span>
                <Icon name="chevR" size={18} />
              </button>
            </li>
          )}
        </ul>
      </div>
    </dialog>
  );
}
