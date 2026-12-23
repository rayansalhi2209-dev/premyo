'use client';

import { AvailabilityForm, ProfileForm, ScheduleForm } from './Forms';
import { usePlayer } from './PlayerProvider';
import { TeamStrip } from './Team';
import { Icon, Logo, LogoMark, StepIndicator, type IconName } from './ui';

const PROMISES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'shield', title: 'Prévention', text: 'Des exercices ciblés ischios, adducteurs, chevilles.' },
  { icon: 'wave', title: 'Récupération', text: 'Une séance adaptée au lendemain de ton match.' },
  { icon: 'stretch', title: 'Mobilité', text: 'Hanches et dos plus libres pour jouer mieux.' },
];

/** Écran d'accueil avant l'inscription. */
function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="welcome">
      <div className="welcome__art" aria-hidden="true">
        <svg className="welcome__pitch" viewBox="0 0 360 260" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="wg" cx="50%" cy="40%" r="60%">
              <stop offset="0" stopColor="#d4ff3f" stopOpacity=".28" />
              <stop offset="1" stopColor="#d4ff3f" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="260" fill="url(#wg)" />
          <g fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="2">
            <rect x="30" y="20" width="300" height="300" rx="4" />
            <path d="M30 170h300" />
            <circle cx="180" cy="170" r="52" />
            <rect x="110" y="20" width="140" height="58" />
            <rect x="148" y="20" width="64" height="22" />
            <path d="M152 78a32 32 0 0 0 56 0" />
          </g>
          <path className="welcome__pulse" d="M20 170h96l14-34 20 68 18-52 12 18h160" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <LogoMark size={84} className="welcome__mark" />
      </div>
      <Logo />
      <h1 className="welcome__title">Ton corps, ton meilleur coéquipier.</h1>
      <p className="welcome__lead">Chaque jour, une séance courte construite autour de tes entraînements, de ton match et du matériel que tu as chez toi.</p>
      <ul className="welcome__list">
        {PROMISES.map((p) => (
          <li key={p.title}>
            <span className="welcome__icon" aria-hidden="true">
              <Icon name={p.icon} size={20} />
            </span>
            <span>
              <strong>{p.title}</strong>
              {p.text}
            </span>
          </li>
        ))}
      </ul>
      <TeamStrip />
      <button type="button" className="btn btn--primary btn--block btn--lg" onClick={onStart}>
        Créer mon profil
      </button>
      <p className="welcome__fine">2 minutes · sans compte · tes données restent sur ton téléphone</p>
    </div>
  );
}

/** Parcours de première configuration : bienvenue → profil → entraînements/matchs → disponibilités/matériel. */
export function Onboarding() {
  const { data, update } = usePlayer();
  if (!data.introSeen) {
    return (
      <div className="app">
        <main className="page">
          <Welcome
            onStart={() => {
              update((d) => ({ ...d, introSeen: true }));
              window.scrollTo(0, 0);
            }}
          />
        </main>
      </div>
    );
  }
  const step = !data.profile ? 1 : !data.schedule ? 2 : 3;
  const top = () => window.scrollTo(0, 0);

  return (
    <div className="app">
      <header className="setup__head">
        <Logo />
        <StepIndicator step={step} total={3} />
      </header>
      <main className="page">
        {step === 1 && (
          <>
            <h1 className="page-title">Mon profil joueur</h1>
            <p className="muted">Quelques infos pour adapter tes séances. Tu pourras les modifier à tout moment.</p>
            <ProfileForm
              initial={data.profile}
              mode="setup"
              onSubmit={(profile) => {
                update((d) => ({ ...d, profile }));
                top();
              }}
            />
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="page-title">Mes entraînements et mes matchs</h1>
            <p className="muted">PREMYO organise ta semaine autour de tes entraînements et de ton match.</p>
            <ScheduleForm
              initial={data.schedule}
              mode="setup"
              onSubmit={(schedule) => {
                update((d) => ({ ...d, schedule }));
                top();
              }}
            />
            <button type="button" className="link-btn back" onClick={() => update((d) => ({ ...d, profile: null }))}>
              <Icon name="chevL" /> Revenir au profil
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <h1 className="page-title">Mes disponibilités et mon matériel</h1>
            <p className="muted">On ajuste la durée et les exercices à ce que tu as chez toi.</p>
            <AvailabilityForm
              initial={data.availability}
              mode="setup"
              onSubmit={(availability) => {
                update((d) => ({ ...d, availability }));
                top();
              }}
            />
            <button type="button" className="link-btn back" onClick={() => update((d) => ({ ...d, schedule: null }))}>
              <Icon name="chevL" /> Revenir aux entraînements
            </button>
          </>
        )}
      </main>
    </div>
  );
}
