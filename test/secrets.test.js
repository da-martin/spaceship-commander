// Secretos cifrados en D1 (src/lib/secrets.js): las URL de los calendarios y la
// clave de TaskHero no se guardan en claro, y lo guardado antes se cifra al leerlo.
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { open, seal } from '../src/lib/secrets.js';
import { server } from './server.js';

const KEY = Buffer.alloc(32, 7).toString('base64');
const ICS = 'https://calendar.example.com/private-abc123/basic.ics';
const TH_KEY = 'th_secreta_1234567890';

afterEach(() => mock.restoreAll());

// Google y TaskHero de mentira: devuelve lo pedido y apunta las URL y cabeceras.
function upstream() {
  const seen = [];
  mock.method(globalThis, 'fetch', async (url, init = {}) => {
    seen.push({ url: String(url), auth: init.headers?.authorization });
    if (String(url).endsWith('.ics')) return new Response('BEGIN:VCALENDAR\r\nX-WR-CALNAME:Trabajo\r\nBEGIN:VEVENT\r\n');
    return new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } });
  });
  return seen;
}

function setup(vars = { SECRETS_KEY: KEY }) {
  const s = server(vars);
  const p = s.player('Ana');
  const call = async (method, path, body) => {
    const r = await worker.fetch(new Request('https://x.test' + path, {
      method, headers: { cookie: 'sc_sess=tok-' + p.id, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    }), s.env);
    return { status: r.status, text: await r.text() };
  };
  const db = (sql) => s.env.DB.raw.prepare(sql).all();
  return { ...s, p, call, db };
}

test('cifrar y descifrar: cada vez con otro IV; sin clave, en claro', async () => {
  const env = { SECRETS_KEY: KEY };
  const a = await seal(env, ICS), b = await seal(env, ICS);
  assert.match(a, /^aes1\$/);
  assert.notEqual(a, b);
  assert.deepEqual(await open(env, a), { value: ICS, stale: false });
  assert.deepEqual(await open(env, ICS), { value: ICS, stale: true });
  assert.equal(await seal({}, ICS), ICS);
  assert.deepEqual(await open({}, ICS), { value: ICS, stale: false });
  await assert.rejects(open({}, a));
  await assert.rejects(open({ SECRETS_KEY: Buffer.alloc(32, 8).toString('base64') }, a));
});

test('el calendario se guarda cifrado, se descarga con la URL de verdad y no se repite', async () => {
  const { call, db } = setup();
  const seen = upstream();
  assert.equal((await call('POST', '/api/calendars', { url: ICS })).status, 201);
  const [row] = db('SELECT url FROM calendars');
  assert.match(row.url, /^aes1\$/);
  assert.ok(!row.url.includes('private-abc123'));
  assert.equal((await call('POST', '/api/calendars', { url: ICS })).status, 409);
  const id = db('SELECT id FROM calendars')[0].id;
  const r = await call('GET', `/api/calendars/${id}/ics`);
  assert.equal(r.status, 200);
  assert.equal(seen.at(-1).url, ICS);
});

test('un calendario guardado en claro se cifra la primera vez que se descarga', async () => {
  const { call, db, env, p } = setup();
  const seen = upstream();
  env.DB.raw.prepare('INSERT INTO calendars (id, user_id, name, url, created_at) VALUES (?, ?, ?, ?, ?)').run('c1', p.id, 'Viejo', ICS, 1);
  assert.equal((await call('GET', '/api/calendars/c1/ics')).status, 200);
  assert.equal(seen.at(-1).url, ICS);
  assert.match(db('SELECT url FROM calendars')[0].url, /^aes1\$/);
  assert.equal((await call('POST', '/api/calendars', { url: ICS })).status, 409);   // sigue sin repetirse
});

test('la clave de TaskHero se guarda cifrada y se envía en claro a TaskHero', async () => {
  const { call, db } = setup();
  const seen = upstream();
  assert.equal((await call('PUT', '/api/taskhero/link', { key: TH_KEY })).status, 200);
  const [row] = db('SELECT api_key FROM taskhero_links');
  assert.match(row.api_key, /^aes1\$/);
  assert.ok(!row.api_key.includes(TH_KEY));
  assert.equal((await call('POST', '/api/taskhero/tasks/t1/complete')).status, 200);
  assert.equal(seen.at(-1).auth, `Bearer ${TH_KEY}`);
});

test('una clave de TaskHero guardada en claro se cifra al usarla', async () => {
  const { call, db, env, p } = setup();
  const seen = upstream();
  env.DB.raw.prepare('INSERT INTO taskhero_links (user_id, api_key, created_at) VALUES (?, ?, ?)').run(p.id, TH_KEY, 1);
  assert.equal((await call('GET', '/api/taskhero/tasks')).status, 200);
  assert.equal(seen.at(-1).auth, `Bearer ${TH_KEY}`);
  assert.match(db('SELECT api_key FROM taskhero_links')[0].api_key, /^aes1\$/);
});

test('sin SECRETS_KEY todo sigue funcionando, en claro', async () => {
  const { call, db } = setup({});
  upstream();
  assert.equal((await call('POST', '/api/calendars', { url: ICS })).status, 201);
  assert.equal(db('SELECT url FROM calendars')[0].url, ICS);
  assert.equal((await call('PUT', '/api/taskhero/link', { key: TH_KEY })).status, 200);
  assert.equal(db('SELECT api_key FROM taskhero_links')[0].api_key, TH_KEY);
});
