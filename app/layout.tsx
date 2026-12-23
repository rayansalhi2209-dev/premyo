import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import './globals.css';
import { InstallGuideProvider } from '@/components/InstallGuide';
import { PlayerProvider } from '@/components/PlayerProvider';
import { Splash, SPLASH_BOOT_SCRIPT } from '@/components/Splash';
import { THEME_BOOT_SCRIPT } from '@/lib/store';

/**
 * Écran de démarrage de l'app ajoutée à l'écran d'accueil sur iPhone : le logo, comme l'animation d'ouverture
 * (fond #080c0a, carré 96 pt, « PREMYO » dessous), une image par taille d'écran (public/splash/).
 * Sur Android, l'écran de démarrage est construit à partir de l'icône et de la couleur de fond du manifeste.
 */
const STARTUP = [["1320x2868","440","956","3"],["1206x2622","402","874","3"],["1290x2796","430","932","3"],["1179x2556","393","852","3"],["1284x2778","428","926","3"],["1170x2532","390","844","3"],["1125x2436","375","812","3"],["1242x2688","414","896","3"],["828x1792","414","896","2"],["1242x2208","414","736","3"],["750x1334","375","667","2"],["640x1136","320","568","2"],["1080x2340","360","780","3"]].map(([px, w, h, k]) => ({
  url: `/splash/iphone-${px}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${k}) and (orientation: portrait)`,
}));

export const metadata: Metadata = {
  title: { default: 'PREMYO', template: '%s · PREMYO' },
  description: 'PREMYO — prévention, récupération et mobilité pour footballeurs.',
  applicationName: 'PREMYO',
  appleWebApp: { capable: true, title: 'PREMYO', statusBarStyle: 'black-translucent', startupImage: STARTUP },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // pas de themeColor ici : Next réécrirait la balise à chaque navigation.
  // La balise est posée dans <head> et suit le thème choisi (THEME_BOOT_SCRIPT puis PlayerProvider).
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#080c0a" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SPLASH_BOOT_SCRIPT }} />
      </head>
      <body>
        <Splash />
        <PlayerProvider>
          <InstallGuideProvider>{children}</InstallGuideProvider>
        </PlayerProvider>
      </body>
    </html>
  );
}
