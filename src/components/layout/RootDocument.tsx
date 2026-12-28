import { Cinzel, Cinzel_Decorative } from 'next/font/google';
import type { SupportedLocale } from '@/types';
import { themeInitScript } from '@/lib/theme';
import { cn } from '@/lib/utils/cn';
import '@/app/globals.css';

// Downloaded at build time and served from this site, so visitors never contact Google
const cinzel = Cinzel({ weight: '400', subsets: ['latin'], variable: '--font-cinzel' });
const cinzelDecorative = Cinzel_Decorative({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-cinzel-decorative',
});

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
      {/* App Router root layout shell: next/head does not apply here */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta name="theme-color" content="#0d0b1a" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body>{children}</body>
    </html>
  );
}
