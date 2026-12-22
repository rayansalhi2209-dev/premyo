/**
 * Animation d'ouverture : rendue côté serveur pour être visible dès la première image,
 * entièrement en CSS (fluide même pendant le chargement), une seule fois par lancement
 * (SPLASH_BOOT_SCRIPT ajoute .splash-seen à <html> pour les navigations suivantes).
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="splash__inner">
        <svg className="splash__mark" width="96" height="96" viewBox="0 0 64 64">
          <defs>
            <linearGradient id="splash-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e6ff8a" />
              <stop offset="1" stopColor="#c2ef2a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#splash-g)" />
          <path
            className="splash__p"
            d="M22 48V16h12a10 10 0 0 1 0 20h-8"
            pathLength={1}
            fill="none"
            stroke="#0a0f0c"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle className="splash__dot" cx="44" cy="45" r="4.5" fill="#0a0f0c" />
        </svg>
        <span className="splash__word">PREMYO</span>
      </div>
    </div>
  );
}

/** Une seule animation par lancement : les rechargements de la même session la sautent. */
export const SPLASH_BOOT_SCRIPT = `(function(){try{var k='premyo:splash';if(sessionStorage.getItem(k))document.documentElement.classList.add('splash-seen');else sessionStorage.setItem(k,'1');}catch(e){}})();`;
