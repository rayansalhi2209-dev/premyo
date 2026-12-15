'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePlayer } from './PlayerProvider';
import { cacheGrants, readCachedAccess, writeCachedAccess, type Access, type Plan } from '@/lib/access';
import { isSetupComplete } from '@/lib/store';

/**
 * checking : première vérification en cours
 * ok       : accès ouvert (essai, abonnement, ou cache encore valable hors ligne)
 * locked   : pas d'abonnement en cours → écran d'abonnement
 * error    : impossible de vérifier (hors ligne sans cache, Stripe indisponible)
 */
export type AccessPhase = 'checking' | 'ok' | 'locked' | 'error';

interface AccessContextValue {
  phase: AccessPhase;
  access: Access | null;
  refresh: () => Promise<void>;
  checkout: (plan: Plan) => Promise<void>;
  portal: () => Promise<void>;
  /** une redirection vers Stripe est en préparation */
  busy: boolean;
  error: string | null;
}

const AccessContext = createContext<AccessContextValue | null>(null);

/** Au-delà, on revérifie auprès de Stripe en arrière-plan (résiliation, échec de paiement). */
const RECHECK_MS = 6 * 3600 * 1000;

const MESSAGES: Record<string, string> = {
  network: 'Pas de connexion. Vérifie ton réseau et réessaie.',
  billing_unavailable: "Le paiement n'est pas disponible pour le moment. Réessaie dans quelques minutes.",
  stripe: 'Le service de paiement ne répond pas. Réessaie dans quelques minutes.',
  no_subscription: "Aucun abonnement n'est rattaché à ce lien.",
};

async function call<T>(input: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, { cache: 'no-store', ...init });
  } catch {
    throw new Error('network');
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? 'stripe');
  return body;
}

function messageOf(e: unknown): string {
  const code = e instanceof Error ? e.message : '';
  return MESSAGES[code] ?? MESSAGES.stripe;
}

export function AccessProvider({ children }: { children: ReactNode }) {
  const { ready, playerId, data, notify } = usePlayer();
  const [phase, setPhase] = useState<AccessPhase>('checking');
  const [access, setAccess] = useState<Access | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const setupDone = isSetupComplete(data);

  const apply = useCallback(
    (a: Access) => {
      setAccess(a);
      writeCachedAccess(playerId, a);
      setPhase(a.active ? 'ok' : 'locked');
      setError(null);
    },
    [playerId],
  );

  const check = useCallback(
    async (sessionId?: string) => {
      const q = new URLSearchParams({ j: playerId, ...(sessionId ? { session_id: sessionId } : {}) });
      try {
        const a = await call<Access>(`/api/access?${q}`);
        apply(a);
        return a;
      } catch (e) {
        // Hors ligne : on garde l'accès si le cache le permet encore.
        const cached = readCachedAccess(playerId);
        if (cacheGrants(cached)) {
          setAccess(cached);
          setPhase('ok');
        } else {
          setPhase('error');
          setError(messageOf(e));
        }
        return null;
      }
    },
    [playerId, apply],
  );

  const refresh = useCallback(async () => {
    await check();
  }, [check]);

  // Première vérification, une fois le joueur chargé et son profil terminé.
  useEffect(() => {
    if (!ready || !playerId || !setupDone || started.current) return;
    started.current = true;

    const url = new URL(window.location.href);
    const sessionId = url.searchParams.get('session_id');
    if (sessionId) {
      // Retour de la page de paiement Stripe.
      url.searchParams.delete('session_id');
      window.history.replaceState(null, '', url.toString());
      check(sessionId).then((a) => {
        if (a?.status === 'trialing') notify('Bienvenue ! Tes 7 jours gratuits commencent.');
        else if (a?.active) notify('Bienvenue ! Ton abonnement est actif.');
      });
      return;
    }

    const cached = readCachedAccess(playerId);
    if (cacheGrants(cached)) {
      setAccess(cached);
      setPhase('ok');
      if (Date.now() - cached!.checkedAt > RECHECK_MS) check();
    } else {
      check();
    }
  }, [ready, playerId, setupDone, check, notify]);

  // Paiement terminé dans un autre onglet (ou dans Safari depuis l'app installée) : on revérifie au retour.
  useEffect(() => {
    if (phase !== 'locked' && phase !== 'error') return;
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [phase, check]);

  // Retour arrière depuis Stripe : la page sort du cache du navigateur avec le bouton encore en attente.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const redirect = useCallback(async (path: string, body: object, onAccess?: (a: Access) => void) => {
    setBusy(true);
    setError(null);
    try {
      const res = await call<{ url?: string; already?: boolean; access?: Access }>(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.url) {
        window.location.assign(res.url);
        return; // la page change : on laisse le bouton en attente
      }
      if (res.access) onAccess?.(res.access);
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  }, []);

  const checkout = useCallback((plan: Plan) => redirect('/api/checkout', { j: playerId, plan }, apply), [redirect, playerId, apply]);
  const portal = useCallback(() => redirect('/api/portal', { j: playerId }), [redirect, playerId]);

  const value = useMemo<AccessContextValue>(
    () => ({ phase, access, refresh, checkout, portal, busy, error }),
    [phase, access, refresh, checkout, portal, busy, error],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): AccessContextValue {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error('useAccess doit être utilisé dans <AccessProvider>');
  return ctx;
}
