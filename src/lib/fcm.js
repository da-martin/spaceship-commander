/**
 * Firebase Cloud Messaging (API HTTP v1) sin dependencias: solo WebCrypto.
 * Es lo que usa el APK de Android, cuyo WebView no tiene Web Push
 * (docs/plan-notificaciones.md, fase 2).
 *
 * - Token de acceso: un JWT RS256 firmado con la clave de la cuenta de
 *   servicio se cambia en Google por un token OAuth de una hora. Se guarda en
 *   memoria y se pide otro cuando le quedan menos de 5 minutos.
 * - Envío: `POST …/v1/projects/{proyecto}/messages:send` con el token del
 *   dispositivo. El texto no va cifrado de extremo a extremo: Google lo ve.
 *
 * FCM_SERVICE_ACCOUNT (secret): el JSON entero de la clave de la cuenta de
 * servicio que da Firebase (Configuración del proyecto › Cuentas de servicio ›
 * Generar nueva clave privada). Usa `project_id`, `client_email` y `private_key`.
 */
import { b64url } from './webpush.js';

const enc = new TextEncoder();
const TOKEN_URI = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const TOKEN_TTL = 3600;            // segundos; Google no da más de una hora
const TOKEN_MARGIN = 300;
const SEND_TIMEOUT_MS = 8_000;

// El canal de Android de los avisos (lo crea el cliente: public/js/sync/push.js)
// y el icono pequeño, blanco sobre transparente (android/app/src/main/res/drawable).
export const CHANNEL = 'alianza';
const ICON = 'ic_stat_alianza';

let parsed = { raw: null, sa: null };
function account(env) {
  const raw = env.FCM_SERVICE_ACCOUNT;
  if (!raw) return null;
  if (parsed.raw !== raw) {
    let sa = null;
    try {
      const j = JSON.parse(raw);
      if (j.project_id && j.client_email && /BEGIN PRIVATE KEY/.test(j.private_key)) sa = j;
    } catch {}
    if (!sa) console.error('fcm: FCM_SERVICE_ACCOUNT no es la clave JSON de una cuenta de servicio');
    parsed = { raw, sa };
  }
  return parsed.sa;
}

export const fcmReady = (env) => !!account(env);

/* ---------- token de acceso ---------- */

// Un solo token a la vez: si llegan varios envíos juntos, esperan al mismo.
let cache = { raw: null, key: null, token: null, exp: 0, pending: null };

const pemBytes = (pem) => Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s+/g, '')), (c) => c.charCodeAt(0));

async function fetchToken(sa, now) {
  cache.key ??= await crypto.subtle.importKey('pkcs8', pemBytes(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const part = (o) => b64url(enc.encode(JSON.stringify(o)));
  const header = { alg: 'RS256', typ: 'JWT', ...(sa.private_key_id ? { kid: sa.private_key_id } : {}) };
  const unsigned = `${part(header)}.${part({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URI, iat: now, exp: now + TOKEN_TTL })}`;
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cache.key, enc.encode(unsigned)));
  const r = await fetch(TOKEN_URI, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(sig)}` }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`fcm: token ${r.status} ${j.error || ''}`.trim());
  return { token: j.access_token, exp: now + Math.min(Number(j.expires_in) || TOKEN_TTL, TOKEN_TTL) };
}

export async function fcmAccessToken(env, now = Math.floor(Date.now() / 1000)) {
  const sa = account(env);
  if (!sa) throw new Error('fcm: sin cuenta de servicio');
  if (cache.raw !== env.FCM_SERVICE_ACCOUNT) cache = { raw: env.FCM_SERVICE_ACCOUNT, key: null, token: null, exp: 0, pending: null };
  if (cache.token && cache.exp - TOKEN_MARGIN > now) return cache.token;
  const mine = cache;
  mine.pending ??= fetchToken(sa, now).then(
    (t) => { Object.assign(mine, t); mine.pending = null; return t.token; },
    (err) => { mine.pending = null; throw err; }
  );
  return mine.pending;
}

/* ---------- envío ---------- */

// Google responde así cuando el token ya no vale: la app se desinstaló o borró
// sus datos, o el token es de otro proyecto de Firebase.
function goneToken(status, err) {
  if (status === 404) return true;
  const codes = (err?.details || []).map((d) => d?.errorCode);
  if (codes.includes('UNREGISTERED') || codes.includes('SENDER_ID_MISMATCH')) return true;
  return status === 400 && /registration token/i.test(err?.message || '');
}

// 'ok', 'gone' (el dispositivo ya no existe: borrar) o 'error'.
// `payload`: {t, title, body, url}. `tag`: una notificación nueva sustituye a la
// que tenga la misma etiqueta; `collapse`: sin entregar, solo llega la última.
export async function sendFcm(env, token, payload, { tag, collapse, ttl = 86400, urgency = 'normal' } = {}) {
  try {
    const sa = account(env);
    const access = await fcmAccessToken(env);
    const message = {
      token,
      notification: { title: String(payload.title || 'Spaceship Commander'), body: String(payload.body || '') },
      data: { t: String(payload.t || ''), url: String(payload.url || '') },
      android: {
        priority: urgency === 'high' ? 'HIGH' : 'NORMAL',
        ttl: `${ttl}s`,
        ...(collapse ? { collapse_key: collapse } : {}),
        notification: { channel_id: CHANNEL, icon: ICON, ...(tag ? { tag } : {}) },
      },
    };
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`, {
      method: 'POST',
      headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (r.ok) { r.body?.cancel().catch(() => {}); return 'ok'; }
    const err = (await r.json().catch(() => ({})))?.error;
    if (r.status === 401) cache.token = null;   // el token de acceso ya no vale: el próximo envío pide otro
    if (goneToken(r.status, err)) return 'gone';
    console.error('fcm', r.status, err?.status || '', err?.message || '');
    return 'error';
  } catch (err) {
    console.error('fcm', err?.message);
    return 'error';
  }
}
