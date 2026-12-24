'use client';

import { AppShell } from '@/components/AppShell';
import { ProfileForm } from '@/components/Forms';
import { useInstallGuide } from '@/components/InstallGuide';
import { usePlayer } from '@/components/PlayerProvider';
import { Icon } from '@/components/ui';
import Link from 'next/link';

export default function ProfilPage() {
  const { data, update, notify, href } = usePlayer();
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

      <div className="section-head">
        <h2 className="section-title">Mon programme</h2>
      </div>
      <Link href={href('/entrainements')} className="card linkrow">
        <span className="linkrow__icon" aria-hidden="true">
          <Icon name="calendar" size={20} />
        </span>
        <span className="linkrow__text">
          <strong>Mes entraînements et mes matchs</strong>
          <span>Jours d’entraînement, jour de match</span>
        </span>
        <Icon name="chevR" size={18} />
      </Link>

      <Link href={href('/disponibilites')} className="card linkrow">
        <span className="linkrow__icon" aria-hidden="true">
          <Icon name="bag" size={20} />
        </span>
        <span className="linkrow__text">
          <strong>Mes disponibilités et mon matériel</strong>
          <span>Durée des séances, élastique, rouleau…</span>
        </span>
        <Icon name="chevR" size={18} />
      </Link>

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
