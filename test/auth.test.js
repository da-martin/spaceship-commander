// Inicio de sesión: peticiones desde otra web y límite de intentos.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { server } from './server.js';

const ORIGIN = 'https://x.test';

function client(env) {
  return async (path, body, { ip = '1.1.1.1', origin = ORIGIN, method = 'POST', cookie } = {}) => {
    const headers = { 'content-type': 'application/json', 'cf-connecting-ip': ip };
    if (origin) headers.origin = origin;
    if (cookie) headers.cookie = cookie;
    const r = await worker.fetch(new Request(ORIGIN + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} });
    return { status: r.status, cookie: r.headers.get('set-cookie'), body: await r.json() };
  };
}

test('desde otra web no se puede iniciar sesión ni escribir', async () => {
  const { env } = server();
  const call = client(env);
  assert.equal((await call('/api/auth/signup', { name: 'bob', password: 'contraseña-larga' })).status, 201);
  // un formulario de otra web: text/plain no pide permiso al navegador, pero lleva su Origin
  const evil = await worker.fetch(new Request(ORIGIN + '/api/auth/login', {
    method: 'POST', headers: { 'content-type': 'text/plain', origin: 'https://malo.example' },
    body: JSON.stringify({ name: 'bob', password: 'contraseña-larga' }),
  }), env, { waitUntil() {} });
  assert.equal(evil.status, 403);
  assert.equal(evil.headers.get('set-cookie'), null);
  assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' }, { origin: 'null' })).status, 403);
  // desde la propia app, o sin Origin (no es un navegador), sí
  assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' })).status, 200);
  assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' }, { origin: null })).status, 200);
  // leer sigue funcionando desde cualquier sitio (no cambia nada)
  assert.equal((await call('/api/health', null, { method: 'GET', origin: 'https://malo.example' })).status, 200);
});

test('25 intentos fallidos a la vez: como mucho 10 llegan a comprobarse', async () => {
  const { env } = server();
  const call = client(env);
  await call('/api/auth/signup', { name: 'bob', password: 'contraseña-larga' }, { ip: '9.9.9.9' });
  const res = await Promise.all(Array.from({ length: 25 }, () => call('/api/auth/login', { name: 'bob', password: 'mal' })));
  const counts = res.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {});
  assert.equal(counts[401], 10);
  assert.equal(counts[429], 15);
  // y la contraseña buena, desde esa IP, también espera
  assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' })).status, 429);
});

test('quien falla desde su IP no bloquea al dueño en la suya; acertar no gasta intentos', async () => {
  const { env } = server();
  const call = client(env);
  await call('/api/auth/signup', { name: 'bob', password: 'contraseña-larga' }, { ip: '9.9.9.9' });
  for (let i = 0; i < 12; i++) await call('/api/auth/login', { name: 'bob', password: 'mal' }, { ip: '6.6.6.6' });
  assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' }, { ip: '6.6.6.6' })).status, 429);
  // el dueño, desde su IP, entra; y entrar muchas veces no cuenta como fallo
  for (let i = 0; i < 12; i++) assert.equal((await call('/api/auth/login', { name: 'bob', password: 'contraseña-larga' }, { ip: '2.2.2.2' })).status, 200);
});

test('cambiar la contraseña con la actual mal cuenta como fallo; con la buena, no', async () => {
  const { env } = server();
  const call = client(env);
  const { cookie } = await call('/api/auth/signup', { name: 'bob', password: 'contraseña-larga' });
  const sess = cookie.split(';')[0];
  let current = 'contraseña-larga';
  for (let i = 0; i < 12; i++) {   // más que el tope: acertar no gasta intentos
    const next = 'otra-contraseña-' + i;
    assert.equal((await call('/api/auth/password', { current, password: next }, { cookie: sess })).status, 200, 'vuelta ' + i);
    current = next;
  }
  for (let i = 0; i < 10; i++) assert.equal((await call('/api/auth/password', { current: 'mal', password: 'nueva-contraseña' }, { cookie: sess })).status, 401);
  assert.equal((await call('/api/auth/password', { current: 'mal', password: 'nueva-contraseña' }, { cookie: sess })).status, 429);
});
