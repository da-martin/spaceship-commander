/**
 * Web Push sin dependencias: solo WebCrypto, que el Worker trae de serie.
 *
 * - VAPID (RFC 8292): un JWT ES256 firmado con la clave del servidor dice al
 *   servicio de avisos (Google, Apple, Mozilla) quién envía. Se reutiliza en
 *   memoria por origen mientras le queden más de 10 minutos.
 * - Cifrado (RFC 8291, `aes128gcm` de RFC 8188): el texto viaja cifrado de
 *   extremo a extremo; el servicio de avisos no lo puede leer.
 *
 * Claves (scripts/vapid-keys.mjs las genera):
 *   VAPID_PUBLIC_KEY   la pública sin comprimir (65 bytes) en base64url; var
 *   VAPID_PRIVATE_KEY  la privada (`d`, 32 bytes) en base64url; secret
 *   VAPID_SUBJECT      `mailto:` o URL de contacto que exigen los servicios
 * Es el mismo formato que usan las librerías de web-push.
 */

const enc = new TextEncoder();

export const b64url = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const unb64url = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};

export const vapidReady = (env) => !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);

// Una clave P-256 como JWK a partir de la pública sin comprimir (0x04 || x || y) y, si hay, la privada.
export function p256Jwk(publicRaw, d) {
  const pub = typeof publicRaw === 'string' ? unb64url(publicRaw) : publicRaw;
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('webpush: clave pública P-256 no válida');
  const jwk = { kty: 'EC', crv: 'P-256', x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33)), ext: true };
  if (d) jwk.d = typeof d === 'string' ? d : b64url(d);
  return jwk;
}

/* ---------- VAPID ---------- */

const JWT_TTL = 12 * 3600;              // segundos; los servicios aceptan hasta 24 h
const JWT_MARGIN = 600;
let signer = { raw: null, key: null };
const jwts = new Map();                 // audiencia → { jwt, exp }

async function signingKey(env) {
  const raw = env.VAPID_PUBLIC_KEY + '|' + env.VAPID_PRIVATE_KEY;
  if (signer.raw !== raw) {
    const key = await crypto.subtle.importKey('jwk', p256Jwk(env.VAPID_PUBLIC_KEY, String(env.VAPID_PRIVATE_KEY).trim()), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    signer = { raw, key };
    jwts.clear();
  }
  return signer.key;
}

// `audience`: el origen del endpoint (https://fcm.googleapis.com…).
export async function vapidJwt(env, audience, now = Math.floor(Date.now() / 1000)) {
  const key = await signingKey(env);
  const hit = jwts.get(audience);
  if (hit && hit.exp - JWT_MARGIN > now) return hit.jwt;
  const exp = now + JWT_TTL;
  const part = (o) => b64url(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: audience, exp, sub: env.VAPID_SUBJECT })}`;
  // WebCrypto da la firma ya en r || s (64 bytes), que es lo que pide JWS.
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned)));
  const jwt = `${unsigned}.${b64url(sig)}`;
  jwts.set(audience, { jwt, exp });
  return jwt;
}

/* ---------- cifrado ---------- */

const RS = 4096;

const hkdf = async (salt, ikm, info, bytes) =>
  new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']),
    bytes * 8
  ));

// `sub`: {p256dh, auth} del navegador, en base64url. `fixed` solo para los
// tests (el vector de RFC 8291): la clave efímera y la sal.
export async function encrypt(sub, payload, fixed = {}) {
  const uaPublic = unb64url(sub.p256dh);
  const authSecret = unb64url(sub.auth);
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const as = fixed.keys ?? (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']));
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));

  const ikm = await hkdf(authSecret, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = fixed.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  // Un solo registro: el texto y el delimitador de último registro (0x02), sin relleno.
  const plain = concat(typeof payload === 'string' ? enc.encode(payload) : payload, Uint8Array.of(2));
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));

  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, RS);
  header[20] = asPublic.length;
  return concat(header, asPublic, ct);
}

/* ---------- envío ---------- */

const SEND_TIMEOUT_MS = 8_000;

// 'ok' (aceptado), 'gone' (el navegador ya no existe: borrar) o 'error'.
// `topic`: un aviso sin entregar con el mismo topic se sustituye por el nuevo.
export async function sendPush(env, sub, payload, { topic, ttl = 86400, urgency = 'normal' } = {}) {
  let origin;
  try { origin = new URL(sub.endpoint).origin; } catch { return 'gone'; }
  try {
    const body = await encrypt(sub, typeof payload === 'string' ? payload : JSON.stringify(payload));
    const jwt = await vapidJwt(env, origin);
    const headers = {
      authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      ttl: String(ttl),
      urgency,
    };
    if (topic) headers.topic = topic;
    const r = await fetch(sub.endpoint, { method: 'POST', headers, body, signal: AbortSignal.timeout(SEND_TIMEOUT_MS) });
    r.body?.cancel().catch(() => {});
    if (r.status === 404 || r.status === 410) return 'gone';
    return r.ok ? 'ok' : 'error';
  } catch (err) {
    console.error('push', err?.message);
    return 'error';
  }
}
