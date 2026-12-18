import { TRIAL_DAYS } from '@/lib/access';
import {
  billingUnavailable,
  currentSubscription,
  isPlan,
  isPlayerId,
  json,
  playerSubscriptions,
  PRICE_IDS,
  stripe,
  toAccess,
} from '@/lib/billing';

export const dynamic = 'force-dynamic';

/**
 * POST /api/checkout { j, plan } → { url } de la page de paiement Stripe.
 * Essai gratuit de 7 jours si le joueur n'a jamais été abonné ; la carte est demandée dès maintenant
 * et Stripe prélève à la fin de l'essai, sauf résiliation.
 */
export async function POST(req: Request) {
  if (!stripe) return billingUnavailable();
  const body = (await req.json().catch(() => null)) as { j?: unknown; plan?: unknown } | null;
  if (!isPlayerId(body?.j) || !isPlan(body?.plan)) return json({ error: 'bad_request' }, 400);
  const price = PRICE_IDS[body.plan];
  if (!price) return json({ error: 'unknown_plan' }, 400);
  const player = body.j;

  try {
    const subs = await playerSubscriptions(stripe, player);
    const current = toAccess(currentSubscription(subs), subs.length === 0);
    // Déjà abonné (paiement fait dans un autre onglet, par exemple) : pas de second abonnement.
    if (current.active) return json({ already: true, access: current });

    const origin = new URL(req.url).origin;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      // Paiement Stripe classique : PREMYO reste le vendeur et déclare sa TVA.
      // Sans ce réglage, Stripe applique « Managed Payments » (activé par défaut sur le compte),
      // qui exige un code fiscal sur le produit et fait de Stripe le vendeur officiel.
      managed_payments: { enabled: false },
      line_items: [{ price, quantity: 1 }],
      client_reference_id: player,
      metadata: { player },
      subscription_data: {
        metadata: { player },
        ...(current.trialAvailable ? { trial_period_days: TRIAL_DAYS } : {}),
      },
      allow_promotion_codes: true,
      locale: 'fr',
      success_url: `${origin}/?j=${player}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?j=${player}`,
    });
    if (!session.url) throw new Error('Session Stripe sans URL');
    return json({ url: session.url });
  } catch (e) {
    console.error('[checkout]', e);
    return json({ error: 'stripe' }, 502);
  }
}
