import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RootDocument } from '@/components/layout/RootDocument';
import { AppShell } from '@/components/layout/AppShell';
import { routing } from '@/i18n/routing';
import { rootMetadata } from '@/lib/metadata';
import type { SupportedLocale } from '@/types';

export const metadata = rootMetadata;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as SupportedLocale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <RootDocument lang={locale as SupportedLocale}>
      <NextIntlClientProvider messages={messages}>
        <AppShell>{children}</AppShell>
      </NextIntlClientProvider>
    </RootDocument>
  );
}
