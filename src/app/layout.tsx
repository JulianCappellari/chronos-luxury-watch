import type { Metadata, Viewport } from 'next';
import { display, sans } from './fonts';
import { ExperienceProvider } from '@/providers/ExperienceProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'CHRONOS ÉON 01 — Time Redefined',
  description: 'A cinematic web experience for CHRONOS ÉON 01, an original fictional mechanical watch. Original CGI; conceptual calibre.',
  icons: { icon: '/assets/chronos/product/chronos-emblem.svg' },
  openGraph: { title: 'CHRONOS ÉON 01 — Time Redefined', description: 'Time, revealed by light.', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#080a0d', colorScheme: 'dark' };

/**
 * Runs before first paint: marks <html> with `js-motion` only when JS runs and motion is allowed, so the dark
 * silhouette overlay never appears without JS or under reduced motion (the lit poster is always the base).
 */
const MOTION_BOOT = `(function(){try{var d=document.documentElement,r=matchMedia('(prefers-reduced-motion: reduce)').matches,p=null;try{p=localStorage.getItem('chronos:motion')}catch(e){}if(!r&&p!=='reduced')d.classList.add('js-motion');d.dataset.motion=(r||p==='reduced')?'reduced':'full'}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      </head>
      <body>
        <ExperienceProvider>{children}</ExperienceProvider>
      </body>
    </html>
  );
}
