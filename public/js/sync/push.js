/* Notificaciones push de la alianza en este dispositivo (docs/plan-notificaciones.md).
 * No van en la partida: son del dispositivo, no del jugador. Cada suscripción
 * queda ligada en el servidor a la sesión con la que se envió.
 *
 * En el navegador, Web Push con el service worker (public/sw.js). En el APK de
 * Android (Capacitor), cuyo WebView no tiene Web Push, Firebase Cloud Messaging
 * con el plugin @capacitor/push-notifications: el APK carga esta misma web, así
 * que el mismo código sirve en los dos sitios. */
import { api, cloud } from './cloud.js';

// `status`:
//   'unknown'     sin sesión o sin mirar todavía
//   'unsupported' el navegador no tiene Web Push
//   'apk'         un APK de Android sin el plugin de avisos (anterior a la fase 2)
//   'ios-install' iPhone/iPad sin añadir a la pantalla de inicio
//   'not_ready'   el servidor no tiene las claves VAPID o falta la migración
//   'denied'      el permiso está bloqueado en el navegador
//   'off' | 'on'
// `for`: la cuenta con la que se miró (al cambiar de cuenta se vuelve a mirar).
export const push = { status: 'unknown', key: null, for: null };
const listeners = [];
export const onPush = (f) => listeners.push(f);
const set = (s) => { if (push.status !== s) { push.status = s; listeners.forEach((f) => f()); } return s; };

// Las etiquetas del service worker: los mensajes se agrupan en una; las votaciones, aparte.
const TAGS = ['alianza', 'alianza-voto'];
const ASKKEY = 'spaceship-commander:push-ask';

const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const native = () => !!window.Capacitor?.isNativePlatform?.();
const plugin = () => window.Capacitor?.Plugins?.PushNotifications || null;
// ¿Avisos por FCM? Solo en un APK generado con el plugin.
export const nativePush = () => native() && !!plugin();
const capable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function baseStatus(){
  if(native()) return plugin() ? null : 'apk';
  if(!capable()) return ios()&&!standalone()?'ios-install':'unsupported';
  return null;
}

// El service worker se registra al cargar la página: se espera, pero no para siempre.
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 10000))]);
const keyBytes = (k) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
function sameKey(sub, k){
  const a = sub.options?.applicationServerKey; if(!a) return true;
  const x = new Uint8Array(a), y = keyBytes(k);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}
const postJson = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function send(sub){
  const r = await postJson('/api/push/subscribe', sub.toJSON());
  if(!r.ok) throw new Error('subscribe ' + r.status);
}
const subscribe = (g) => g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(push.key) });

// Al arrancar, al entrar y al cambiar de cuenta: mira el estado y, si hay
// suscripción, la vuelve a enviar con la sesión actual. Con la misma cuenta
// ya mirada no hace nada (se llama a menudo, con cada foto de la alianza).
export async function refreshPush(){
  const b = baseStatus(); if(b) return set(b);
  const who = cloud.user?.id || null;
  if(!who){ push.key = null; push.for = null; return set('unknown'); }
  if(push.for === who && push.status !== 'unknown') return push.status;
  push.for = who;
  if(native()) return refreshNative();
  try{
    const r = await api('/api/push/key');
    if(!r.ok){ push.for = null; return set(r.status === 503 ? 'not_ready' : 'unknown'); }
    push.key = (await r.json()).key;
  }catch{ push.for = null; return push.status; }   // sin conexión: se vuelve a mirar en la próxima
  if(Notification.permission === 'denied') return set('denied');
  try{
    const g = await reg();
    let sub = await g.pushManager.getSubscription();
    // Las claves del servidor cambiaron: la suscripción vieja ya no vale.
    if(sub && !sameKey(sub, push.key)){ await sub.unsubscribe(); sub = Notification.permission === 'granted' ? await subscribe(g) : null; }
    if(!sub) return set('off');
    set('on');
    await send(sub).catch(() => {});   // si falla, se reenvía al volver a abrir la app
  }catch{ set('off'); }
  return push.status;
}

// El aviso tras intentar activarlos, según cómo haya ido enablePush().
export const PUSH_RESULT = {
  on: 'Avisos activados en este dispositivo ✓',
  get denied(){ return native() ? `Android tiene bloqueados los avisos de Commander: permítelos en ${ANDROID_SETTINGS}.` : 'El navegador tiene bloqueados los avisos de Commander: permítelos en los ajustes del sitio.'; },
  off: 'No se han activado los avisos.',
  error: 'No se pudieron activar los avisos. Inténtalo de nuevo.',
};

// Tras un toque: pide permiso y se suscribe. Devuelve el estado final, o 'error'.
export async function enablePush(){
  const b = baseStatus(); if(b) return set(b);
  if(native()) return enableNative();
  if(!push.key) await refreshPush();
  if(!push.key) return push.status;
  // El permiso, lo primero: Safari solo lo pide dentro del toque.
  let perm = Notification.permission;
  if(perm === 'default') perm = await Notification.requestPermission();
  if(perm !== 'granted') return set(perm === 'denied' ? 'denied' : 'off');
  try{
    const g = await reg();
    const sub = (await g.pushManager.getSubscription()) || (await subscribe(g));
    await send(sub);
    return set('on');
  }catch{ set('off'); return 'error'; }
}

