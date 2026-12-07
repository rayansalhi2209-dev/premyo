import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import './globals.css';
import { PlayerProvider } from '@/components/PlayerProvider';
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
  themeColor: '#080C0A',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}
