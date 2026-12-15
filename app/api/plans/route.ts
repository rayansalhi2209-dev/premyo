import { billingUnavailable, json, planOffers, stripe } from '@/lib/billing';

export const dynamic = 'force-dynamic';

/** GET /api/plans : formules et prix, lus dans Stripe. */
export async function GET() {
  if (!stripe) return billingUnavailable();
  try {
    const plans = await planOffers(stripe);
    if (plans.length === 0) return billingUnavailable();
    // Mis en cache 10 min par Vercel : un changement de prix dans Stripe apparaît vite.
    return json({ plans }, 200, { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=86400' });
  } catch (e) {
    console.error('[plans]', e);
    return json({ error: 'stripe' }, 502);
  }
}