// Apagar (o cerrar sesión): se borra en el navegador y en el servidor.
export async function disablePush(){
  if(nativePush()) return disableNative();
  if(!capable() || native()) return;
  try{
    const g = await navigator.serviceWorker.getRegistration();
    const sub = g && (await g.pushManager.getSubscription());
    if(sub){
      const { endpoint } = sub;
      await sub.unsubscribe();
      await postJson('/api/push/unsubscribe', { endpoint }).catch(() => {});
    }
  }catch{}
  if(push.status === 'on') set('off');
}

// Lo que ya estás viendo en la app no tiene por qué seguir en la bandeja.
let cleared = 0;
export function clearPushNotes(){
  if(Date.now() - cleared < 3000) return;
  if(nativePush()){ cleared = Date.now(); plugin().removeAllDeliveredNotifications().catch(() => {}); return; }
  if(!('serviceWorker' in navigator)) return;
  cleared = Date.now();
  navigator.serviceWorker.getRegistration()
    .then((g) => g && Promise.all(TAGS.map((tag) => g.getNotifications({ tag }).then((ns) => ns.forEach((n) => n.close())))))
    .catch(() => {});
}

// La tarjeta de la alianza que ofrece activarlos: una vez por dispositivo.
export function askPush(){
  if(push.status !== 'off' && push.status !== 'ios-install') return false;
  try{ return !localStorage.getItem(ASKKEY); }catch{ return false; }
}
export function dismissPushAsk(){ try{ localStorage.setItem(ASKKEY, '1'); }catch{} }

/* ---------- APK de Android: Firebase Cloud Messaging ---------- */

// El token que se mandó al servidor al activarlos. Que esté guardado es lo que
// dice que están activados (FCM no tiene un getSubscription()).
const FCMKEY = 'spaceship-commander:push-fcm';
const ANDROID_SETTINGS = 'Ajustes de Android › Aplicaciones › Spaceship Commander › Notificaciones';
const saved = () => { try{ return localStorage.getItem(FCMKEY); }catch{ return null; } };
const keep = (t) => { try{ t ? localStorage.setItem(FCMKEY, t) : localStorage.removeItem(FCMKEY); }catch{} };
const sendToken = async (token) => {
  const r = await postJson('/api/push/subscribe', { kind: 'fcm', token });
  if(!r.ok) throw new Error('subscribe ' + r.status);
};

// El token llega por el evento `registration` tras register(); también cuando
// Firebase lo renueva por su cuenta.
let waiting = [];
function fcmToken(){
  const got = new Promise((ok, no) => {
    waiting.push({ ok, no });
    setTimeout(() => no(new Error('fcm token')), 15000);
  });
  plugin().register().catch((err) => waiting.splice(0).forEach((w) => w.no(err)));
  return got;
}
async function onToken(token){
  waiting.splice(0).forEach((w) => w.ok(token));
  const old = saved();
  if(!old || old === token || !cloud.user) return;
  // Firebase cambió el token: el nuevo, al servidor; el viejo, fuera.
  try{ await sendToken(token); keep(token); await postJson('/api/push/unsubscribe', { endpoint: old }); }catch{}
}

// El canal de Android de los avisos (el servidor lo nombra en cada uno: src/lib/fcm.js).
// Importancia alta: aparecen arriba, como los de una app de mensajes.
const channel = () => plugin().createChannel({ id: 'alianza', name: 'Alianza', description: 'Chat, votaciones y reparaciones de tu alianza', importance: 4, visibility: 0 }).catch(() => {});

async function refreshNative(){
  try{
    const r = await api('/api/push/fcm');
    if(!r.ok){ push.for = null; return set(r.status === 503 ? 'not_ready' : 'unknown'); }
  }catch{ push.for = null; return push.status; }
  const perm = (await plugin().checkPermissions().catch(() => ({})))?.receive;
  if(perm === 'denied') return set('denied');
  if(!saved() || perm !== 'granted') return set('off');
  set('on');
  // Se vuelve a mandar con la sesión actual (y por si Firebase lo cambió con la app cerrada).
  try{ const t = await fcmToken(); await sendToken(t); keep(t); }catch{}
  return push.status;
}

async function enableNative(){
  if(push.status !== 'off' && push.status !== 'on') await refreshPush();
  if(push.status !== 'off' && push.status !== 'on') return push.status;
  // Android 13 o posterior pregunta; antes, ya están concedidos.
  const perm = (await plugin().requestPermissions().catch(() => ({})))?.receive;
  if(perm !== 'granted') return set(perm === 'denied' ? 'denied' : 'off');
  try{
    await channel();
    const t = await fcmToken();
    await sendToken(t);
    keep(t);
    return set('on');
  }catch{ set('off'); return 'error'; }
}

async function disableNative(){
  const t = saved();
  keep(null);
  if(t) await postJson('/api/push/unsubscribe', { endpoint: t }).catch(() => {});
  await plugin().unregister().catch(() => {});   // borra el token: al volver a activarlos habrá otro
  if(push.status === 'on') set('off');
}

// Al arrancar el APK: escucha el token, los avisos que llegan con la app abierta
// (Android no los enseña: `onNote`) y el toque en uno (`onOpen`). Los eventos
// esperan a que haya quien escuche, así que el toque que abrió la app también llega.
export function initPush({ onOpen, onNote } = {}){
  if(!nativePush()) return;
  const P = plugin();
  P.addListener('registration', (t) => onToken(t?.value));
  P.addListener('registrationError', (e) => waiting.splice(0).forEach((w) => w.no(new Error(e?.error || 'fcm'))));
  P.addListener('pushNotificationActionPerformed', (a) => onOpen?.(a?.notification?.data || {}));
  P.addListener('pushNotificationReceived', (n) => onNote?.({ title: n?.title, body: n?.body, ...(n?.data || {}) }));
}
