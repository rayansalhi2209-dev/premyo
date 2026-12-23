'use client';

import { useState } from 'react';
import { ChipGroup, Field, Icon } from './ui';
import { useInstallGuide } from './InstallGuide';
import type { Settings } from '@/lib/store';

export function SettingsPage({
  initial,
  link,
  onSave,
  onReset,
}: {
  initial: Settings;
  link: string;
  onSave: (s: Settings) => void;
  onReset: () => void;
}) {
  const [s, setS] = useState<Settings>(initial);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const guide = useInstallGuide();
  // Enregistrement automatique à chaque changement, confirmé discrètement (pas de bouton « Enregistrer »).
  const change = (next: Settings) => {
    setS(next);
    onSave(next);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copie ton lien personnel :', link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="form">
      <section className="card">
        <h2 className="card__title">Affichage</h2>
        <Field label="Thème" htmlFor="theme">
          <ChipGroup
            name="Thème"
            options={[
              { id: 'dark', label: 'Sombre' },
              { id: 'light', label: 'Clair' },
              { id: 'system', label: 'Automatique' },
            ]}
            value={[s.theme]}
            onChange={(n) => change({ ...s, theme: n[0] as Settings['theme'] })}
            columns={3}
          />
        </Field>
      </section>

      <section className="card">
        <h2 className="card__title">Séances</h2>
        <Field label="Repos entre deux exercices" htmlFor="rest">
          <ChipGroup
            name="Repos entre deux exercices"
            options={[
              { id: 10, label: '10 s' },
              { id: 15, label: '15 s' },
              { id: 20, label: '20 s' },
              { id: 30, label: '30 s' },
            ]}
            value={[s.restSeconds]}
            onChange={(n) => change({ ...s, restSeconds: Number(n[0]) })}
            columns={4}
          />
        </Field>
        <label className="switch">
          <span>
            <strong>Sons</strong>
            <small>Coup de sifflet au début et à la fin de la séance, bip à chaque exercice</small>
          </span>
          <input type="checkbox" role="switch" checked={s.sound} onChange={(e) => change({ ...s, sound: e.target.checked })} />
          <i aria-hidden="true" />
        </label>
        <label className="switch">
          <span>
            <strong>Vibration</strong>
            <small>Sur les téléphones compatibles</small>
          </span>
          <input type="checkbox" role="switch" checked={s.vibration} onChange={(e) => change({ ...s, vibration: e.target.checked })} />
          <i aria-hidden="true" />
        </label>
      </section>

      <section className="card">
        <h2 className="card__title">Écran d’accueil</h2>
        <p className="muted small">
          {guide.installed ? 'PREMYO est déjà sur ton écran d’accueil.' : 'Ajoute PREMYO sur ton écran d’accueil : il s’ouvre en plein écran, comme une vraie app.'}
        </p>
        <button type="button" className="btn btn--ghost btn--block" onClick={guide.open}>
          Voir le tuto
        </button>
      </section>

      <section className="card">
        <h2 className="card__title">Mon lien personnel</h2>
        <p className="muted small">
          Garde ce lien dans tes favoris ou sur ton écran d'accueil : il ouvre directement ton espace PREMYO.
        </p>
        <div className="linkbox">
          <code>{link}</code>
          <button type="button" className="btn btn--ghost btn--sm" onClick={copy}>
            <Icon name="link" /> {copied ? 'Lien copié' : 'Copier'}
          </button>
        </div>
      </section>

      <section className="card card--danger">
        <h2 className="card__title">Réinitialiser mes données</h2>
        <p className="muted small">Efface ton profil, ton planning et l'historique de tes séances sur cet appareil.</p>
        {!confirmReset ? (
          <button type="button" className="btn btn--danger-ghost btn--block" onClick={() => setConfirmReset(true)}>
            Réinitialiser
          </button>
        ) : (
          <div className="confirm" role="alertdialog" aria-label="Confirmer la réinitialisation">
            <p>
              <strong>Effacer toutes tes données ?</strong> Cette action est définitive.
            </p>
            <div className="confirm__row">
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                Garder mes données
              </button>
              <button type="button" className="btn btn--danger" onClick={onReset}>
                Tout effacer
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
