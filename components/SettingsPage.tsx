'use client';

import { useEffect, useState } from 'react';
import { ChipGroup, Field, Icon } from './ui';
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
  const install = useInstall();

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
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(s);
      }}
    >
      <section className="card">
        <h2 className="card__title">Affichage</h2>
        <Field label="Thème" htmlFor="theme">
          <ChipGroup
            name="Thème"
            options={[
              { id: 'system', label: 'Automatique' },
              { id: 'light', label: 'Clair' },
              { id: 'dark', label: 'Sombre' },
            ]}
            value={[s.theme]}
            onChange={(n) => setS({ ...s, theme: n[0] as Settings['theme'] })}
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
            onChange={(n) => setS({ ...s, restSeconds: Number(n[0]) })}
            columns={4}
          />
        </Field>
        <label className="switch">
          <span>
            <strong>Signal sonore</strong>
            <small>Un bip à la fin de chaque exercice</small>
          </span>
          <input type="checkbox" role="switch" checked={s.sound} onChange={(e) => setS({ ...s, sound: e.target.checked })} />
          <i aria-hidden="true" />
        </label>
        <label className="switch">
          <span>
            <strong>Vibration</strong>
            <small>Sur les téléphones compatibles</small>
          </span>
          <input type="checkbox" role="switch" checked={s.vibration} onChange={(e) => setS({ ...s, vibration: e.target.checked })} />
          <i aria-hidden="true" />
        </label>
      </section>

      {install.state !== 'installed' && (
        <section className="card card--install">
          <h2 className="card__title">Installer PREMYO</h2>
          <p className="muted small">Ajoute PREMYO sur ton écran d'accueil : il s'ouvre en plein écran, comme une vraie app.</p>
          {install.state === 'prompt' ? (
            <button type="button" className="btn btn--ghost btn--block" onClick={install.run}>
              Ajouter à l'écran d'accueil
            </button>
          ) : (
            <ol className="howto">
              <li>
                Sur iPhone, touche <strong>Partager</strong> en bas de Safari.
              </li>
              <li>
                Choisis <strong>Sur l'écran d'accueil</strong>, puis <strong>Ajouter</strong>.
              </li>
            </ol>
          )}
        </section>
      )}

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

      <div className="form__actions">
        <button type="submit" className="btn btn--primary btn--block">
          Enregistrer
        </button>
      </div>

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
    </form>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

/** Proposition d'installation (Android / Chrome) ou consignes manuelles (iPhone). */
function useInstall() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  return {
    state: installed ? ('installed' as const) : evt ? ('prompt' as const) : ('manual' as const),
    run: () => evt?.prompt().finally(() => setEvt(null)),
  };
}
