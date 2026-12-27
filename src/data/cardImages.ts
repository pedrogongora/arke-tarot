/** Path of a card's image in public/. Minor arcana files start with a capital: cups01 → Cups01.jpg. */
export function cardImagePath(cardId: string): string {
  const file = cardId.startsWith('ar') ? cardId : cardId[0].toUpperCase() + cardId.slice(1);
  return `/cards/${file}.jpg`;
}

/** URL of a card's image, with the base path. */
export function cardImageSrc(cardId: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${cardImagePath(cardId)}`;
}
