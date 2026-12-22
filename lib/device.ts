/** Détection du téléphone et du navigateur, pour le tuto « Mettre PREMYO sur l'écran d'accueil ». */

export type Platform = 'ios' | 'android' | 'desktop';
export type Browser = 'safari' | 'chrome' | 'samsung' | 'firefox' | 'edge' | 'other';

export function detectDevice(): { platform: Platform; browser: Browser } {
  if (typeof navigator === 'undefined') return { platform: 'desktop', browser: 'other' };
  const ua = navigator.userAgent;
  // iPadOS se présente comme un Mac : on le reconnaît à l'écran tactile.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) {
    const browser: Browser = /CriOS/.test(ua) ? 'chrome' : /FxiOS/.test(ua) ? 'firefox' : /EdgiOS/.test(ua) ? 'edge' : 'safari';
    return { platform: 'ios', browser };
  }
  if (/Android/.test(ua)) {
    const browser: Browser = /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : /EdgA/.test(ua) ? 'edge' : 'chrome';
    return { platform: 'android', browser };
  }
  return { platform: 'desktop', browser: /Edg\//.test(ua) ? 'edge' : /Chrome/.test(ua) ? 'chrome' : /Firefox/.test(ua) ? 'firefox' : 'other' };
}

/** L'app tourne déjà depuis l'écran d'accueil (plein écran, sans barre du navigateur). */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
