'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Toast } from './ui';
import { INSTALL_GUIDE_KEY, TRANSFER_PARAM, clearPlayer, decodeTransfer, emptyPlayer, loadPlayer, resolvePlayerId, resolveTheme, savePlayer, type PlayerData } from '@/lib/store';

interface PlayerContextValue {
  /** false tant que les données du navigateur ne sont pas chargées (rendu serveur / 1re peinture) */
  ready: boolean;
  playerId: string;
  data: PlayerData;
  update: (fn: (d: PlayerData) => PlayerData) => void;
  reset: () => void;
  notify: (message: string) => void;
  /** Ajoute l'identifiant joueur à un chemin interne : /profil → /profil?j=xxxx */
  href: (path: string, params?: Record<string, string>) => string;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [playerId, setPlayerId] = useState('');
  const [data, setData] = useState<PlayerData>(emptyPlayer);
  const [toast, setToast] = useState<string | null>(null);

  // Lecture du stockage local uniquement côté navigateur, après le montage.
  useEffect(() => {
    const id = resolvePlayerId();
    // Premier lancement depuis l'écran d'accueil (iPhone) : on reprend les données transmises par le lien.
    const url = new URL(window.location.href);
    const transfer = url.searchParams.get(TRANSFER_PARAM);
    if (transfer) {
      const imported = decodeTransfer(transfer);
      if (imported && !loadPlayer(id).profile) savePlayer(id, { ...loadPlayer(id), ...imported });
      // On arrive dans l'app installée : inutile de remontrer le tuto.
      try {
        localStorage.setItem(INSTALL_GUIDE_KEY, '1');
      } catch {
        /* stockage indisponible */
      }
      url.searchParams.delete(TRANSFER_PARAM);
      try {
        window.history.replaceState(null, '', url.toString());
      } catch {
        /* adresse non modifiable */
      }
    }
    setPlayerId(id);
    setData(loadPlayer(id));
    setReady(true);
  }, []);

  // Le thème initial est posé avant le rendu par THEME_BOOT_SCRIPT (pas de flash) ; ici on suit les changements.
  // La barre d'état du téléphone (meta theme-color) suit aussi le thème choisi.
  // En mode « Automatique », on suit en direct le passage clair / sombre de l'appareil.
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const apply = () => {
      root.dataset.theme = resolveTheme(data.settings.theme);
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    };
    apply();
    if (data.settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [ready, data.settings.theme]);

  const update = useCallback(
    (fn: (d: PlayerData) => PlayerData) =>
      setData((d) => {
        const next = fn(d);
        savePlayer(playerId, next);
        return next;
      }),
    [playerId],
  );

  const reset = useCallback(() => {
    clearPlayer(playerId);
    setData(emptyPlayer());
  }, [playerId]);

  const href = useCallback(
    (path: string, params: Record<string, string> = {}) => {
      const q = new URLSearchParams({ ...params, ...(playerId ? { j: playerId } : {}) });
      return `${path}?${q.toString()}`;
    },
    [playerId],
  );

  const clearToast = useCallback(() => setToast(null), []);

  const value = useMemo<PlayerContextValue>(
    () => ({ ready, playerId, data, update, reset, notify: setToast, href }),
    [ready, playerId, data, update, reset, href],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {toast && <Toast message={toast} onDone={clearToast} />}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer doit être utilisé dans <PlayerProvider>');
  return ctx;
}
