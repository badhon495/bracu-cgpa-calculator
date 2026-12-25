// Other projects on badhon495.github.io share this cache storage, so only touch names with this prefix.
const PREFIX = 'bracu-cgpa-';
const CACHE = PREFIX + 'v2';
const ASSETS = ['./', 'style.css', 'script.js', 'manifest.json', 'favicon.svg', 'fonts/anek-latin.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network first, so a deploy reaches returning visitors. The cache is for when the network or the server fails.
// no-cache makes the browser revalidate each file, so a new page never runs with an old script.
// A page that does not answer in time is opened from the cache, and then so are its files, to keep them the same version.
const PAGE_TIMEOUT = 4000;
let pageFromCache = false;

const cached = async (request) => (await caches.match(request, { ignoreSearch: true }))
  || (request.mode === 'navigate' && await caches.match('./'));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const isPage = e.request.mode === 'navigate';
  if (isPage) pageFromCache = false;
  const abort = new AbortController();
  const timer = isPage && setTimeout(() => abort.abort(), PAGE_TIMEOUT);
  const fromNetwork = () =>
    fetch(e.request, { cache: 'no-cache', signal: abort.signal })
      .then((response) => {
        clearTimeout(timer);
        // The server is down, so the saved copy is more use than its error page.
        if (response.status >= 500) throw new Error(response.status);
        if (response.ok) {
          const copy = response.clone();
          // Without the query, or every ?fbclid= link would store another copy of the page.
          const key = e.request.url.split('?')[0];
          e.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
        }
        return response;
      })
      .catch(async () => {
        if (isPage) pageFromCache = true;
        return (await cached(e.request)) || Response.error();
      });
  e.respondWith(pageFromCache ? cached(e.request).then((hit) => hit || fromNetwork()) : fromNetwork());
});
