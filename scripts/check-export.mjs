// Run after `npm run build`. Checks the offline page list against the exported site:
// one precached URL that does not exist would stop the service worker from installing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const BASE_PATH = '/arke-tarot';

const precached = [...readFileSync('out/sw.js', 'utf8').matchAll(/\burl:"([^"]+)"/g)].map((m) => m[1]);
const missingFiles = precached.filter((url) => !existsSync(`out${decodeURI(url.slice(BASE_PATH.length))}`));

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
