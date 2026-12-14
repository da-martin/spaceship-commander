// Notificaciones push (docs/plan-notificaciones.md): cifrado, VAPID, rutas y
// a quién avisa la alianza. Los servicios de avisos se simulan con un fetch falso.
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SYSTEM_NAMES, sysPrep } from '../src/alliance.js';
import { clip } from '../src/push.js';
import { b64url, encrypt, p256Jwk, unb64url, vapidJwt } from '../src/lib/webpush.js';
import { SYSTEMS, sysPrep as clientPrep } from '../public/js/systems.js';
import { server } from './server.js';

const enc = new TextEncoder(), dec = new TextDecoder();

/* ---------- utilidades: claves y el «navegador» ---------- */

async function vapidKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  const { d } = await crypto.subtle.exportKey('jwk', k.privateKey);
  return { VAPID_PUBLIC_KEY: b64url(pub), VAPID_PRIVATE_KEY: d, VAPID_SUBJECT: 'mailto:test@example.com' };
}

// Un navegador suscrito: su endpoint, sus claves y la privada para descifrar.
let nBrowser = 0;
async function browser(host = 'push.example.com') {
  const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const p256dh = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
  const auth = b64url(crypto.getRandomValues(new Uint8Array(16)));
  return { endpoint: `https://${host}/send/${++nBrowser}`, keys: { p256dh, auth }, privateKey: k.privateKey };
}

// RFC 8291 al revés, como lo hace el navegador.
async function decrypt(b, body) {
  const salt = body.slice(0, 16), idlen = body[20], asPublic = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen);
  const uaPublic = unb64url(b.keys.p256dh), authSecret = unb64url(b.keys.auth);
  const asKey = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, b.privateKey, 256);
  const hkdf = async (s, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: s, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
  const cat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
  const ikm = await hkdf(authSecret, new Uint8Array(shared), cat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), ct));
  assert.equal(plain.at(-1), 2, 'delimitador de último registro');
  return dec.decode(plain.slice(0, -1));
}

/* ---------- el servicio de avisos, simulado ---------- */

