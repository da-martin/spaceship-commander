// Sistemas habitados y deshabitados: en los deshabitados no salen las amenazas ni los
// rasgos generales que suponen otras personas (docs/plan-viajes.md).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { THREATS, TRAITS, threatFor } from '../public/js/config.js';
import { chapterContract } from '../public/js/core/chapters.js';
import { genOpenOffer, rollTraits } from '../public/js/core/missions.js';
import { HOME, SYSTEMS } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const TOPICS = ['Escolta', 'Patrulla', 'Minería', 'Exploración', 'Reconocimiento', 'Rescate', 'Transporte', 'Chárter'];
const PEOPLE = ['Escolta', 'Patrulla', 'Transporte', 'Chárter'];
const ANY = ['asteroids', 'radiation', 'structure'];

test('el Umbral y Aquerón están deshabitados; el Sistema Madre, Zeta, Canopo y Betelgeuse, habitados', () => {
  assert.deepEqual(Object.values(SYSTEMS).filter((s) => !s.inhabited).map((s) => s.id).sort(), ['aqueron', 'umbral']);
  for (const id of [HOME, 'zeta', 'canopo', 'betelgeuse']) assert.equal(SYSTEMS[id].inhabited, true, id);
});

test('solo las amenazas y los rasgos generales que suponen gente están vetados en deshabitados', () => {
  assert.deepEqual(Object.keys(THREATS).filter((k) => THREATS[k].inhabited), ['pirates', 'saboteurs']);
  assert.deepEqual(Object.keys(TRAITS).filter((k) => TRAITS[k].inhabited), ['looters', 'artillery']);
});

test('en un sistema habitado cada tema tiene su amenaza de siempre', () => {
  const map = { Escolta: 'pirates', Patrulla: 'pirates', 'Minería': 'asteroids', Exploración: 'radiation', Reconocimiento: 'radiation', Rescate: 'structure', Transporte: 'saboteurs', 'Chárter': 'saboteurs' };
  for (const t of TOPICS) {
    assert.equal(threatFor(t), map[t], t);
    assert.equal(threatFor(t, true), map[t], t);
  }
});

test('en un sistema deshabitado, los temas de gente sortean entre las tres amenazas permitidas', () => {
  for (const t of TOPICS) {
    const got = new Set();
    for (let i = 0; i < 80; i++) {
      const k = threatFor(t, false);
      assert.ok(ANY.includes(k), `${t}: ${k}`);
      assert.ok(!THREATS[k].inhabited, `${t}: ${k}`);
      got.add(k);
    }
    if (PEOPLE.includes(t)) assert.ok(got.size > 1, `${t}: debería sortear entre varias`);
    else assert.equal(got.size, 1, t);
  }
});

test('en un sistema deshabitado el tablón no trae amenazas ni rasgos que suponen gente', () => {
  for (const id of ['umbral', 'aqueron']) {
    const s = fresh();
    s.ship.system = id;
    for (let i = 0; i < 200; i++) {
      const o = genOpenOffer('2026-11-14');
      assert.ok(ANY.includes(o.threat), `${id}: ${o.threat}`);
      assert.ok(!o.traits.includes('looters') && !o.traits.includes('artillery'), `${id}: ${o.traits.join(',')}`);
    }
  }
});

test('rollTraits en deshabitado no saca Saqueadores ni Artillería pesada; en habitado, sí', () => {
  const inh = new Set(), un = new Set();
  for (let i = 0; i < 600; i++) {
    rollTraits('hard', true).forEach((k) => inh.add(k));
    rollTraits('hard', false).forEach((k) => un.add(k));
  }
  assert.ok(inh.has('looters') && inh.has('artillery'));
  assert.ok(!un.has('looters') && !un.has('artillery'));
});

test('los capítulos de un sistema deshabitado usan una amenaza permitida; los de uno habitado, la de su tema', () => {
  for (const id of ['umbral', 'aqueron']) {
    const ch = SYSTEMS[id].story.find((m) => PEOPLE.includes(m.topic));
    assert.ok(ch, id);
    for (let i = 0; i < 20; i++) assert.ok(ANY.includes(chapterContract(id, ch.chapter, 't1', 60).threat), `${id}: ${ch.topic}`);
  }
  for (const id of ['zeta', 'canopo', 'betelgeuse']) {
    const ch = SYSTEMS[id].story.find((m) => PEOPLE.includes(m.topic));
    assert.ok(ch, id);
    assert.equal(chapterContract(id, ch.chapter, 't1', 60).threat, threatFor(ch.topic, true), `${id}: ${ch.topic}`);
  }
});
