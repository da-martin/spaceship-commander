/* Notificaciones push de la alianza en este dispositivo (docs/plan-notificaciones.md).
 * No van en la partida: son del dispositivo, no del jugador. Cada suscripción
 * queda ligada en el servidor a la sesión con la que se envió. */
import { api, cloud } from './cloud.js';

// `status`:
//   'unknown'     sin sesión o sin mirar todavía
//   'unsupported' el navegador no tiene Web Push
//   'apk'         la app de Android (Capacitor): su WebView no tiene Web Push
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
const capable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function baseStatus(){
  if(native()) return 'apk';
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
  denied: 'El navegador tiene bloqueados los avisos de Commander: permítelos en los ajustes del sitio.',
  off: 'No se han activado los avisos.',
  error: 'No se pudieron activar los avisos. Inténtalo de nuevo.',
};

// Tras un toque: pide permiso y se suscribe. Devuelve el estado final, o 'error'.
export async function enablePush(){
  const b = baseStatus(); if(b) return set(b);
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
  if(!('serviceWorker' in navigator) || Date.now() - cleared < 3000) return;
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
