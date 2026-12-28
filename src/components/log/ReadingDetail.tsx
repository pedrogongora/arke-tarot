'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import type { Reading, SupportedLocale } from '@/types';
import { CopyPromptModal } from '@/components/reading/CopyPromptModal';
import { ReadingPanel } from '@/components/reading/ReadingPanel';
import { SpreadStage } from '@/components/spread/SpreadStage';
import { Button } from '@/components/ui/Button';
import { ChevronIcon } from '@/components/ui/ChevronIcon';
import { getSpread } from '@/data/spreads';

interface ReadingDetailProps {
  reading: Reading;
  footer?: React.ReactNode;
}

function TextSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="px-4 py-3">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">{title}</h2>
      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words bg-surface/70 px-3 py-2.5 rounded-xl border border-border">
        {children}
      </p>
    </section>
  );
}

export function ReadingDetail({ reading, footer }: ReadingDetailProps) {
  const t = useTranslations();
  const locale = useLocale();

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showCopyPrompt, setShowCopyPrompt] = useState(false);

  const date = new Date(reading.createdAt).toLocaleDateString(locale, {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const spread = getSpread(reading.spreadId);

  return (
    <>
      <SpreadStage
        spread={spread}
        drawnCards={reading.drawnCards}
        selectedCardId={selectedCardId}
        onCardSelect={setSelectedCardId}
        title={t(reading.spreadNameKey as Parameters<typeof t>[0])}
        beforeTitle={
          <Link
            href={`/${locale}/log`}
            title={t('common.back')}
            aria-label={t('common.back')}
            className="flex-none w-7 h-7 -ml-1 flex items-center justify-center rounded-lg text-muted hover:text-foreground hover:bg-primary/15 transition-colors"
          >
            <ChevronIcon direction="left" />
          </Link>
        }
        header={
          <>
            <p className="text-xs text-muted mt-0.5">{date}</p>
            {spread && (
              <p className="text-xs text-muted italic mt-1 leading-relaxed">
                {t(spread.descriptionKey as Parameters<typeof t>[0])}
              </p>
            )}
            <Button variant="secondary" size="sm" onClick={() => setShowCopyPrompt(true)} className="mt-2">
              {t('reading.actions.copyPrompt')}
            </Button>
          </>
        }
        headerCollapsedOnMobile
        panelTitle={t('spreadView.savedReading')}
        footer={footer}
      >
        <ReadingPanel
          drawnCards={reading.drawnCards}
          selectedCardId={selectedCardId}
          onCardSelect={setSelectedCardId}
          className="border-b border-border/60"
        />
        {reading.notes && <TextSection title={t('reading.notes.label')}>{reading.notes}</TextSection>}
        {reading.aiInterpretation && (
          <TextSection title={t('log.aiInterpretation')}>{reading.aiInterpretation.text}</TextSection>
        )}
      </SpreadStage>

      {showCopyPrompt && (
        <CopyPromptModal
          spread={spread}
          drawnCards={reading.drawnCards}
          notes={reading.notes}
          locale={locale as SupportedLocale}
          onClose={() => setShowCopyPrompt(false)}
        />
      )}
    </>
  );
}
