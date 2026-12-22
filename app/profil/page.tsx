'use client';

import { AppShell } from '@/components/AppShell';
import { ProfileForm } from '@/components/Forms';
import { useInstallGuide } from '@/components/InstallGuide';
import { usePlayer } from '@/components/PlayerProvider';
import { Icon } from '@/components/ui';

export default function ProfilPage() {
  const { data, update, notify } = usePlayer();
  const guide = useInstallGuide();
  return (
    <AppShell title="Mon profil joueur">
      <ProfileForm
        initial={data.profile}
        mode="edit"
        onSubmit={(profile) => {
          update((d) => ({ ...d, profile }));
          notify('Modifications enregistrées');
        }}
      />

      <section className="card faq" aria-labelledby="faq-title">
        <h2 className="card__title" id="faq-title">
          Questions fréquentes
        </h2>
        <details className="faq__item">
          <summary>
            Comment mettre l’app sur l’écran d’accueil ?
            <Icon name="chevD" size={18} />
          </summary>
          <div className="faq__answer">
            <p>
              {guide.installed
                ? 'C’est déjà fait : tu utilises PREMYO depuis ton écran d’accueil.'
                : 'En quatre gestes depuis ton navigateur, sur iPhone comme sur Android. Ensuite, PREMYO s’ouvre en plein écran, comme une vraie app.'}
            </p>
            <button type="button" className="btn btn--ghost btn--block" onClick={guide.open}>
              <Icon name="playSquare" size={18} /> Voir le tuto pas à pas
            </button>
          </div>
        </details>
      </section>
    </AppShell>
  );
}
