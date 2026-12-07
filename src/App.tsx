import { useCallback, useEffect, useState } from 'react';
import { Icon, Logo, StepIndicator, Toast } from './components/ui';
import { AvailabilityForm, ProfileForm, ScheduleForm } from './pages/Forms';
import { Home } from './pages/Home';
import { SessionPage } from './pages/Session';
import { SettingsPage } from './pages/SettingsPage';
import type { SessionTemplate } from './program';
import { clearPlayer, emptyPlayer, isSetupComplete, loadPlayer, playerLink, resolvePlayerId, savePlayer, toISO, type PlayerData } from './store';

type Route = 'home' | 'profile' | 'schedule' | 'availability' | 'settings' | 'session';

const MENU: { route: Route; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { route: 'home', label: 'Accueil', icon: 'home' },
  { route: 'profile', label: 'Mon profil', icon: 'user' },
  { route: 'schedule', label: 'Mes entraînements et mes matchs', icon: 'calendar' },
  { route: 'availability', label: 'Mes disponibilités et mon matériel', icon: 'bag' },
  { route: 'settings', label: 'Réglages', icon: 'gear' },
];

const TITLES: Record<Route, string> = {
  home: 'Accueil',
  profile: 'Mon profil joueur',
  schedule: 'Mes entraînements et mes matchs',
  availability: 'Mes disponibilités et mon matériel',
  settings: 'Réglages',
  session: 'Séance',
};

function readRoute(): Route {
  const h = window.location.hash.replace('#/', '') as Route;
  return h in TITLES ? h : 'home';
}

export default function App() {
  const [playerId] = useState(resolvePlayerId);
  const [data, setData] = useState<PlayerData>(() => loadPlayer(playerId));
  const [route, setRoute] = useState<Route>(readRoute);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [session, setSession] = useState<SessionTemplate | null>(null);

  const update = useCallback(
    (fn: (d: PlayerData) => PlayerData) =>
      setData((d) => {
        const n = fn(d);
        savePlayer(playerId, n);
        return n;
      }),
    [playerId],
  );

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
  }, [data.settings.theme]);

  const go = (r: Route) => {
    setMenuOpen(false);
    if (r !== readRoute()) window.location.hash = `#/${r}`;
    setRoute(r);
    window.scrollTo(0, 0);
  };

  const saved = () => setToast('Modifications enregistrées');
  const clearToast = useCallback(() => setToast(null), []);

  // ---------- Parcours de configuration (première ouverture) ----------
  if (!isSetupComplete(data)) {
    const step = !data.profile ? 1 : !data.schedule ? 2 : 3;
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
              <ProfileForm initial={data.profile} mode="setup" onSubmit={(profile) => update((d) => ({ ...d, profile }))} />
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="page-title">Mes entraînements et mes matchs</h1>
              <p className="muted">PREMYO organise ta semaine autour de tes entraînements et de ton match.</p>
              <ScheduleForm initial={data.schedule} mode="setup" onSubmit={(schedule) => update((d) => ({ ...d, schedule }))} />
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
                  go('home');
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

  // ---------- Séance en cours ----------
  if (route === 'session' && session) {
    return (
      <div className="app">
        <main className="page">
          <SessionPage
            data={data}
            tpl={session}
            onExit={() => go('home')}
            onComplete={() =>
              update((d) => {
                const iso = toISO(new Date());
                return d.completed.includes(iso) ? d : { ...d, completed: [...d.completed, iso] };
              })
            }
          />
        </main>
      </div>
    );
  }

  const current: Route = route === 'session' ? 'home' : route;

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Ouvrir le menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <Icon name="menu" />
        </button>
        <Logo compact />
        <span className="topbar__spacer" />
      </header>

      <div className={menuOpen ? 'drawer drawer--open' : 'drawer'} aria-hidden={!menuOpen}>
        <div className="drawer__backdrop" onClick={() => setMenuOpen(false)} />
        <nav className="drawer__panel" aria-label="Menu principal">
          <div className="drawer__head">
            <Logo />
            <button type="button" className="icon-btn" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
              <Icon name="close" />
            </button>
          </div>
          <div className="drawer__player">
            <span className="avatar">{(data.profile?.firstName[0] ?? '') + (data.profile?.lastName[0] ?? '')}</span>
            <div>
              <strong>
                {data.profile?.firstName} {data.profile?.lastName}
              </strong>
              <small>
                {data.profile?.position} · {data.profile?.level === 'Autre' ? data.profile?.levelOther : data.profile?.level}
              </small>
            </div>
          </div>
          <ul>
            {MENU.map((m) => (
              <li key={m.route}>
                <button
                  type="button"
                  className={current === m.route ? 'drawer__link drawer__link--on' : 'drawer__link'}
                  aria-current={current === m.route ? 'page' : undefined}
                  onClick={() => go(m.route)}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <Icon name={m.icon} /> {m.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <main className="page">
        {current !== 'home' && <h1 className="page-title">{TITLES[current]}</h1>}
        {current === 'home' && (
          <Home
            data={data}
            onStart={(s) => {
              setSession(s);
              go('session');
            }}
          />
        )}
        {current === 'profile' && (
          <ProfileForm
            initial={data.profile}
            mode="edit"
            onSubmit={(profile) => {
              update((d) => ({ ...d, profile }));
              saved();
            }}
          />
        )}
        {current === 'schedule' && (
          <ScheduleForm
            initial={data.schedule}
            mode="edit"
            onSubmit={(schedule) => {
              update((d) => ({ ...d, schedule }));
              saved();
            }}
          />
        )}
        {current === 'availability' && (
          <AvailabilityForm
            initial={data.availability}
            mode="edit"
            onSubmit={(availability) => {
              update((d) => ({ ...d, availability }));
              saved();
            }}
          />
        )}
        {current === 'settings' && (
          <SettingsPage
            initial={data.settings}
            link={playerLink(playerId)}
            onSave={(settings) => {
              update((d) => ({ ...d, settings }));
              saved();
            }}
            onReset={() => {
              clearPlayer(playerId);
              setData(emptyPlayer());
              window.location.hash = '';
            }}
          />
        )}
      </main>

      {toast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}
