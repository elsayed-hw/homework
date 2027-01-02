const CACHE = 'ehw-v4';
const SHELL = [
  './',
  './index.html',
  './exam.html',
  './exam2.html',
  './paper40.html',
  './teacher.html',
  './exams.html',
  './series.html',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './manifest.webmanifest'
];
const OFFLINE = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><title>مشكلة في الاتصال</title>' +
  '<style>body{margin:0;font-family:system-ui,Tahoma,Arial;background:#F7F3FC;color:#22102F;' +
  'display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px}' +
  '.b{background:#fff;border:1px solid #E4D9F0;border-radius:16px;padding:22px;max-width:420px}' +
  'h1{font-size:19px;color:#3D105E;margin:0 0 10px}p{font-size:15px;line-height:1.7;margin:0 0 14px}' +
  'button{background:#3D105E;color:#fff;border:0;border-radius:12px;padding:12px 18px;font-size:16px;font-weight:800}</style>' +
  '</head><body><div class="b"><h1>الصفحة مش فتحت</h1>' +
  '<p>النت فصل أو الشبكة بطيئة. جرّب تاني بعد لحظة.</p>' +
  '<button onclick="location.reload()">جرّب تاني</button></div></body></html>';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function timedFetch(req, ms) {
  return new Promise(resolve => {
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; resolve(null); } }, ms);
    fetch(req, { cache: 'reload' }).then(r => { if (!done) { done = true; clearTimeout(t); resolve(r); } })
              .catch(() => { if (!done) { done = true; clearTimeout(t); resolve(null); } });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // pages: try the network for a few seconds, then that exact page from cache,
  // then an offline card. Never answer one page with a different page.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith((async () => {
      const fresh = await timedFetch(req, 6000);
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return fresh;
      }
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) return cached;
      return new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    })());
    return;
  }

  e.respondWith(
    fetch(req).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(req).then(m => m || Response.error()))
  );
});
