import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import './globals.css';
import { InstallGuideProvider } from '@/components/InstallGuide';
import { PlayerProvider } from '@/components/PlayerProvider';
import { Splash, SPLASH_BOOT_SCRIPT } from '@/components/Splash';
import { THEME_BOOT_SCRIPT } from '@/lib/store';

export const metadata: Metadata = {
  title: { default: 'PREMYO', template: '%s · PREMYO' },
  description: 'PREMYO — prévention, récupération et mobilité pour footballeurs.',
  applicationName: 'PREMYO',
  appleWebApp: { capable: true, title: 'PREMYO', statusBarStyle: 'black-translucent' },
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
