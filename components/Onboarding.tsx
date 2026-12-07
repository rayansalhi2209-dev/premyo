'use client';

import { AvailabilityForm, ProfileForm, ScheduleForm } from './Forms';
import { usePlayer } from './PlayerProvider';
import { Icon, Logo, StepIndicator } from './ui';

/** Parcours de première configuration : profil → entraînements/matchs → disponibilités/matériel. */
export function Onboarding() {
  const { data, update } = usePlayer();
  const step = !data.profile ? 1 : !data.schedule ? 2 : 3;
  const top = () => window.scrollTo(0, 0);

  return (
    <div className="app app--setup">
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
