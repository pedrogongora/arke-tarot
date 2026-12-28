'use client';

import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/** Zero in the exported HTML, until React loads. */
export function useWindowHeight(): number {
  return useSyncExternalStore(subscribe, () => window.innerHeight, () => 0);
}
