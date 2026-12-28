// Added to the generated service worker by next-pwa (see "PWA" in docs/architecture.md).
//
// A new version deletes the CSS and JavaScript of the previous one, which card pages saved for
// offline use still point to. So while it installs, download the opened card pages again.

const CACHE_NAME = 'pages'; // the cache of the last runtimeCaching rule in next.config.ts
const CARD_PAGE = /\/card\/[^/]+\//;
const PARALLEL_DOWNLOADS = 4;
const TIMEOUT_MS = 15_000;

async function refreshSavedCardPages() {
  const cache = await caches.open(CACHE_NAME);

  // One page can be saved under several URLs: /card/ar05/ and /card/ar05/index.txt?_rsc=…
  const savedByFile = new Map<string, Request[]>();
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (CARD_PAGE.test(pathname)) savedByFile.set(pathname, [...(savedByFile.get(pathname) ?? []), request]);
  }

  const queue = [...savedByFile];
  const refreshNext = async (): Promise<void> => {
    const next = queue.pop();
    if (!next) return;
    const [pathname, requests] = next;
    try {
      if (!savedByFile.has(pathname.replace(/index\.txt$/, ''))) {
        // Next.js preloads the data of every card linked from a page. If the card itself was never
        // opened, drop the outdated data instead of downloading it again.
        await Promise.all(requests.map((request) => cache.delete(request)));
      } else {
        const response = await fetch(pathname, {
          cache: 'no-cache',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (response.ok) {
          await Promise.all(requests.map((request) => cache.put(request, response.clone())));
        }
      }
    } catch {
      // Keep the old copy
    }
    return refreshNext();
  };

  await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, refreshNext));
}

self.addEventListener('install', (event) => {
  // Never let a failure here stop the new version from installing
  (event as Event & { waitUntil(promise: Promise<unknown>): void }).waitUntil(
    refreshSavedCardPages().catch(() => {})
  );
});
