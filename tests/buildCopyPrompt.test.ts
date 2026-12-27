import { describe, expect, it } from 'vitest';
import { buildCopyPrompt } from '@/lib/ai/buildCopyPrompt';

const base = {
  resolvedSpreadName: 'One Card',
  resolvedCards: [
    {
      positionLabel: 'Card',
      positionDesc: 'The heart of it',
      cardName: 'The Fool',
      orientation: 'reversed' as const,
      meaning: 'Recklessness',
    },
  ],
  notes: '',
  locale: 'en' as const,
};

describe('buildCopyPrompt', () => {
  it('includes the spread, card, orientation and meaning', () => {
    const prompt = buildCopyPrompt(base);
    expect(prompt).toContain('SPREAD: One Card');
    expect(prompt).toContain('The Fool (reversed)');
    expect(prompt).toContain('Meaning: Recklessness');
  });

  it('includes notes only when there are some', () => {
    expect(buildCopyPrompt({ ...base, notes: '  ' })).not.toContain('REFLECTIONS');
    expect(buildCopyPrompt({ ...base, notes: 'My question' })).toContain('My question');
  });

  it('writes Spanish prompts in Spanish', () => {
    const prompt = buildCopyPrompt({ ...base, locale: 'es' });
    expect(prompt).toContain('TIRADA: One Card');
    expect(prompt).toContain('(invertida)');
    expect(prompt).not.toContain('INTERPRETATION GUIDELINES');
  });
});
