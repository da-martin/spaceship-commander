// Notificaciones push en el APK de Android por Firebase Cloud Messaging
// (docs/plan-notificaciones.md, fase 2): el token de acceso de Google, las rutas
// y a quién avisa la alianza. Google se simula con un fetch falso.
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { fcmAccessToken, sendFcm } from '../src/lib/fcm.js';
import { b64url, unb64url } from '../src/lib/webpush.js';
import { server } from './server.js';

const enc = new TextEncoder(), dec = new TextDecoder();

/* ---------- utilidades ---------- */

// Una cuenta de servicio de Firebase con una clave RSA nueva, como el JSON que se descarga.
let nAccount = 0;
async function serviceAccount() {
  const k = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', k.privateKey)).toString('base64');
  const pem = `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
  const json = JSON.stringify({
    type: 'service_account', project_id: 'commander-test', private_key_id: 'kid' + ++nAccount, private_key: pem,
    client_email: 'firebase-adminsdk@commander-test.iam.gserviceaccount.com', token_uri: 'https://oauth2.googleapis.com/token',
  });
  return { FCM_SERVICE_ACCOUNT: json, publicKey: k.publicKey };
}

async function vapidKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  const { d } = await crypto.subtle.exportKey('jwk', k.privateKey);
  return { VAPID_PUBLIC_KEY: b64url(pub), VAPID_PRIVATE_KEY: d, VAPID_SUBJECT: 'mailto:test@example.com' };
}

// Un navegador con Web Push (sus avisos solo se cuentan, no se descifran aquí).
let nBrowser = 0;
async function browser() {
  const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const p256dh = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
  return { endpoint: `https://push.example.com/send/${++nBrowser}`, keys: { p256dh, auth: b64url(crypto.getRandomValues(new Uint8Array(16))) } };
}

// Un token de FCM con la forma de los de verdad.
let nToken = 0;
const fcmToken = () => `d${++nToken}Xy-AbCdEf:APA91bH_${'q'.repeat(140)}${nToken}`;

/* ---------- Google, simulado ---------- */

