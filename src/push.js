/**
 * Notificaciones push de la alianza (docs/plan-notificaciones.md).
 *
 * Avisan de los mensajes escritos en el chat, de las votaciones que piden tu
 * voto (un viaje o un capítulo de la historia en grupo) y de que un aliado ha
 * reparado tu nave. Nunca a quien lo
 * provoca ni a quien está mirando el chat (`chat_seen_at` de hace menos de
 * SEEN_MS). Cada suscripción va ligada a la sesión con la que se creó: al
 * cerrarla o caducar, ese dispositivo deja de recibir avisos.
 *
 * Sin las claves VAPID (src/lib/webpush.js) o sin la migración 0012, las rutas
 * responden 503 y el chat funciona igual, sin avisos.
 *
 * El APK de Android no tiene Web Push: se suscribe con su token de Firebase
 * Cloud Messaging (`kind: 'fcm'`, src/lib/fcm.js). Necesita además el secret
 * FCM_SERVICE_ACCOUNT y la migración 0017; sin ellos, solo eso responde 503.
 */
import { CHANNEL, fcmReady, sendFcm } from './lib/fcm.js';
import { json, readBody, str } from './lib/http.js';
import { sendPush, unb64url, vapidReady } from './lib/webpush.js';

export const SEEN_MS = 20_000;
const SEEN_EVERY_MS = 8_000;         // cada cuánto se apunta que alguien mira el chat (consulta cada 4 s)
const ENDPOINT_MAX = 1000;
const SUBS_MAX = 10;                 // dispositivos por cuenta: el más viejo sale
const BODY_MAX = 120;                // caracteres del texto de la notificación
const FCM_TOKEN = /^[A-Za-z0-9_:.-]{20,1000}$/;

// Cada tipo de aviso: `topic` (Web Push) y `collapse` (FCM) dejan solo el último
// sin entregar; `tag` es la etiqueta de la notificación en el dispositivo (la
// misma que usa public/sw.js), y una nueva sustituye a la anterior.
const KINDS = {
  chat: { topic: 'alianza', tag: 'alianza', urgency: 'normal' },
  vote: { topic: 'voto', tag: 'alianza-voto', urgency: 'high' },
  repair: { topic: 'reparacion', tag: 'alianza-reparacion', urgency: 'normal' },
};

const fail = (error, status = 400) => json({ error }, status);

// ¿Está aplicada la migración 0012? Una vez lista, no se vuelve a mirar.
const ready = new WeakSet();
export async function pushReady(env) {
  if (ready.has(env.DB)) return true;
  try {
    await env.DB.batch([
      env.DB.prepare('SELECT endpoint FROM push_subscriptions LIMIT 0'),
      env.DB.prepare('SELECT chat_seen_at FROM alliance_members LIMIT 0'),
    ]);
  } catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  ready.add(env.DB);
  return true;
}

const usable = async (env) => vapidReady(env) && (await pushReady(env));

// ¿Está aplicada la migración 0017 (la columna `kind`)? Sin ella, solo Web Push.
const kinded = new WeakSet();
async function kindReady(env) {
  if (kinded.has(env.DB)) return true;
  try {
    await env.DB.prepare('SELECT kind FROM push_subscriptions LIMIT 0').all();
  } catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  kinded.add(env.DB);
  return true;
}
const fcmUsable = async (env) => fcmReady(env) && (await pushReady(env)) && (await kindReady(env));

/* ---------- rutas ---------- */

export async function push(request, env, user, sessionId, path) {
  if (path === '/api/push/key' && request.method === 'GET') {
    if (!(await usable(env))) return fail('not_ready', 503);
    return json({ key: env.VAPID_PUBLIC_KEY });
  }
  // El APK pregunta aquí si el servidor puede avisarle por FCM.
  if (path === '/api/push/fcm' && request.method === 'GET') {
    if (!(await fcmUsable(env))) return fail('not_ready', 503);
    return json({ ok: true, channel: CHANNEL });
  }
  if (request.method !== 'POST') return fail('not_found', 404);
  if (path === '/api/push/subscribe') {
    const body = await readBody(request);
    if (body?.kind === 'fcm') {
      if (!(await fcmUsable(env))) return fail('not_ready', 503);
      return subscribeFcm(body, env, user, sessionId);
    }
    if (!(await usable(env))) return fail('not_ready', 503);
    return subscribe(body, env, user, sessionId);
  }
  if (path === '/api/push/unsubscribe') {
    if (!(await pushReady(env))) return json({ ok: true });
    const endpoint = str((await readBody(request))?.endpoint);
    await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?').bind(endpoint, user.id).run();
    return json({ ok: true });
  }
  return fail('not_found', 404);
}

const b64Len = (s, bytes) => {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return false;
  try { return unb64url(s).length === bytes; } catch { return false; }
};

async function subscribe(body, env, user, sessionId) {
  const endpoint = str(body?.endpoint), p256dh = str(body?.keys?.p256dh), auth = str(body?.keys?.auth);
  let ok = endpoint.length <= ENDPOINT_MAX;
  try { ok &&= new URL(endpoint).protocol === 'https:'; } catch { ok = false; }
  // La clave del navegador es un punto P-256 sin comprimir; el secreto, 16 bytes.
  if (!ok || !b64Len(p256dh, 65) || unb64url(p256dh)[0] !== 4 || !b64Len(auth, 16)) return fail('bad_subscription');

  return save(env, user, sessionId, { endpoint, p256dh, auth });
}

