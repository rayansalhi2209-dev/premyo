'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Loading } from './AppShell';
import { useAccess } from './AccessProvider';
import { usePlayer } from './PlayerProvider';
import { Icon, Logo, type IconName } from './ui';
import { formatDay, formatPrice, TRIAL_DAYS, type Plan, type PlanOffer } from '@/lib/access';

const INCLUDED: { icon: IconName; title: string; text: string }[] = [
  { icon: 'calendar', title: 'Une séance chaque jour', text: 'Construite autour de tes entraînements et de ton match.' },
  { icon: 'play', title: 'Chaque exercice en démonstration', text: 'Le mouvement animé et le muscle qu’il travaille.' },
  { icon: 'flame', title: 'Ton suivi semaine après semaine', text: 'Séances faites, série en cours, ressenti.' },
];

const PER: Record<PlanOffer['interval'], string> = { month: 'mois', year: 'an' };

/** Laisse passer si l'accès est ouvert ; sinon affiche l'écran d'abonnement. */
export function RequireAccess({ children }: { children: ReactNode }) {
  const { phase } = useAccess();
  if (phase === 'checking') return <Loading />;
  if (phase === 'ok') return <>{children}</>;
  return <Paywall />;
}

function usePlans() {
  const [plans, setPlans] = useState<PlanOffer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    fetch('/api/plans')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b: { plans: PlanOffer[] }) => alive && setPlans(b.plans))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);
  return { plans, failed, retry: () => setAttempt((n) => n + 1) };
}

function Paywall() {
  const { data } = usePlayer();
  const { phase, access, checkout, refresh, busy, error } = useAccess();
  const { plans, failed, retry } = usePlans();
  const [choice, setChoice] = useState<Plan | null>(null);
  const [checking, setChecking] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const monthly = plans?.find((p) => p.interval === 'month');
  const yearly = plans?.find((p) => p.interval === 'year');
  // L'annuel est présélectionné quand il existe : c'est la formule la plus avantageuse.
  const selected = plans?.find((p) => p.id === choice) ?? yearly ?? monthly ?? null;
  const saving = monthly && yearly ? Math.round((1 - yearly.amount / (monthly.amount * 12)) * 100) : 0;

  const trial = access?.trialAvailable ?? true;
  const returning = access?.status === 'canceled';
  const firstName = data.profile?.firstName.trim();
  const firstCharge = formatDay(Date.now() + TRIAL_DAYS * 24 * 3600 * 1000);

  const verify = async () => {
    setChecking(true);
    setNotFound(false);
    await refresh();
    setChecking(false);
    setNotFound(true); // si l'accès s'ouvre, cet écran disparaît avant d'afficher le message
  };

  return (
    <div className="app">
      <main className="page paywall">
        <header className="paywall__head">
          <Logo compact />
        </header>

        {trial && <p className="paywall__eyebrow">{TRIAL_DAYS} jours offerts</p>}
        <h1 className="page-title paywall__title">
          {returning ? 'Content de te revoir' : 'Ton programme est prêt'}
          {firstName ? `, ${firstName}` : ''}.
        </h1>
        <p className="muted paywall__lead">
          {returning
            ? 'Ton abonnement est terminé. Ton profil et ton historique sont toujours là : reprends où tu t’étais arrêté.'
            : trial
              ? `Essaie PREMYO gratuitement pendant ${TRIAL_DAYS} jours. Rien n’est prélevé aujourd’hui, et tu peux résilier en deux clics depuis les réglages.`
              : 'Abonne-toi pour retrouver tes séances.'}
        </p>

        <ul className="welcome__list paywall__list">
          {INCLUDED.map((i) => (
            <li key={i.title}>
              <span className="welcome__icon" aria-hidden="true">
                <Icon name={i.icon} size={20} />
              </span>
              <span>
                <strong>{i.title}</strong>
                {i.text}
              </span>
            </li>
          ))}
        </ul>

        {failed ? (
          <div className="note note--bad" role="alert">
            <Icon name="alert" size={18} />
            <span>
              Les formules n’ont pas pu être chargées.{' '}
              <button type="button" className="link-btn link-btn--inline" onClick={retry}>
                Réessayer
              </button>
            </span>
          </div>
        ) : !plans ? (
          <div className="plans" aria-busy="true" aria-label="Chargement des formules">
            <span className="plan plan--skeleton" />
            <span className="plan plan--skeleton" />
          </div>
        ) : (
          <fieldset className="plans">
            <legend className="sr-only">Choisis ta formule</legend>
            {[yearly, monthly].map(
              (p) =>
                p && (
                  <label key={p.id} className={p.id === selected?.id ? 'plan plan--on' : 'plan'}>
                    <input
                      type="radio"
                      name="plan"
                      value={p.id}
                      checked={p.id === selected?.id}
                      onChange={() => setChoice(p.id)}
                      className="sr-only"
                    />
                    <span className="plan__radio" aria-hidden="true" />
                    <span className="plan__name">
                      {p.interval === 'year' ? 'Annuel' : 'Mensuel'}
                      {p.interval === 'year' && saving > 0 && <span className="plan__save">−{saving} %</span>}
                    </span>
                    <span className="plan__price">
                      {formatPrice(p.amount, p.currency)}
                      <small> / {PER[p.interval]}</small>
                    </span>
                    {p.interval === 'year' && (
                      <span className="plan__hint">soit {formatPrice(Math.round(p.amount / 12), p.currency)} par mois</span>
                    )}
                  </label>
                ),
            )}
          </fieldset>
        )}

        {selected && trial && (
          <dl className="paywall__timeline">
            <div>
              <dt>Aujourd’hui</dt>
              <dd>0 €</dd>
            </div>
            <div>
              <dt>Le {firstCharge}</dt>
              <dd>
                {formatPrice(selected.amount, selected.currency)} / {PER[selected.interval]}
              </dd>
            </div>
          </dl>
        )}

        {error && (
          <p className="note note--bad" role="alert">
            <Icon name="alert" size={18} /> {error}
          </p>
        )}

        <div className="paywall__actions">
          <button
            type="button"
            className="btn btn--primary btn--block btn--lg"
            disabled={!selected || busy}
            aria-busy={busy}
            onClick={() => selected && checkout(selected.id)}
          >
            {busy ? 'Ouverture du paiement…' : trial ? 'Essayer gratuitement' : 'M’abonner'}
          </button>
          <p className="welcome__fine">Paiement sécurisé par Stripe · Résiliable à tout moment</p>
        </div>

        <div className="paywall__restore">
          <button type="button" className="link-btn" onClick={verify} disabled={checking}>
            {checking ? 'Vérification…' : 'Déjà abonné ? Vérifier mon accès'}
          </button>
          {notFound && !checking && phase === 'locked' && (
            <p className="muted small" role="status">
              Aucun abonnement en cours pour ce lien. Si tu as payé il y a moins d’une minute, réessaie dans un instant.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
