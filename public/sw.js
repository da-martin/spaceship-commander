/* Service worker de Spaceship Commander.
 * - /api/*: nunca se toca (siempre red; la app ya tiene su propia lógica offline con localStorage).
 * - Navegación, módulos de /js/ y /tailwind.css: red primero, con la copia en caché como respaldo sin conexión.
 *   Van juntos: si unos salieran de la caché y otros de la red, se mezclarían versiones (p. ej.
 *   un módulo nuevo con clases de Tailwind que el CSS viejo de la caché aún no tiene).
 * - Resto (iconos, fuentes de Google): stale-while-revalidate.
 * Los módulos no van en PRECACHE: la página manda la lista de los que ha cargado (ver index.html).
 * Sube CACHE si cambias la lista de PRECACHE.
 *
 * También muestra las notificaciones push de la alianza (docs/plan-notificaciones.md). */
const CACHE = 'commander-v6';
const PRECACHE = ['/', '/tailwind.css', '/js/main.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

const ownModule = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.pathname.startsWith('/js/'); } catch { return false; } };
const ownCss = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.pathname === '/tailwind.css'; } catch { return false; } };

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La primera visita carga los módulos antes de que este service worker controle la
// página, así que no pasan por aquí: la página manda sus URL y se guardan las que falten.
self.addEventListener('message', e => {
  const urls = (Array.isArray(e.data?.cache) ? e.data.cache : []).filter(ownModule);
  if (!urls.length) return;
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(urls.map(u => c.match(u).then(hit => hit || c.add(u))))).catch(() => {}));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

  if (ownModule(req.url) || ownCss(req.url)) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); }
        return res;
      }).catch(() => caches.match('/'))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async c => {
      const cached = await c.match(req);
      const net = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});

/* ---------- notificaciones push de la alianza ---------- */

// El servidor manda {t: 'chat' | 'vote' | 'repair', title, body, url}. Los mensajes
// se juntan en una sola notificación con la etiqueta 'alianza' («… · y 2 mensajes
// más»); las votaciones y las reparaciones de tu nave van con la suya, para que un
// mensaje no las tape.
// Siempre se enseña algo: Safari y Chrome lo exigen (userVisibleOnly).
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  const vote = d.t === 'vote', own = vote || d.t === 'repair', tag = vote ? 'alianza-voto' : d.t === 'repair' ? 'alianza-reparacion' : 'alianza';
  e.waitUntil((async () => {
    let n = 1, body = d.body || 'Novedades en tu alianza';
    if (!own) {
      const [prev] = await self.registration.getNotifications({ tag }).catch(() => []);
      if (prev) n = (prev.data?.n || 1) + 1;
      if (n > 1) body += ` · y ${n - 1} ${n === 2 ? 'mensaje' : 'mensajes'} más`;
    }
    await self.registration.showNotification(d.title || 'Spaceship Commander', {
      body, tag, renotify: true, lang: 'es',
      icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
      data: { n, url: d.url || '/?vista=alianza' },
    });
  })());
});

// Tocarla abre la vista de alianza: en la ventana de la app si hay una, y si no, una nueva.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/?vista=alianza', location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(c => new URL(c.url).origin === location.origin);
    if (w) { await w.focus().catch(() => {}); w.postMessage({ open: 'alliance' }); return; }
    await self.clients.openWindow(url);
  })());
});

// El navegador renovó la suscripción por su cuenta: se manda la nueva al servidor
// (la cookie de sesión va en la petición porque es del mismo origen).
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    let sub = e.newSubscription;
    if (!sub) {
      let key = e.oldSubscription?.options?.applicationServerKey;
      if (!key) {
        const r = await fetch('/api/push/key', { credentials: 'same-origin' });
        if (!r.ok) return;
        const k = (await r.json()).key;
        key = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      }
      sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    await fetch('/api/push/subscribe', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub.toJSON()),
    });
  })().catch(() => {}));
});
