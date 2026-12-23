import { LOGO_BOWL, LOGO_INK, LOGO_STEM } from '@/lib/logo';

/**
 * Animation d'ouverture : rendue côté serveur pour être visible dès la première image,
 * entièrement en CSS (fluide même pendant le chargement), une seule fois par lancement
 * (SPLASH_BOOT_SCRIPT ajoute .splash-seen à <html> pour les navigations suivantes).
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="splash__inner">
        <svg className="splash__mark" width="96" height="96" viewBox="0 0 1254 1254">
          <rect width="1254" height="1254" rx="280" fill="#000" />
          <rect x="6" y="6" width="1242" height="1242" rx="274" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="12" />
          <path className="splash__bowl" d={LOGO_BOWL} fill={LOGO_INK} />
          <path className="splash__stem" d={LOGO_STEM} fill={LOGO_INK} />
        </svg>
        <span className="splash__word">PREMYO</span>
      </div>
    </div>
  );
}

/** Une seule animation par lancement : les rechargements de la même session la sautent. */
export const SPLASH_BOOT_SCRIPT = `(function(){try{var k='premyo:splash';if(sessionStorage.getItem(k))document.documentElement.classList.add('splash-seen');else sessionStorage.setItem(k,'1');}catch(e){}})();`;
