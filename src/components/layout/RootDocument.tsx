import { Cinzel, Cinzel_Decorative } from 'next/font/google';
import type { SupportedLocale } from '@/types';
import { cn } from '@/lib/utils/cn';
import '@/app/globals.css';

// Downloaded at build time and served from this site, so visitors never contact Google
const cinzel = Cinzel({ weight: '400', subsets: ['latin'], variable: '--font-cinzel' });
const cinzelDecorative = Cinzel_Decorative({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-cinzel-decorative',
});

// Inline script runs before React hydration to prevent theme flash.
const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('tarot-settings');
    if (stored) {
      var parsed = JSON.parse(stored);
      var settings = (parsed.state && parsed.state.settings) ? parsed.state.settings : {};
      var mode = settings.themeMode || 'dark';
      var palette = settings.colorPalette || 'midnight';
      if (mode === 'system') {
        mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-theme', mode);
      document.documentElement.setAttribute('data-palette', palette);
      if (palette === 'custom' && settings.customPaletteHex) {
        var c = settings.customPaletteHex;
        if (c.primary) document.documentElement.style.setProperty('--primary', c.primary);
        if (c.surface) document.documentElement.style.setProperty('--surface', c.surface);
        if (c.accent) document.documentElement.style.setProperty('--accent', c.accent);
      }
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.setAttribute('data-palette', 'midnight');
    }
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-palette', 'midnight');
  }
})();
`;

interface RootDocumentProps {
  lang: SupportedLocale;
  children: React.ReactNode;
}

/** The <html> shell. Each root layout renders it, so every page declares its own language. */
export function RootDocument({ lang, children }: RootDocumentProps) {
  return (
    <html
      lang={lang}
      data-theme="dark"
      data-palette="midnight"
      className={cn(cinzel.variable, cinzelDecorative.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta name="theme-color" content="#0d0b1a" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body>{children}</body>
    </html>
  );
}
