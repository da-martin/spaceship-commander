// Versión nueva en una app abierta (docs/despliegue.md): el Worker dice qué
// versión hay desplegada y la app decide si recargarse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AWAY_MS, decide, fetchVersion, loadedVersion } from '../public/js/lib/version.js';
import worker from '../src/index.js';

const get = (env, path = '/api/version') => worker.fetch(new Request('https://x.test' + path), env, {});

test('GET /api/version da el id de la versión desplegada, sin caché', async () => {
  const r = await get({ CF_VERSION_METADATA: { id: 'v-123', tag: '', timestamp: '' } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await r.json(), { v: 'v-123' });
});

test('sin el binding (wrangler dev antiguo, tests) la versión es null', async () => {
  assert.deepEqual(await (await get({})).json(), { v: null });
});

test('fetchVersion: la versión, o null sin conexión, con error o con una respuesta rara', async () => {
  const reply = (status, body) => async (url, opts) => {
    assert.equal(url, '/api/version');
    assert.equal(opts.cache, 'no-store');
    return { ok: status === 200, json: async () => body };
  };
  assert.equal(await fetchVersion(reply(200, { v: 'v-1' })), 'v-1');
  assert.equal(await fetchVersion(reply(200, { v: null })), null);
  assert.equal(await fetchVersion(reply(200, { v: 42 })), null);
  assert.equal(await fetchVersion(reply(404, {})), null);
  assert.equal(await fetchVersion(async () => { throw new TypeError('Failed to fetch'); }), null);
});

test('la versión cargada: la del servidor al abrir con red; sin red, la apuntada la última vez', () => {
  assert.equal(loadedVersion('v-2', 'v-1'), 'v-2');
  assert.equal(loadedVersion(null, 'v-1'), 'v-1');
  assert.equal(loadedVersion(null, null), null);
});

test('decide: nada si no cambia o no se sabe; recarga sola solo al volver tras un rato y sin nada a medias', () => {
  assert.equal(decide({ mine: 'v-1', srv: null }), null);                          // sin conexión
  assert.equal(decide({ mine: 'v-1', srv: 'v-1', away: AWAY_MS }), null);          // la misma
  assert.equal(decide({ mine: null, srv: 'v-2' }), 'adopt');                       // se abrió sin red y sin nada apuntado
  assert.equal(decide({ mine: 'v-1', srv: 'v-2', away: AWAY_MS }), 'reload');
  assert.equal(decide({ mine: 'v-1', srv: 'v-2', away: AWAY_MS, busy: true }), 'notice');
  assert.equal(decide({ mine: 'v-1', srv: 'v-2', away: AWAY_MS - 1 }), 'notice');
  assert.equal(decide({ mine: 'v-1', srv: 'v-2' }), 'notice');                     // con la app a la vista
});
