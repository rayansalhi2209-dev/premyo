import type Stripe from 'stripe';
import {
  billingMode,
  billingUnavailable,
  currentSubscription,
  DEV_ACCESS,
  isPlayerId,
  json,
  playerSubscriptions,
  stripe,
  toAccess,
} from '@/lib/billing';

export const dynamic = 'force-dynamic';

/**
 * GET /api/access?j=xxxx[&session_id=cs_…] → Access
 * Au retour de la page de paiement, session_id permet de confirmer l'abonnement tout de suite
 * (la recherche Stripe peut mettre jusqu'à une minute à le voir).
 */
export async function GET(req: Request) {
  if (billingMode === 'dev') return json(DEV_ACCESS);
  if (!stripe) return billingUnavailable();

  const params = new URL(req.url).searchParams;
  const player = params.get('j');
  if (!isPlayerId(player)) return json({ error: 'bad_request' }, 400);
  const sessionId = params.get('session_id');

  try {
    if (sessionId && /^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) {
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['subscription'] });
      if (session.client_reference_id !== player) return json({ error: 'forbidden' }, 403);
      const sub = session.subscription as Stripe.Subscription | null;
      if (session.status === 'complete' && sub && typeof sub === 'object') return json(toAccess(sub, false));
    }

    const subs = await playerSubscriptions(stripe, player);
    return json(toAccess(currentSubscription(subs), subs.length === 0));
  } catch (e) {
    console.error('[access]', e);
    return json({ error: 'stripe' }, 502);
  }
}