const realFetch = globalThis.fetch;
let sent, status;
beforeEach(() => {
  sent = []; status = {};
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), headers: init.headers, body: init.body });
    return new Response(null, { status: status[url] ?? 201 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const sub = (b) => ({ endpoint: b.endpoint, keys: b.keys });
const to = (b) => sent.filter((s) => s.url === b.endpoint);
const subsOf = (env) => env.DB.raw.prepare('SELECT endpoint, user_id AS userId FROM push_subscriptions ORDER BY rowid').all().map((r) => ({ ...r }));

async function setup(vars = {}) {
  const s = server({ ...(await vapidKeys()), ...vars });
  return s;
}

/* ---------- cifrado y VAPID ---------- */

test('encrypt: el vector de prueba de RFC 8291 (apéndice A)', async () => {
  const asPub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
  const privateKey = await crypto.subtle.importKey('jwk', p256Jwk(asPub, 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const publicKey = await crypto.subtle.importKey('raw', unb64url(asPub), { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  const out = await encrypt(
    { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
    unb64url('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24'),
    { keys: { privateKey, publicKey }, salt: unb64url('DGv6ra1nlYgDCS1FRnbzlw') }
  );
  assert.equal(b64url(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('encrypt: el navegador lo descifra y sale el mismo texto (con acentos)', async () => {
  const b = await browser();
  const text = JSON.stringify({ t: 'chat', body: 'Lina: ¿quién se apunta? 🚀' });
  assert.equal(await decrypt(b, await encrypt(b.keys, text)), text);
});

test('vapidJwt: firma válida con aud, exp y sub, y se reutiliza dentro del plazo', async () => {
  const env = await vapidKeys();
  const now = 1_800_000_000;
  const jwt = await vapidJwt(env, 'https://fcm.googleapis.com', now);
  const [h, c, sig] = jwt.split('.');
  assert.deepEqual(JSON.parse(dec.decode(unb64url(h))), { typ: 'JWT', alg: 'ES256' });
  assert.deepEqual(JSON.parse(dec.decode(unb64url(c))), { aud: 'https://fcm.googleapis.com', exp: now + 12 * 3600, sub: 'mailto:test@example.com' });
  const pub = await crypto.subtle.importKey('raw', unb64url(env.VAPID_PUBLIC_KEY), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64url(sig), enc.encode(`${h}.${c}`)));
  assert.equal(await vapidJwt(env, 'https://fcm.googleapis.com', now + 3600), jwt);
  assert.notEqual(await vapidJwt(env, 'https://fcm.googleapis.com', now + 12 * 3600), jwt);   // caducando: otro
  assert.notEqual(await vapidJwt(env, 'https://web.push.apple.com', now), jwt);              // otro origen: otro
});

/* ---------- rutas ---------- */

test('rutas: sin sesión 401; sin claves VAPID o sin migrar, 503', async () => {
  const { env, player } = await setup();
  const r = await (await import('../src/index.js')).default.fetch(new Request('https://x.test/api/push/key'), env);
  assert.equal(r.status, 401);
  assert.equal((await player('Ana').api('GET', '/api/push/key')).key, env.VAPID_PUBLIC_KEY);

  const bare = server();
  const ana = bare.player('Ana');
  assert.equal((await ana.api('GET', '/api/push/key')).status, 503);
  assert.equal((await ana.api('POST', '/api/push/subscribe', sub(await browser()))).status, 503);

  const old = server(await vapidKeys(), ['0012', '0017']);
  assert.equal((await old.player('Ana').api('GET', '/api/push/key')).error, 'not_ready');
});

test('suscribir: endpoint https y claves bien formadas', async () => {
  const { env, player } = await setup();
  const ana = player('Ana'), b = await browser();
  const bad = (x) => ana.api('POST', '/api/push/subscribe', x);
  assert.equal((await bad({ ...sub(b), endpoint: 'http://push.example.com/x' })).error, 'bad_subscription');
  assert.equal((await bad({ ...sub(b), endpoint: 'no es una url' })).error, 'bad_subscription');
  assert.equal((await bad({ ...sub(b), keys: { ...b.keys, p256dh: 'AAAA' } })).error, 'bad_subscription');
  assert.equal((await bad({ ...sub(b), keys: { ...b.keys, auth: b64url(new Uint8Array(8)) } })).error, 'bad_subscription');
  assert.deepEqual(subsOf(env), []);
  assert.equal((await bad(sub(b))).ok, true);
  assert.equal((await bad(sub(b))).ok, true);   // repetir no duplica
  assert.deepEqual(subsOf(env), [{ endpoint: b.endpoint, userId: ana.id }]);
});

test('el mismo navegador con otra cuenta cambia de dueño; no se borra la suscripción de otro', async () => {
  const { env, player } = await setup();
  const ana = player('Ana'), luis = player('Luis'), b = await browser();
  await ana.api('POST', '/api/push/subscribe', sub(b));
  await luis.api('POST', '/api/push/unsubscribe', { endpoint: b.endpoint });
  assert.deepEqual(subsOf(env), [{ endpoint: b.endpoint, userId: ana.id }]);
  await luis.api('POST', '/api/push/subscribe', sub(b));
  assert.deepEqual(subsOf(env), [{ endpoint: b.endpoint, userId: luis.id }]);
  await luis.api('POST', '/api/push/unsubscribe', { endpoint: b.endpoint });
  assert.deepEqual(subsOf(env), []);
});

test('cerrar sesión borra los avisos de ese dispositivo, no los de los demás', async () => {
  const { env, player } = await setup();
  const ana = player('Ana'), b1 = await browser(), b2 = await browser();
  await ana.api('POST', '/api/push/subscribe', sub(b1));
  // Otro dispositivo de Ana, con otra sesión.
  const token2 = 'tok-otro';
  env.DB.raw.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, 0, 8.64e15)').run(createHash('sha256').update(token2).digest('hex'), ana.id);
  const worker = (await import('../src/index.js')).default;
  const as2 = (path, body) => worker.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { cookie: 'sc_sess=' + token2, 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }), env);
  await as2('/api/push/subscribe', sub(b2));
  assert.equal(subsOf(env).length, 2);
  await as2('/api/auth/logout');
  assert.deepEqual(subsOf(env), [{ endpoint: b1.endpoint, userId: ana.id }]);
});

/* ---------- a quién avisa la alianza ---------- */

test('chat: avisa a todos los dispositivos de los demás, nunca a quien escribe; el texto va cifrado', async () => {
  const { env, player, allianceOf, flush } = await setup();
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva');
  await allianceOf(ana, luis, eva);
  const [bAna, bLuis1, bLuis2, bEva] = await Promise.all([browser(), browser(), browser('web.push.apple.com'), browser()]);
  await ana.api('POST', '/api/push/subscribe', sub(bAna));
  await luis.api('POST', '/api/push/subscribe', sub(bLuis1));
  await luis.api('POST', '/api/push/subscribe', sub(bLuis2));
  await eva.api('POST', '/api/push/subscribe', sub(bEva));

  assert.equal((await ana.post('/messages', { body: '¿Quién se apunta\na la misión de esta noche?' })).status, 201);
  await flush();
  assert.equal(to(bAna).length, 0);
  assert.deepEqual([to(bLuis1).length, to(bLuis2).length, to(bEva).length], [1, 1, 1]);

  const req = to(bLuis2)[0];
  assert.equal(req.headers['content-encoding'], 'aes128gcm');
  assert.equal(req.headers.topic, 'alianza');
  assert.match(req.headers.authorization, new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${env.VAPID_PUBLIC_KEY}$`));
  assert.ok(!dec.decode(req.body).includes('apunta'), 'el texto no viaja en claro');
  assert.deepEqual(JSON.parse(await decrypt(bLuis2, req.body)), {
    t: 'chat', from: 'Ana', body: 'Ana: ¿Quién se apunta a la misión de esta noche?', title: 'Los Valientes', url: '/?vista=alianza',
  });
  const ok = env.DB.raw.prepare('SELECT COUNT(*) AS n FROM push_subscriptions WHERE last_ok_at IS NOT NULL').get().n;
  assert.equal(ok, 3);
});

test('chat: quien lo está mirando no recibe avisos hasta que deja de mirarlo', async () => {
  const { env, player, allianceOf, flush } = await setup();
  const ana = player('Ana'), luis = player('Luis');
  await allianceOf(ana, luis);
  const b = await browser();
  await luis.api('POST', '/api/push/subscribe', sub(b));

  await luis.get('/messages?after=0');                      // Luis tiene el chat abierto
  await ana.post('/messages', { body: 'hola' });
  await flush();
  assert.equal(to(b).length, 0);

  env.DB.raw.prepare('UPDATE alliance_members SET chat_seen_at = chat_seen_at - 21000').run();   // pasan 21 s
  await ana.post('/messages', { body: '¿sigues ahí?' });
  await flush();
  assert.equal(to(b).length, 1);
});

test('chat: no avisa con la sesión caducada ni fuera de la alianza; borra los navegadores que ya no existen', async () => {
  const { env, player, allianceOf, flush } = await setup();
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva'), out = player('Out');
  await allianceOf(ana, luis, eva);
  const [bLuis, bEva, bOut] = await Promise.all([browser(), browser(), browser()]);
  await luis.api('POST', '/api/push/subscribe', sub(bLuis));
  await eva.api('POST', '/api/push/subscribe', sub(bEva));
  await out.api('POST', '/api/push/subscribe', sub(bOut));
  env.DB.raw.prepare('UPDATE sessions SET expires_at = 1 WHERE user_id = ?').run(eva.id);
  status[bLuis.endpoint] = 410;

  await ana.post('/messages', { body: 'hola' });
  await flush();
  assert.deepEqual([to(bLuis).length, to(bEva).length, to(bOut).length], [1, 0, 0]);
  assert.deepEqual(subsOf(env).map((s) => s.endpoint), [bEva.endpoint, bOut.endpoint]);   // la de Luis, fuera
});

test('chat: si falla el servicio de avisos, el mensaje se envía igual', async () => {
  const { player, allianceOf, flush } = await setup();
  const ana = player('Ana'), luis = player('Luis');
  await allianceOf(ana, luis);
  await luis.api('POST', '/api/push/subscribe', sub(await browser()));
  globalThis.fetch = async () => { throw new Error('sin red'); };
  const r = await ana.post('/messages', { body: 'hola' });
  assert.equal(r.status, 201);
  await flush();
  assert.equal((await luis.get('/messages')).messages.at(-1).body, 'hola');
});

test('sin claves VAPID ni migración 0012, el chat funciona igual y no sale nada', async () => {
  for (const s of [server(), server(await vapidKeys(), ['0012', '0017'])]) {
    const ana = s.player('Ana'), luis = s.player('Luis');
    await s.allianceOf(ana, luis);
    assert.equal((await ana.post('/messages', { body: 'hola' })).status, 201);
    assert.equal((await luis.get('/messages')).messages.at(-1).body, 'hola');
    await s.flush();
  }
  assert.equal(sent.length, 0);
});

test('votaciones: proponer un viaje o un capítulo avisa a los demás, con su propio topic', async () => {
  const { player, allianceOf, flush } = await setup({ TRAVEL_ON: '1' });
  const ana = player('Ana'), luis = player('Luis');
  await allianceOf(ana, luis);
  const [bAna, bLuis] = await Promise.all([browser(), browser()]);
  await ana.api('POST', '/api/push/subscribe', sub(bAna));
  await luis.api('POST', '/api/push/subscribe', sub(bLuis));

  await luis.get('/messages');   // aunque esté mirando el chat… (decide el servidor: 20 s)
  assert.equal((await ana.post('/trip', { to: 'umbral' })).status, 201);
  await flush();
  assert.equal(to(bAna).length, 0);
  assert.equal(to(bLuis).length, 0, 'mirando el chat ya ve la propuesta');

  const fresh = server({ ...(await vapidKeys()), TRAVEL_ON: '1' });
  const eva = fresh.player('Eva'), leo = fresh.player('Leo');
  await fresh.allianceOf(eva, leo);
  const bLeo = await browser();
  await leo.api('POST', '/api/push/subscribe', sub(bLeo));
  await eva.post('/trip', { to: 'umbral' });
  await fresh.flush();
  const [trip] = to(bLeo);
  assert.equal(trip.headers.topic, 'voto');
  assert.equal(trip.headers.urgency, 'high');
  assert.deepEqual(JSON.parse(await decrypt(bLeo, trip.body)), {
    t: 'vote', body: 'Eva propone viajar al Umbral · tienes 3 días para votar', title: 'Los Valientes', url: '/?vista=alianza',
  });

  await eva.post('/trip/withdraw');
  fresh.env.DB.raw.prepare("UPDATE alliances SET system = 'umbral'").run();   // el Sistema Madre no tiene historia
  assert.equal((await eva.post('/chapter')).status, 201);
  await fresh.flush();
  const ch = to(bLeo)[1];
  assert.equal(JSON.parse(await decrypt(bLeo, ch.body)).body, 'Eva propone el capítulo 1 de la historia del Umbral · tienes 3 días para votar');
});

test('votar no avisa: solo la propuesta', async () => {
  const { player, allianceOf, flush } = await setup({ TRAVEL_ON: '1' });
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva');
  await allianceOf(ana, luis, eva);
  const b = await browser();
  await ana.api('POST', '/api/push/subscribe', sub(b));
  const { alliance } = await luis.post('/trip', { to: 'zeta' });
  await flush();
  assert.equal(to(b).length, 1);
  await eva.post('/trip/vote', { tripId: alliance.trip.id, vote: 'no' });
  await flush();
  assert.equal(to(b).length, 1);
});

/* ---------- textos ---------- */

test('los nombres de los sistemas del servidor son los de systems.js', () => {
  assert.deepEqual(Object.keys(SYSTEM_NAMES).sort(), Object.keys(SYSTEMS).sort());
  for (const [id, sys] of Object.entries(SYSTEMS)) for (const p of ['a', 'de', 'en']) assert.equal(sysPrep(id, p), clientPrep(sys, p), `${id} ${p}`);
});

test('clip: una línea y como mucho 120 caracteres', () => {
  assert.equal(clip('  hola\n\nqué   tal '), 'hola qué tal');
  const long = clip('😀'.repeat(200));
  assert.equal([...long].length, 120);
  assert.ok(long.endsWith('…'));
});

test('reparar la nave de un aliado avisa solo a quien la recibe, con su propio topic', async () => {
  const { player, allianceOf, flush } = await setup();
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva');
  await allianceOf(ana, luis, eva);
  const [bAna, bLuis, bEva] = await Promise.all([browser(), browser(), browser()]);
  for (const [p, b] of [[ana, bAna], [luis, bLuis], [eva, bEva]]) await p.api('POST', '/api/push/subscribe', sub(b));
  await luis.post('/ship', { ship: { name: '', hull: 'faro', system: 'madre', scene: 'home', berths: 2, mods: { engines: [1, 60] } } });
  assert.equal((await ana.post('/repair', { to: luis.id, pts: 12 })).repaired, 12);
  await flush();
  assert.deepEqual([to(bAna).length, to(bEva).length], [0, 0]);
  const [req] = to(bLuis);
  assert.equal(req.headers.topic, 'reparacion');
  assert.deepEqual(JSON.parse(await decrypt(bLuis, req.body)), {
    t: 'repair', body: 'Ana ha reparado tu nave: 12 puntos de estado', title: 'Los Valientes', url: '/?vista=alianza',
  });
});
