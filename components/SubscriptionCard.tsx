'use client';

import { useEffect } from 'react';
import { useAccess } from './AccessProvider';
import { Icon } from './ui';
import { formatDay, type Access } from '@/lib/access';

function summary(a: Access): { tag: string; text: string; warn?: boolean } {
  const plan = a.plan === 'annuel' ? 'Formule annuelle' : a.plan === 'mensuel' ? 'Formule mensuelle' : 'Abonnement';
  const end = a.periodEnd ? formatDay(a.periodEnd) : null;
  if (a.status === 'trialing') {
    const trialEnd = a.trialEnd ? formatDay(a.trialEnd) : end;
    return a.canceling
      ? { tag: 'Essai gratuit', text: `Ton essai se termine le ${trialEnd}, sans prélèvement.` }
      : { tag: 'Essai gratuit', text: `${plan} · premier prélèvement le ${trialEnd}.` };
  }
  if (a.status === 'past_due') {
    return { tag: 'Paiement en échec', text: 'Le dernier prélèvement n’est pas passé. Mets à jour ta carte pour garder ton accès.', warn: true };
  }
  if (a.canceling) return { tag: 'Résilié', text: `Ton accès reste ouvert jusqu’au ${end}.` };
  return { tag: 'Actif', text: `${plan} · prochain prélèvement le ${end}.` };
}

/** Réglages : état de l'abonnement et accès au portail Stripe (formule, carte, factures, résiliation). */
export function SubscriptionCard() {
  const { access, refresh, portal, busy, error } = useAccess();
  const dev = access?.status === 'dev';

  // Revérifie à l'ouverture des réglages : une résiliation faite dans le portail apparaît tout de suite.
  useEffect(() => {
    if (!dev) refresh();
  }, []);

  if (!access) return null;

  if (dev) {
    return (
      <section className="card">
        <h2 className="card__title">Mon abonnement</h2>
        <p className="muted small">Paiement désactivé : aucune clé Stripe n’est configurée sur ce poste de développement.</p>
      </section>
    );
  }

  const s = summary(access);
  return (
    <section className="card card--sub">
      <h2 className="card__title">
        <span>Mon abonnement</span> <span className={s.warn ? 'pill pill--warn' : 'pill pill--tag'}>{s.tag}</span>
      </h2>
      <p className="muted small">{s.text}</p>
      {error && (
        <p className="note note--bad" role="alert">
          <Icon name="alert" size={18} /> {error}
        </p>
      )}
      <button type="button" className="btn btn--ghost btn--block" onClick={portal} disabled={busy} aria-busy={busy}>
        {busy ? 'Ouverture…' : 'Gérer mon abonnement'}
      </button>
      <p className="field__hint">Changer de formule, mettre à jour ta carte, voir tes factures ou résilier.</p>
    </section>
  );
}
