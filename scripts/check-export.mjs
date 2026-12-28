// Run after `npm run build`. Checks the service worker against the exported site: one precached
// URL or imported script that does not exist would stop it from installing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const BASE_PATH = '/arke-tarot';

const serviceWorker = readFileSync('out/sw.js', 'utf8');
const isExported = (url) => existsSync(`out${decodeURI(url.slice(BASE_PATH.length))}`);

// The script built from worker/index.ts
const workerScript = serviceWorker.match(/importScripts\("([^"]+)"\)/)?.[1];
if (!workerScript || !isExported(workerScript)) {
  console.error('sw.js does not import an exported worker script:', workerScript);
  process.exit(1);
}

const precached = [...serviceWorker.matchAll(/\burl:"([^"]+)"/g)].map((m) => m[1]);
const missingFiles = precached.filter((url) => !isExported(url));

const pages = readdirSync('out', { recursive: true })
  .map((file) => `${BASE_PATH}/${file.replaceAll('\\', '/')}`)
  .filter((url) => url.endsWith('/index.html') && !/\/(404|card\/[^/]+)\/index\.html$/.test(url));
const notPrecached = pages.filter((url) => !precached.includes(url));

if (precached.length === 0 || missingFiles.length || notPrecached.length) {
  console.error('Service worker precache does not match out/.');
  console.error('Precached but not exported:', missingFiles);
  console.error('Exported but not in OFFLINE_PAGES (next.config.ts):', notPrecached);
  process.exit(1);
}
console.log(`Precache OK: ${precached.length} files, ${pages.length} pages.`);
