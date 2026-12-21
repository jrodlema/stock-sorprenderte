// Guarda la app en el teléfono para que abra aunque no haya señal.
// Con señal siempre trae la versión nueva desde GitHub, así que no hay que tocar este archivo al actualizar.
const APP = 'app-v1', FOTOS = 'fotos-v1', FUENTES = 'fuentes-v1';
const BASE = [
  './', './index.html', './app.js', './config.js', './supabase.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => ![APP, FOTOS, FUENTES].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const conPlazo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lento')), ms))]);

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;

  // Archivos de la app: primero la red (máximo 4 s), si no, lo guardado
  if (u.origin === location.origin) {
    e.respondWith(
      conPlazo(fetch(r), 4000)
        .then(res => {
          if (res.ok) { const copia = res.clone(); caches.open(APP).then(c => c.put(r, copia)); }
          return res;
        })
        .catch(() => caches.match(r, { ignoreSearch: true })
          .then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
    );
    return;
  }

  // Fotos de productos: primero lo guardado (cada foto tiene nombre único y no cambia)
  if (u.pathname.includes('/storage/v1/object/public/')) {
    e.respondWith(
      caches.open(FOTOS).then(c => c.match(r).then(m => m || fetch(r).then(res => {
        if (res.ok || res.type === 'opaque') c.put(r, res.clone());
        return res;
      })))
    );
    return;
  }

  // Tipografías de Google: lo guardado y se actualiza por detrás
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FUENTES).then(c => c.match(r).then(m => {
        const red = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m);
        if (m) e.waitUntil(red.catch(() => {}));
        return m || red;
      }))
    );
  }
});