const OAUTH = 'https://oauth2.googleapis.com/token';
const SEND = 'https://fcm.googleapis.com/v1/projects/commander-test/messages:send';
const realFetch = globalThis.fetch;
let calls, grants, fcmStatus;
beforeEach(() => {
  calls = []; grants = 0; fcmStatus = {};
  globalThis.fetch = async (url, init) => {
    url = String(url);
    calls.push({ url, headers: init.headers, body: init.body });
    if (url === OAUTH) return Response.json({ access_token: `at-${++grants}`, expires_in: 3599, token_type: 'Bearer' });
    if (url === SEND) {
      const { token } = JSON.parse(init.body).message;
      const [status, error] = fcmStatus[token] ?? [200];
      return status === 200 ? Response.json({ name: 'projects/commander-test/messages/1' }) : Response.json({ error }, { status });
    }
    return new Response(null, { status: 201 });   // un servicio de Web Push
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const fcmTo = (token) => calls.filter((c) => c.url === SEND && JSON.parse(c.body).message.token === token).map((c) => ({ ...JSON.parse(c.body).message, auth: c.headers.authorization }));
const webTo = (b) => calls.filter((c) => c.url === b.endpoint);
const subsOf = (env) => env.DB.raw.prepare('SELECT endpoint, user_id AS userId, kind FROM push_subscriptions ORDER BY rowid').all().map((r) => ({ ...r }));
const onFcm = (p, token) => p.api('POST', '/api/push/subscribe', { kind: 'fcm', token });

/* ---------- token de acceso ---------- */

test('token de acceso: JWT RS256 de la cuenta de servicio, uno para varios envíos y otro al caducar', async () => {
  const sa = await serviceAccount();
  const now = 1_800_000_000;
  const [a, b] = await Promise.all([fcmAccessToken(sa, now), fcmAccessToken(sa, now)]);
  assert.deepEqual([a, b, grants], ['at-1', 'at-1', 1], 'los envíos que llegan juntos esperan al mismo');

  const req = calls.find((c) => c.url === OAUTH);
  const form = new URLSearchParams(req.body);
  assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  const [h, c, sig] = form.get('assertion').split('.');
  assert.deepEqual(JSON.parse(dec.decode(unb64url(h))), { alg: 'RS256', typ: 'JWT', kid: JSON.parse(sa.FCM_SERVICE_ACCOUNT).private_key_id });
  assert.deepEqual(JSON.parse(dec.decode(unb64url(c))), {
    iss: 'firebase-adminsdk@commander-test.iam.gserviceaccount.com', scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: OAUTH, iat: now, exp: now + 3600,
  });
  assert.ok(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', sa.publicKey, unb64url(sig), enc.encode(`${h}.${c}`)));

  assert.equal(await fcmAccessToken(sa, now + 3000), 'at-1');          // le quedan 10 min: sirve
  assert.equal(await fcmAccessToken(sa, now + 3400), 'at-2');          // le quedan menos de 5: otro
});

test('sendFcm: si Google rechaza el token de acceso (401), el siguiente envío pide otro', async () => {
  const sa = await serviceAccount(), token = fcmToken();
  fcmStatus[token] = [401, { status: 'UNAUTHENTICATED', message: 'Request had invalid authentication credentials.' }];
  assert.equal(await sendFcm(sa, token, { t: 'chat', body: 'hola' }), 'error');
  delete fcmStatus[token];
  assert.equal(await sendFcm(sa, token, { t: 'chat', body: 'hola' }), 'ok');
  assert.equal(grants, 2);
  assert.equal(fcmTo(token)[1].auth, 'Bearer at-2');
});

/* ---------- rutas ---------- */

test('rutas: sin la cuenta de servicio o sin la migración 0017, el APK no puede suscribirse (503)', async () => {
  const token = fcmToken();
  const bare = server(await vapidKeys());
  const ana = bare.player('Ana');
  assert.equal((await ana.api('GET', '/api/push/fcm')).status, 503);
  assert.equal((await onFcm(ana, token)).error, 'not_ready');
  assert.equal((await ana.api('GET', '/api/push/key')).status, 200, 'Web Push sigue igual');

  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const old = server({ FCM_SERVICE_ACCOUNT }, ['0017']);
  assert.equal((await old.player('Ana').api('GET', '/api/push/fcm')).status, 503);

  const ok = server({ FCM_SERVICE_ACCOUNT });   // sin VAPID: FCM funciona igual
  assert.deepEqual(await ok.player('Ana').api('GET', '/api/push/fcm'), { status: 200, ok: true, channel: 'alianza' });
});

test('suscribir el APK: el token hace de endpoint, con kind fcm; uno mal formado, 400', async () => {
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const { env, player } = server({ FCM_SERVICE_ACCOUNT });
  const ana = player('Ana'), luis = player('Luis'), token = fcmToken();
  for (const bad of ['corto', 'https://push.example.com/x', 'con espacios ' + 'x'.repeat(40), '']) assert.equal((await onFcm(ana, bad)).error, 'bad_subscription', bad);
  assert.equal((await onFcm(ana, token)).ok, true);
  assert.equal((await onFcm(ana, token)).ok, true);   // repetir no duplica
  assert.deepEqual(subsOf(env), [{ endpoint: token, userId: ana.id, kind: 'fcm' }]);
  await onFcm(luis, token);                            // el mismo teléfono con otra cuenta
  assert.deepEqual(subsOf(env), [{ endpoint: token, userId: luis.id, kind: 'fcm' }]);
  await luis.api('POST', '/api/push/unsubscribe', { endpoint: token });
  assert.deepEqual(subsOf(env), []);
});

/* ---------- a quién avisa la alianza ---------- */

test('chat: avisa a los APK por FCM y a los navegadores por Web Push, nunca a quien escribe', async () => {
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const { env, player, allianceOf, flush } = server({ ...(await vapidKeys()), FCM_SERVICE_ACCOUNT });
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva');
  await allianceOf(ana, luis, eva);
  const [tAna, tLuis, tEva] = [fcmToken(), fcmToken(), fcmToken()], bLuis = await browser();
  await onFcm(ana, tAna);
  await onFcm(luis, tLuis);
  await luis.api('POST', '/api/push/subscribe', { endpoint: bLuis.endpoint, keys: bLuis.keys });
  await onFcm(eva, tEva);

  assert.equal((await ana.post('/messages', { body: '¿Quién se apunta\na la misión?' })).status, 201);
  await flush();
  assert.equal(fcmTo(tAna).length, 0);
  assert.deepEqual([fcmTo(tLuis).length, webTo(bLuis).length, fcmTo(tEva).length], [1, 1, 1]);
  assert.equal(grants, 1, 'un token de acceso para todos los envíos');

  const { auth, ...msg } = fcmTo(tLuis)[0];
  assert.equal(auth, 'Bearer at-1');
  assert.deepEqual(msg, {
    token: tLuis,
    notification: { title: 'Los Valientes', body: 'Ana: ¿Quién se apunta a la misión?' },
    data: { t: 'chat', url: '/?vista=alianza' },
    android: { priority: 'NORMAL', ttl: '86400s', collapse_key: 'alianza', notification: { channel_id: 'alianza', icon: 'ic_stat_alianza', tag: 'alianza' } },
  });
  const ok = env.DB.raw.prepare('SELECT COUNT(*) AS n FROM push_subscriptions WHERE last_ok_at IS NOT NULL').get().n;
  assert.equal(ok, 3);
});

test('votaciones por FCM: prioridad alta y su propia etiqueta', async () => {
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const { player, allianceOf, flush } = server({ FCM_SERVICE_ACCOUNT, TRAVEL_ON: '1' });
  const ana = player('Ana'), luis = player('Luis'), token = fcmToken();
  await allianceOf(ana, luis);
  await onFcm(luis, token);
  assert.equal((await ana.post('/trip', { to: 'umbral' })).status, 201);
  await flush();
  const [msg] = fcmTo(token);
  assert.equal(msg.notification.body, 'Ana propone viajar al Umbral · tienes 3 días para votar');
  assert.equal(msg.android.priority, 'HIGH');
  assert.equal(msg.android.notification.tag, 'alianza-voto');
  assert.equal(msg.android.collapse_key, 'voto');
});

test('FCM: borra los tokens que Google da por muertos y guarda los que fallan por otra cosa', async () => {
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const { env, player, allianceOf, flush } = server({ FCM_SERVICE_ACCOUNT });
  const ana = player('Ana'), luis = player('Luis'), eva = player('Eva'), leo = player('Leo');
  await allianceOf(ana, luis, eva, leo);
  const [tLuis, tEva, tLeo] = [fcmToken(), fcmToken(), fcmToken()];
  await onFcm(luis, tLuis); await onFcm(eva, tEva); await onFcm(leo, tLeo);
  fcmStatus[tLuis] = [404, { status: 'NOT_FOUND', message: 'Requested entity was not found.', details: [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' }] }];
  fcmStatus[tEva] = [400, { status: 'INVALID_ARGUMENT', message: 'The registration token is not a valid FCM registration token' }];
  fcmStatus[tLeo] = [503, { status: 'UNAVAILABLE', message: 'The service is currently unavailable.' }];
  await ana.post('/messages', { body: 'hola' });
  await flush();
  assert.deepEqual(subsOf(env).map((s) => s.endpoint), [tLeo]);
});

test('cada dispositivo solo por un servicio que el servidor tenga configurado', async () => {
  // Sin la cuenta de servicio: los APK no reciben, los navegadores sí.
  const web = server(await vapidKeys());
  const tLuis = fcmToken(), bLuis = await browser();
  const [ana, luis] = [web.player('Ana'), web.player('Luis')];
  await web.allianceOf(ana, luis);
  await luis.api('POST', '/api/push/subscribe', { endpoint: bLuis.endpoint, keys: bLuis.keys });
  web.env.DB.raw.prepare("INSERT INTO push_subscriptions (endpoint, user_id, session_id, p256dh, auth, created_at, kind) SELECT ?, user_id, session_id, '', '', 0, 'fcm' FROM push_subscriptions").run(tLuis);
  await ana.post('/messages', { body: 'hola' });
  await web.flush();
  assert.deepEqual([webTo(bLuis).length, fcmTo(tLuis).length], [1, 0]);

  // Sin VAPID: al revés.
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const fcm = server({ FCM_SERVICE_ACCOUNT });
  const tEva = fcmToken(), bEva = await browser();
  const [leo, eva] = [fcm.player('Leo'), fcm.player('Eva')];
  await fcm.allianceOf(leo, eva);
  await onFcm(eva, tEva);
  fcm.env.DB.raw.prepare("INSERT INTO push_subscriptions (endpoint, user_id, session_id, p256dh, auth, created_at) SELECT ?, user_id, session_id, ?, ?, 0 FROM push_subscriptions").run(bEva.endpoint, bEva.keys.p256dh, bEva.keys.auth);
  await leo.post('/messages', { body: 'hola' });
  await fcm.flush();
  assert.deepEqual([webTo(bEva).length, fcmTo(tEva).length], [0, 1]);
});

test('sin la migración 0017, Web Push funciona igual aunque esté la cuenta de servicio', async () => {
  const { FCM_SERVICE_ACCOUNT } = await serviceAccount();
  const { env, player, allianceOf, flush } = server({ ...(await vapidKeys()), FCM_SERVICE_ACCOUNT }, ['0017']);
  const ana = player('Ana'), luis = player('Luis'), b = await browser();
  await allianceOf(ana, luis);
  assert.equal((await luis.api('POST', '/api/push/subscribe', { endpoint: b.endpoint, keys: b.keys })).ok, true);
  await ana.post('/messages', { body: 'hola' });
  await flush();
  assert.equal(webTo(b).length, 1);
  assert.equal(calls.filter((c) => c.url === OAUTH).length, 0);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM push_subscriptions WHERE last_ok_at IS NOT NULL').get().n, 1);
});
