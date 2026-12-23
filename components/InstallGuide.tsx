'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './ui';
import { LOGO_BOWL, LOGO_STEM } from '@/lib/logo';
import { usePlayer } from './PlayerProvider';
import { detectDevice, isStandalone, type Browser, type Platform } from '@/lib/device';
import { INSTALL_GUIDE_KEY, TRANSFER_PARAM, encodeTransfer } from '@/lib/store';

/**
 * Tuto « Mettre PREMYO sur l'écran d'accueil » : feuille en 4 étapes illustrées (iPhone / Android),
 * ouverte d'elle-même au tout premier lancement sur téléphone, et à la demande depuis Mon profil.
 */

type Os = 'ios' | 'android';
type Scene = 'share' | 'sheet' | 'confirm' | 'home' | 'menu' | 'menuList' | 'dialog';
interface Step {
  scene: Scene;
  title: string;
  text: string;
}

const STEPS: Record<Os, Step[]> = {
  ios: [
    { scene: 'share', title: 'Touche « Partager »', text: 'C’est le carré avec une flèche vers le haut, dans la barre de Safari.' },
    { scene: 'sheet', title: 'Choisis « Sur l’écran d’accueil »', text: 'Fais défiler la liste vers le bas si tu ne le vois pas tout de suite.' },
    { scene: 'confirm', title: 'Touche « Ajouter »', text: 'Laisse « Ouvrir comme app web » activé, puis valide en haut à droite.' },
    { scene: 'home', title: 'C’est dans la poche !', text: 'Lance PREMYO depuis ton écran d’accueil : plein écran, comme une vraie app.' },
  ],
  android: [
    { scene: 'menu', title: 'Ouvre le menu ⋮', text: 'Les trois points, en haut à droite de Chrome.' },
    { scene: 'menuList', title: 'Touche « Ajouter à l’écran d’accueil »', text: 'Selon ton téléphone, c’est écrit « Installer l’application ».' },
    { scene: 'dialog', title: 'Confirme avec « Installer »', text: 'Ton téléphone place l’icône PREMYO tout seul.' },
    { scene: 'home', title: 'C’est dans la poche !', text: 'Lance PREMYO depuis ton écran d’accueil : plein écran, comme une vraie app.' },
  ],
};

