import { cardImageSrc } from '@/data/cardImages';

const RETRY_AFTER_MS = 5000;

// Shared across canvas instances. `null` marks an image that failed to load.
const images = new Map<string, HTMLImageElement | null>();
const loading = new Map<string, Promise<void>>();

export function loadCardImage(cardId: string): Promise<void> {
  if (images.get(cardId)) return Promise.resolve();
  const pending = loading.get(cardId);
  if (pending) return pending;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    const finish = (result: HTMLImageElement | null) => {
      images.set(cardId, result);
      loading.delete(cardId);
      resolve();
    };
    img.onload = () => finish(img);
    img.onerror = () => {
      finish(null);
      setTimeout(() => {
        if (images.get(cardId) === null) images.delete(cardId);
      }, RETRY_AFTER_MS);
    };
    img.src = cardImageSrc(cardId);
  });
  loading.set(cardId, promise);
  return promise;
}

/** The image if loaded, `null` if it failed, or `undefined` while loading. Starts the load if needed. */
export function getCardImage(cardId: string): HTMLImageElement | null | undefined {
  if (!images.has(cardId)) void loadCardImage(cardId);
  return images.get(cardId);
}