// El APK: su token de FCM hace de endpoint, sin claves (FCM no cifra de extremo a extremo).
async function subscribeFcm(body, env, user, sessionId) {
  const token = str(body?.token);
  if (!FCM_TOKEN.test(token)) return fail('bad_subscription');
  return save(env, user, sessionId, { endpoint: token, p256dh: '', auth: '', kind: 'fcm' });
}

async function save(env, user, sessionId, { endpoint, p256dh, auth, kind }) {
  const now = Date.now();
  // Sin `kind`, Web Push: así funciona aunque falte la migración 0017.
  const [col, val, upd] = kind ? [', kind', ', ?', ', kind = excluded.kind'] : ['', '', ''];
  await env.DB.batch([
    // El mismo dispositivo con otra cuenta: la suscripción cambia de dueño.
    env.DB.prepare(
      `INSERT INTO push_subscriptions (endpoint, user_id, session_id, p256dh, auth, created_at${col}) VALUES (?, ?, ?, ?, ?, ?${val})
       ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, session_id = excluded.session_id,
         p256dh = excluded.p256dh, auth = excluded.auth${upd},
         created_at = CASE WHEN push_subscriptions.user_id = excluded.user_id THEN push_subscriptions.created_at ELSE excluded.created_at END`
    ).bind(endpoint, user.id, sessionId, p256dh, auth, now, ...(kind ? [kind] : [])),
    env.DB.prepare(
      `DELETE FROM push_subscriptions WHERE user_id = ?1 AND endpoint NOT IN
         (SELECT endpoint FROM push_subscriptions WHERE user_id = ?1 ORDER BY created_at DESC LIMIT ${SUBS_MAX})`
    ).bind(user.id),
  ]);
  return json({ ok: true });
}

/* ---------- lo que llama el resto del Worker ---------- */

// El chat lo pide cada pocos segundos mientras está a la vista. Solo escribe
// si ha pasado un rato desde la última vez (una sentencia, sin fila si no toca).
export async function chatSeen(env, userId, now = Date.now()) {
  if (!(await pushReady(env))) return;
  await env.DB.prepare('UPDATE alliance_members SET chat_seen_at = ?1 WHERE user_id = ?2 AND chat_seen_at < ?1 - ?3')
    .bind(now, userId, SEEN_EVERY_MS).run();
}

// Al cerrar sesión o caducar: las suscripciones de sesiones que ya no existen.
export const dropOrphans = (env) =>
  env.DB.prepare('DELETE FROM push_subscriptions WHERE session_id NOT IN (SELECT id FROM sessions)');

export const clip = (s, n = BODY_MAX) => {
  const chars = [...String(s).replace(/\s+/g, ' ').trim()];
  return chars.length > n ? chars.slice(0, n - 1).join('') + '…' : chars.join('');
};

// Avisa a los demás miembros de la alianza, o solo a `toUserId`. `payload`:
// {t: 'chat' | 'vote' | 'repair', body}. El título es el nombre de la alianza.
// Nunca lanza: se llama con waitUntil.
export async function notifyAlliance(env, allianceId, fromUserId, payload, now = Date.now(), toUserId = null) {
  try {
    if (!(await pushReady(env))) return { sent: 0, gone: 0 };
    // Cada dispositivo, por su servicio: solo los que el servidor puede usar.
    const withKind = await kindReady(env);
    const kinds = [vapidReady(env) && 'web', fcmReady(env) && withKind && 'fcm'].filter(Boolean);
    if (!kinds.length) return { sent: 0, gone: 0 };
    const { results } = await env.DB.prepare(
      `SELECT p.endpoint, p.p256dh, p.auth, ${withKind ? 'p.kind' : "'web'"} AS kind, a.name AS alliance
         FROM push_subscriptions p
         JOIN sessions s ON s.id = p.session_id AND s.user_id = p.user_id AND s.expires_at > ?3
         JOIN alliance_members m ON m.user_id = p.user_id AND m.alliance_id = ?1
         JOIN alliances a ON a.id = m.alliance_id
        WHERE p.user_id != ?2 AND m.chat_seen_at <= ?3 - ${SEEN_MS} AND (?4 IS NULL OR p.user_id = ?4)
          ${withKind ? `AND p.kind IN (${kinds.map((k) => `'${k}'`).join(', ')})` : ''}`
    ).bind(allianceId, fromUserId ?? '', now, toUserId).all();
    if (!results.length) return { sent: 0, gone: 0 };

    const note = { ...payload, title: results[0].alliance, url: '/?vista=alianza' };
    const msg = JSON.stringify(note);
    const { topic, tag, urgency } = KINDS[payload.t] || KINDS.chat;
    const outcome = await Promise.all(results.map((s) => s.kind === 'fcm'
      ? sendFcm(env, s.endpoint, note, { tag, collapse: topic, urgency })
      : sendPush(env, s, msg, { topic, urgency })));

    const writes = [];
    results.forEach((s, i) => {
      if (outcome[i] === 'gone') writes.push(env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(s.endpoint));
      if (outcome[i] === 'ok') writes.push(env.DB.prepare('UPDATE push_subscriptions SET last_ok_at = ? WHERE endpoint = ?').bind(now, s.endpoint));
    });
    if (writes.length) await env.DB.batch(writes);
    return { sent: outcome.filter((o) => o === 'ok').length, gone: outcome.filter((o) => o === 'gone').length };
  } catch (err) {
    console.error('notifyAlliance', err?.message);
    return { sent: 0, gone: 0 };
  }
}
