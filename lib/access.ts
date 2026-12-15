// Accès payant : types partagés entre le serveur (routes /api) et le navigateur.
// Aucun import serveur ici : ce fichier est aussi chargé côté client.

export type Plan = 'mensuel' | 'annuel';

export const TRIAL_DAYS = 7;

/** Même règle que resolvePlayerId (lib/store.ts) : protège aussi la requête de recherche Stripe. */
export const PLAYER_ID_RE = /^[a-z0-9]{4,32}$/;

export interface PlanOffer {
  id: Plan;
  /** montant en centimes */
  amount: number;
  currency: string;
  interval: 'month' | 'year';
}

export type AccessStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'none' | 'dev';

export interface Access {
  active: boolean;
  status: AccessStatus;
  plan: Plan | null;
  /** fin de l'essai gratuit (ms) */
  trialEnd: number | null;
  /** fin de la période en cours : prochain prélèvement, ou fin de l'accès si résilié (ms) */
  periodEnd: number | null;
  /** résilié : l'accès s'arrête à periodEnd */
  canceling: boolean;
  /** l'accès est garanti jusqu'à cette date sans revérifier (ms), marge hors ligne comprise */
  until: number | null;
  /** jamais abonné : l'essai gratuit est proposé */
  trialAvailable: boolean;
}

export const NO_ACCESS: Access = {
  active: false,
  status: 'none',
  plan: null,
  trialEnd: null,
  periodEnd: null,
  canceling: false,
  until: null,
  trialAvailable: true,
};

export function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100);
}

export function formatDay(ms: number): string {
  return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

// ---------- Cache dans le navigateur ----------
// Évite d'interroger Stripe à chaque ouverture et permet de s'entraîner hors ligne.

const CACHE_PREFIX = 'premyo:access:';

export interface CachedAccess extends Access {
  checkedAt: number;
}

export function readCachedAccess(playerId: string): CachedAccess | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + playerId);
    return raw ? (JSON.parse(raw) as CachedAccess) : null;
  } catch {
    return null;
  }
}

export function writeCachedAccess(playerId: string, access: Access) {
  try {
    localStorage.setItem(CACHE_PREFIX + playerId, JSON.stringify({ ...access, checkedAt: Date.now() }));
  } catch {
    /* stockage indisponible : on revérifiera à la prochaine ouverture */
  }
}

/** L'accès en cache est encore valable (sans réseau). */
export function cacheGrants(c: CachedAccess | null): boolean {
  return Boolean(c?.active && c.until && c.until > Date.now());
}
