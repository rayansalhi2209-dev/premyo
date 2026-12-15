import { billingUnavailable, currentSubscription, isPlayerId, json, playerSubscriptions, stripe } from '@/lib/billing';

export const dynamic = 'force-dynamic';

/**
 * POST /api/portal { j } → { url } du portail Stripe, où le joueur change de formule,
 * met à jour sa carte, télécharge ses factures ou résilie.
 */
export async function POST(req: Request) {
  if (!stripe) return billingUnavailable();
  const body = (await req.json().catch(() => null)) as { j?: unknown } | null;
  if (!isPlayerId(body?.j)) return json({ error: 'bad_request' }, 400);
  const player = body.j;

  try {
    const sub = currentSubscription(await playerSubscriptions(stripe, player));
    if (!sub) return json({ error: 'no_subscription' }, 404);
    const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
    const session = await stripe.billingPortal.sessions.create({
      customer,
      locale: 'fr',
      return_url: `${new URL(req.url).origin}/reglages?j=${player}`,
    });
    return json({ url: session.url });
  } catch (e) {
    console.error('[portal]', e);
    return json({ error: 'stripe' }, 502);
  }
}
