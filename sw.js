/* Keeps the whole game on the device, so that it opens in airplane mode. A version is always kept complete:
   never half of one and half of another. tools/build.mjs fills in the version and the list. */
const NAME = 'onice-d92891d661',
  HOME = new URL('./', self.location).href,
  FILES = [
    'css/desk_oak.webp',
    'css/keys.webp',
    'css/mug.webp',
    'css/style.css',
    'data/locked.bin',
    'font/barlow-condensed-latin-600-normal.woff2',
    'font/barlow-condensed-latin-700-normal.woff2',
    'font/barlow-condensed-latin-ext-600-normal.woff2',
    'font/barlow-condensed-latin-ext-700-normal.woff2',
    'font/barlow-latin-400-normal.woff2',
    'font/barlow-latin-500-normal.woff2',
    'font/barlow-latin-600-normal.woff2',
    'font/barlow-latin-ext-400-normal.woff2',
    'font/barlow-latin-ext-500-normal.woff2',
    'font/barlow-latin-ext-600-normal.woff2',
    'font/fonts.css',
    'font/permanent-marker-latin-400-normal.woff2',
    'icon-180.png',
    'icon-192.png',
    'icon-512.png',
    'js/app.js',
    'js/board.js',
    'js/career.js',
    'js/crests.js',
    'js/deals.js',
    'js/desk.js',
    'js/front.js',
    'js/home.js',
    'js/league.js',
    'js/match.js',
    'js/office.js',
    'js/pages.js',
    'js/people.js',
    'js/rink.js',
    'js/save.js',
    'js/season.js',
    'manifest.webmanifest'
  ].map(f => HOME + f);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll([HOME, ...FILES].map(f => new Request(f, { cache: 'reload' })))));
  if (!self.registration.active) self.skipWaiting();
});
self.addEventListener('message', e => {
  if (e.data === 'go') self.skipWaiting();
});
/* other pages share this web address, so only ever clear out this game's old copies */
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(l => Promise.all(l.filter(n => n.startsWith('onice-') && n !== NAME).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);
self.addEventListener('fetch', e => {
  const u = e.request.url.split(/[?#]/)[0].replace(/index\.html$/, '');
  if (e.request.method !== 'GET' || (u !== HOME && !FILES.includes(u))) return;
  e.respondWith(
    caches
      .open(NAME)
      .then(c => c.match(u))
      .then(r => r || fetch(e.request))
  );
});
