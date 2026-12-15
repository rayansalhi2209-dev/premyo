// Abonnements Stripe — code serveur uniquement (importé par les routes /api).
//
// Pas de base de données : Stripe fait référence. Chaque abonnement porte l'identifiant
// du joueur (son lien personnel ?j=xxxx) dans ses métadonnées, et on le retrouve
// avec la recherche Stripe.

import Stripe from 'stripe';
import { NO_ACCESS, PLAYER_ID_RE, type Access, type Plan, type PlanOffer } from './access';

const secret = process.env.STRIPE_SECRET_KEY;

export const stripe = secret ? new Stripe(secret) : null;

/**
 * live    : clé Stripe présente
 * dev     : pas de clé en développement local → l'app reste ouverte
 * missing : pas de clé en production → l'app reste fermée et l'écran d'abonnement affiche une erreur
 */
export const billingMode: 'live' | 'dev' | 'missing' = stripe ? 'live' : process.env.NODE_ENV === 'production' ? 'missing' : 'dev';

export const PRICE_IDS: Record<Plan, string | undefined> = {
  mensuel: process.env.STRIPE_PRICE_MONTHLY || undefined,
  annuel: process.env.STRIPE_PRICE_YEARLY || undefined,
};

export const DEV_ACCESS: Access = { ...NO_ACCESS, active: true, status: 'dev', trialAvailable: false };

/** Paiement en échec : Stripe relance pendant quelques jours, on laisse l'accès ouvert. */
const GRANTING: ReadonlySet<Stripe.Subscription.Status> = new Set(['trialing', 'active', 'past_due']);
/** Marge pour s'entraîner hors ligne après la date de renouvellement. */
const OFFLINE_GRACE_MS = 3 * 24 * 3600 * 1000;

export function isPlayerId(id: unknown): id is string {
  return typeof id === 'string' && PLAYER_ID_RE.test(id);
}

export function isPlan(p: unknown): p is Plan {
  return p === 'mensuel' || p === 'annuel';
}

/** Tous les abonnements (passés et en cours) rattachés à ce joueur. */
export async function playerSubscriptions(s: Stripe, playerId: string): Promise<Stripe.Subscription[]> {
  // playerId est validé par PLAYER_ID_RE : aucune apostrophe ne peut casser la requête.
  const res = await s.subscriptions.search({ query: `metadata['player']:'${playerId}'`, limit: 20 });
  return res.data;
}

/** L'abonnement qui compte : un abonnement en cours d'abord, sinon le plus récent. */
export function currentSubscription(subs: Stripe.Subscription[]): Stripe.Subscription | null {
  const sorted = [...subs].sort((a, b) => b.created - a.created);
  return sorted.find((s) => GRANTING.has(s.status)) ?? sorted[0] ?? null;
}

function planOf(sub: Stripe.Subscription): Plan | null {
  const price = sub.items.data[0]?.price.id;
  if (price && price === PRICE_IDS.annuel) return 'annuel';
  if (price && price === PRICE_IDS.mensuel) return 'mensuel';
  const interval = sub.items.data[0]?.price.recurring?.interval;
  return interval === 'year' ? 'annuel' : interval === 'month' ? 'mensuel' : null;
}

export function toAccess(sub: Stripe.Subscription | null, trialAvailable: boolean): Access {
  if (!sub) return { ...NO_ACCESS, trialAvailable };
  const active = GRANTING.has(sub.status);
  const ms = (s: number | null | undefined) => (s ? s * 1000 : null);
  // Depuis l'API 2025-03-31, la période est portée par les lignes de l'abonnement.
  const periodEnd = ms(sub.items.data[0]?.current_period_end) ?? ms(sub.cancel_at);
  const trialEnd = sub.status === 'trialing' ? ms(sub.trial_end) : null;
  const end = sub.status === 'past_due' ? Date.now() : (trialEnd ?? periodEnd ?? Date.now());
  const status: Access['status'] =
    sub.status === 'trialing' ? 'trialing' : sub.status === 'active' ? 'active' : sub.status === 'past_due' ? 'past_due' : 'canceled';
  return {
    active,
    status,
    plan: planOf(sub),
    trialEnd,
    periodEnd,
    canceling: active && (sub.cancel_at_period_end || Boolean(sub.cancel_at)),
    until: active ? end + OFFLINE_GRACE_MS : null,
    trialAvailable,
  };
}

/** Prix affichés sur l'écran d'abonnement, lus dans Stripe : on change un prix sans toucher au code. */
export async function planOffers(s: Stripe): Promise<PlanOffer[]> {
  const entries = (Object.entries(PRICE_IDS) as [Plan, string | undefined][]).filter((e): e is [Plan, string] => Boolean(e[1]));
  const prices = await Promise.all(entries.map(([, id]) => s.prices.retrieve(id)));
  return prices.flatMap((p, i) => {
    const raw = p.recurring?.interval;
    const interval: PlanOffer['interval'] | null = raw === 'month' ? 'month' : raw === 'year' ? 'year' : null;
    if (p.unit_amount == null || !interval) return [];
    return [{ id: entries[i][0], amount: p.unit_amount, currency: p.currency, interval }];
  });
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export function billingUnavailable() {
  return json({ error: 'billing_unavailable' }, 503);
}