/** Précision quand le navigateur n'est pas celui des illustrations. */
function browserNote(os: Os, platform: Platform, browser: Browser): string | null {
  if (os === 'ios') {
    if (platform === 'ios' && browser !== 'safari')
      return 'Tu n’es pas sur Safari : touche le bouton Partager de ton navigateur (en haut, dans la barre d’adresse), puis « Sur l’écran d’accueil ». Sinon, ouvre ce lien dans Safari.';
    return 'Pas de bouton Partager ? Sur les iPhone récents, touche « ··· » en bas à droite, puis « Partager ».';
  }
  if (platform === 'android' && browser === 'samsung') return 'Sur Samsung Internet : touche ≡ en bas à droite, puis « Ajouter la page à » → « Écran d’accueil ».';
  if (platform === 'android' && browser === 'firefox') return 'Sur Firefox : touche ⋮, puis « Installer » ou « Ajouter à l’écran d’accueil ».';
  return null;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const InstallGuideContext = createContext<{ open: () => void; installed: boolean }>({ open: () => {}, installed: false });

export function useInstallGuide() {
  return useContext(InstallGuideContext);
}

export function InstallGuideProvider({ children }: { children: ReactNode }) {
  const { ready, data } = usePlayer();
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  // Android / ordinateur : Chrome propose l'installation en une touche.
  useEffect(() => {
    setInstalled(isStandalone());
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Tout premier lancement sur téléphone : le tuto s'ouvre une fois l'animation d'ouverture passée.
  useEffect(() => {
    if (!ready || isStandalone() || detectDevice().platform === 'desktop') return;
    try {
      if (localStorage.getItem(INSTALL_GUIDE_KEY)) return;
      localStorage.setItem(INSTALL_GUIDE_KEY, '1');
    } catch {
      return;
    }
    const splashDone = document.documentElement.classList.contains('splash-seen');
    const t = window.setTimeout(() => setOpen(true), splashDone ? 500 : 2400);
    return () => window.clearTimeout(t);
  }, [ready]);

  // iPhone : pendant le tuto, les données du joueur voyagent dans le lien, pour que l'app installée les retrouve.
  useEffect(() => {
    if (!open || !data.profile || detectDevice().platform !== 'ios' || isStandalone()) return;
    const url = new URL(window.location.href);
    url.searchParams.set(TRANSFER_PARAM, encodeTransfer(data));
    try {
      window.history.replaceState(window.history.state, '', url.toString());
    } catch {
      /* adresse non modifiable */
    }
  }, [open, data]);

  const show = useCallback(() => setOpen(true), []);

  return (
    <InstallGuideContext.Provider value={{ open: show, installed }}>
      {children}
      {open && <InstallGuide prompt={prompt} installed={installed} onClose={() => setOpen(false)} />}
    </InstallGuideContext.Provider>
  );
}

function InstallGuide({ prompt, installed, onClose }: { prompt: InstallPromptEvent | null; installed: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [{ platform, browser }] = useState(detectDevice);
  const [os, setOs] = useState<Os>(platform === 'android' ? 'android' : 'ios');
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const steps = STEPS[os];
  const step = steps[i];
  const last = i === steps.length - 1;
  const note = i === 0 ? browserNote(os, platform, browser) : null;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Le retour du téléphone ferme la feuille au lieu de quitter la page :
  // une entrée d'historique est ajoutée à l'ouverture (une seule fois, même si React monte deux fois)…
  useEffect(() => {
    if (!window.history.state?.premyoSheet) window.history.pushState({ ...window.history.state, premyoSheet: true }, '');
    const onPop = () => {
      if (window.history.state?.premyoSheet) return;
      ref.current?.close();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // … et retirée quand le joueur ferme la feuille lui-même (croix, voile, « C'est fait »).
  const handleClose = () => {
    if (window.history.state?.premyoSheet) window.history.back();
    onClose();
  };

  const go = (n: number) => setI(Math.max(0, Math.min(steps.length - 1, n)));
  const pickOs = (o: Os) => {
    setOs(o);
    setI(0);
  };
  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      className="ig"
      aria-labelledby="ig-title"
      onClose={handleClose}
      onClick={(e) => {
        // Toucher le voile autour de la feuille la ferme.
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="ig__sheet">
        <span className="ig__grip" aria-hidden="true" />
        <button type="button" className="icon-btn icon-btn--sm ig__close" aria-label="Fermer le tuto" onClick={() => ref.current?.close()}>
          <Icon name="close" size={18} />
        </button>

        <p className="ig__eyebrow">
          <Icon name="bolt" size={14} /> Astuce
        </p>
        <h2 className="ig__title" id="ig-title">
          PREMYO sur ton écran d’accueil
        </h2>
        <p className="ig__lead">
          {installed ? 'C’est déjà fait sur ce téléphone. Voici le rappel, au cas où.' : 'Comme une vraie app : plein écran, et ta séance du jour à une touche.'}
        </p>

        {prompt && !installed && (
          <button type="button" className="btn btn--primary btn--block ig__quick" onClick={install}>
            <Icon name="bolt" size={18} /> Installer en une touche
          </button>
        )}

        <div className="ig__tabs" role="tablist" aria-label="Ton téléphone">
          {(['ios', 'android'] as Os[]).map((o) => (
            <button key={o} type="button" role="tab" aria-selected={os === o} className={os === o ? 'ig__tab ig__tab--on' : 'ig__tab'} onClick={() => pickOs(o)}>
              {o === 'ios' ? 'iPhone' : 'Android'}
            </button>
          ))}
        </div>

        <div
          className="ig__stage"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
          }}
        >
          <PhoneScene key={`${os}-${i}`} os={os} scene={step.scene} />
        </div>

        <div className="ig__copy" aria-live="polite">
          <p className="ig__count">
            Étape {i + 1} sur {steps.length}
          </p>
          <h3 className="ig__steptitle">{step.title}</h3>
          <p className="ig__steptext">{step.text}</p>
          {note && <p className="ig__note">{note}</p>}
        </div>

        <ol className="ig__dots" aria-hidden="true">
          {steps.map((_, n) => (
            <li key={n} className={n === i ? 'ig__dot ig__dot--on' : n < i ? 'ig__dot ig__dot--done' : 'ig__dot'} />
          ))}
        </ol>

        <div className="ig__nav">
          {i > 0 && (
            <button type="button" className="btn btn--ghost" onClick={() => go(i - 1)}>
              Retour
            </button>
          )}
          <button type="button" className="btn btn--primary ig__next" onClick={() => (last ? ref.current?.close() : go(i + 1))}>
            {last ? 'C’est parti !' : 'Suivant'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ---------- Illustrations : un téléphone dessiné, l'élément à toucher entouré en fluo ---------- */

/** Doigt qui tape : cercle plein + onde. */
function Tap({ x, y }: { x: number; y: number }) {
  return (
    <g className="ig-tap" transform={`translate(${x} ${y})`}>
      <circle className="ig-tap__wave" r="14" />
      <circle className="ig-tap__dot" r="7" />
    </g>
  );
}

function Lines({ y = 58 }: { y?: number }) {
  return (
    <g className="ig-lines">
      <rect x="22" y={y} width="96" height="9" rx="4.5" />
      <rect x="22" y={y + 18} width="136" height="6" rx="3" />
      <rect x="22" y={y + 30} width="120" height="6" rx="3" />
      <rect x="22" y={y + 48} width="136" height="54" rx="8" />
      <rect x="22" y={y + 112} width="136" height="6" rx="3" />
      <rect x="22" y={y + 124} width="100" height="6" rx="3" />
    </g>
  );
}

function AppIcon({ x, y, s = 30 }: { x: number; y: number; s?: number }) {
  const k = s / 1254;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect width="1254" height="1254" rx="290" className="ig-premyo" />
      <path d={LOGO_BOWL} className="ig-premyo__p" />
      <path d={LOGO_STEM} className="ig-premyo__p" />
    </g>
  );
}

function ShareGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="ig-glyph">
      <path d="M-5 -1v8h10v-8" />
      <path d="M0 -9v10M-3.5 -5.5L0 -9l3.5 3.5" />
    </g>
  );
}

function PhoneScene({ os, scene }: { os: Os; scene: Scene }) {
  return (
    <svg className="ig-phone" viewBox="0 0 180 300" role="img" aria-label="Illustration de l’étape">
      <rect className="ig-phone__body" x="2" y="2" width="176" height="296" rx="30" />
      <rect className="ig-phone__screen" x="9" y="9" width="162" height="282" rx="24" />
      {os === 'ios' ? <rect className="ig-phone__notch" x="66" y="15" width="48" height="13" rx="6.5" /> : <circle className="ig-phone__notch" cx="90" cy="20" r="4.5" />}
      {scene === 'home' ? <HomeScreen /> : os === 'ios' ? <IosScene scene={scene} /> : <AndroidScene scene={scene} />}
    </svg>
  );
}

function IosScene({ scene }: { scene: Scene }) {
  return (
    <>
      {/* barre d'adresse */}
      <rect className="ig-bar" x="20" y="34" width="140" height="16" rx="8" />
      <text className="ig-url" x="90" y="45" textAnchor="middle">
        premyo.app
      </text>
      <Lines />
      {/* barre d'outils Safari */}
      <rect className="ig-toolbar" x="9" y="252" width="162" height="39" />
      <g className="ig-glyph">
        <path d="M30 266l-5 5 5 5" />
        <path d="M54 266l5 5-5 5" />
        <rect x="116" y="265" width="12" height="12" rx="2" />
        <rect x="140" y="265" width="12" height="12" rx="2.5" />
      </g>
      <ShareGlyph x={90} y={272} />
      {scene === 'share' && (
        <>
          <circle className="ig-hl" cx="90" cy="271" r="13" />
          <Tap x={98} y={279} />
        </>
      )}
      {scene === 'sheet' && (
        <g className="ig-rise">
          <rect className="ig-scrim" x="9" y="9" width="162" height="282" rx="24" />
          <rect className="ig-panel" x="9" y="128" width="162" height="163" rx="18" />
          <rect className="ig-grip" x="78" y="135" width="24" height="4" rx="2" />
          {['Copier', 'Ajouter aux favoris', 'Sur l’écran d’accueil', 'Imprimer'].map((label, n) => (
            <g key={label} transform={`translate(0 ${150 + n * 30})`}>
              <rect className={n === 2 ? 'ig-row ig-row--on' : 'ig-row'} x="18" y="0" width="144" height="24" rx="7" />
              <text className="ig-rowtext" x="28" y="16">
                {label}
              </text>
              {n === 2 ? (
                <g className="ig-glyph" transform="translate(146 12)">
                  <rect x="-6" y="-6" width="12" height="12" rx="3" />
                  <path d="M0 -3v6M-3 0h6" />
                </g>
              ) : (
                <rect className="ig-rowicon" x="140" y="6" width="12" height="12" rx="3" />
              )}
            </g>
          ))}
          <rect className="ig-hl ig-hl--rect" x="16" y="208" width="148" height="28" rx="9" />
          <Tap x={130} y={226} />
        </g>
      )}
      {scene === 'confirm' && (
        <g className="ig-rise">
          <rect className="ig-panel" x="9" y="9" width="162" height="282" rx="24" />
          <text className="ig-rowtext ig-rowtext--muted" x="22" y="48">
            Annuler
          </text>
          <text className="ig-rowtext ig-rowtext--bold" x="158" y="48" textAnchor="end">
            Ajouter
          </text>
          <AppIcon x={22} y={66} s={38} />
          <rect className="ig-row" x="68" y="72" width="90" height="24" rx="6" />
          <text className="ig-rowtext" x="76" y="88">
            PREMYO
          </text>
          <rect className="ig-row" x="18" y="122" width="144" height="26" rx="7" />
          <text className="ig-rowtext" x="28" y="139">
            Ouvrir comme app web
          </text>
          <rect className="ig-switch" x="134" y="128" width="22" height="13" rx="6.5" />
          <circle className="ig-switch__knob" cx="149.5" cy="134.5" r="5" />
          <rect className="ig-hl ig-hl--rect" x="124" y="35" width="42" height="20" rx="7" />
          <Tap x={166} y={58} />
        </g>
      )}
    </>
  );
}

function AndroidScene({ scene }: { scene: Scene }) {
  return (
    <>
      <rect className="ig-bar" x="18" y="32" width="122" height="18" rx="9" />
      <text className="ig-url" x="79" y="44" textAnchor="middle">
        premyo.app
      </text>
      <g className="ig-glyph ig-glyph--fill">
        <circle cx="156" cy="35" r="1.8" />
        <circle cx="156" cy="41" r="1.8" />
        <circle cx="156" cy="47" r="1.8" />
      </g>
      <Lines />
      {scene === 'menu' && (
        <>
          <circle className="ig-hl" cx="156" cy="41" r="11" />
          <Tap x={162} y={49} />
        </>
      )}
      {scene === 'menuList' && (
        <g className="ig-drop">
          <rect className="ig-panel ig-panel--shadow" x="56" y="30" width="110" height="160" rx="10" />
          {['Nouvel onglet', 'Favoris', 'Historique', 'Ajouter à l’écran d’accueil', 'Paramètres'].map((label, n) => (
            <text key={label} className={n === 3 ? 'ig-rowtext ig-rowtext--bold' : 'ig-rowtext'} x="66" y={52 + n * 28 + (n === 4 ? 10 : 0)}>
              {n === 3 ? (
                <>
                  <tspan x="66">Ajouter à l’écran</tspan>
                  <tspan x="66" dy="11">
                    d’accueil
                  </tspan>
                </>
              ) : (
                label
              )}
            </text>
          ))}
          <rect className="ig-hl ig-hl--rect" x="60" y="124" width="102" height="30" rx="7" />
          <Tap x={140} y={142} />
        </g>
      )}
      {scene === 'dialog' && (
        <g className="ig-pop">
          <rect className="ig-scrim" x="9" y="9" width="162" height="282" rx="24" />
          <rect className="ig-panel" x="22" y="96" width="136" height="112" rx="16" />
          <text className="ig-rowtext ig-rowtext--bold" x="36" y="120">
            Installer l’application
          </text>
          <AppIcon x={36} y={132} s={30} />
          <text className="ig-rowtext" x="74" y="152">
            PREMYO
          </text>
          <text className="ig-rowtext ig-rowtext--muted" x="54" y="192">
            Annuler
          </text>
          <text className="ig-rowtext ig-rowtext--bold" x="142" y="192" textAnchor="end">
            Installer
          </text>
          <rect className="ig-hl ig-hl--rect" x="102" y="178" width="48" height="20" rx="7" />
          <Tap x={152} y={202} />
        </g>
      )}
    </>
  );
}

function HomeScreen() {
  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) cells.push({ x: 22 + c * 37, y: 44 + r * 46 });
  const premyo = cells[9];
  return (
    <>
      {cells.map((p, n) => (n === 9 ? null : <rect key={n} className="ig-app" x={p.x} y={p.y} width="28" height="28" rx="7" />))}
      <g className="ig-land">
        <AppIcon x={premyo.x} y={premyo.y} s={28} />
      </g>
      <text className="ig-applabel" x={premyo.x + 14} y={premyo.y + 39} textAnchor="middle">
        PREMYO
      </text>
      <rect className="ig-hl ig-hl--rect ig-hl--late" x={premyo.x - 5} y={premyo.y - 5} width="38" height="50" rx="10" />
      <rect className="ig-dock" x="18" y="246" width="144" height="36" rx="14" />
      {[0, 1, 2, 3].map((n) => (
        <rect key={n} className="ig-app" x={27 + n * 33} y="252" width="24" height="24" rx="6" />
      ))}
      <g className="ig-sparkles">
        <path d="M60 128l3 -7 3 7 -3 7z" />
        <path d="M128 132l2 -5 2 5 -2 5z" />
        <path d="M112 160l2 -5 2 5 -2 5z" />
      </g>
    </>
  );
}
