import Link from 'next/link';
import en from '../../messages/en.json';
import es from '../../messages/es.json';
import { RootDocument } from '@/components/layout/RootDocument';
import { rootMetadata } from '@/lib/metadata';

export const metadata = rootMetadata;

const LOCALES = [
  { locale: 'en', text: en.notFound },
  { locale: 'es', text: es.notFound },
];

/** Exported as 404.html. The locale is unknown here, so it shows both languages. */
export default function GlobalNotFound() {
  return (
    <RootDocument lang="en">
      <main className="min-h-screen flex flex-col items-center justify-center gap-10 px-4 text-center bg-background text-foreground">
        <div className="text-5xl text-accent select-none" aria-hidden="true">✦</div>
        {LOCALES.map(({ locale, text }) => (
          <section key={locale} lang={locale} className="flex flex-col items-center gap-3">
            <h1 className="text-xl font-bold">{text.title}</h1>
            <p className="text-sm text-muted">{text.text}</p>
            <Link
              href={`/${locale}`}
              className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:border-primary hover:text-primary transition-colors"
            >
              {text.home}
            </Link>
          </section>
        ))}
      </main>
    </RootDocument>
  );
}
