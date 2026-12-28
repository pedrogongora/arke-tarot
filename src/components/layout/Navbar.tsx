'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils/cn';
import { ThemeToggle } from './ThemeToggle';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { ArkeLogo } from './ArkeLogo';

interface NavLink {
  href: string;
  labelKey: 'home' | 'reading' | 'log' | 'settings' | 'help' | 'about';
}

const NAV_LINKS: NavLink[] = [
  { href: '', labelKey: 'home' },
  { href: '/reading', labelKey: 'reading' },
  { href: '/log', labelKey: 'log' },
  { href: '/settings', labelKey: 'settings' },
  { href: '/help', labelKey: 'help' },
  { href: '/about', labelKey: 'about' },
];

export function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname().replace(/\/$/, ''); // usePathname keeps the trailing slash
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePress = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !toggleRef.current?.contains(target)) setMenuOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', handlePress);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePress);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const isActive = (href: string) => {
    const full = `/${locale}${href}`;
    if (href === '') return pathname === `/${locale}`;
    return pathname.startsWith(full);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          {/* Logo */}
          <Link href={`/${locale}`} className="flex items-center">
            <ArkeLogo variant="horizontal" width={160} height={49} />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ href, labelKey }) => (
              <Link
                key={href}
                href={`/${locale}${href}`}
                className={cn(
                  'px-3 py-2 rounded-md text-sm font-medium transition-colors',
                  isActive(href)
                    ? 'text-primary bg-surface'
                    : 'text-muted hover:text-foreground hover:bg-surface'
                )}
              >
                {t(labelKey)}
              </Link>
            ))}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            <LocaleSwitcher className="hidden sm:flex" />
            <ThemeToggle />

            {/* Mobile menu toggle */}
            <button
              ref={toggleRef}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? t('menuClose') : t('menuOpen')}
              className="md:hidden p-2 rounded-lg text-muted hover:text-foreground hover:bg-surface transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu. Outside <header>, whose own backdrop blur would disable the menu's */}
      {menuOpen && (
        <div ref={menuRef} className="glass md:hidden fixed top-[62px] right-2.5 z-50 min-w-[180px] rounded-2xl p-1.5 flex flex-col gap-0.5">
          {NAV_LINKS.map(({ href, labelKey }) => (
            <Link
              key={href}
              href={`/${locale}${href}`}
              onClick={() => setMenuOpen(false)}
              className={cn(
                'px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive(href)
                  ? 'text-primary bg-primary/12'
                  : 'text-muted hover:text-foreground'
              )}
            >
              {t(labelKey)}
            </Link>
          ))}
          <div className="px-2 py-2 border-t border-border/60 mt-1">
            <LocaleSwitcher />
          </div>
        </div>
      )}
    </>
  );
}
