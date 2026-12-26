// El dibujo de la nave insignia (docs/plan-nave-insignia.md, fase 4): cada casco en cada etapa,
// cada sala en cada nivel y cada escena de la escolta, con el SVG bien formado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAGSHIP_HULLS, FLAGSHIP_ROOMS } from '../public/js/config.js';
import { hullParts } from '../public/js/ui/flagship-hulls.js';
import { FLAG_H, FLAG_ROOM_IDS, FLAG_W, TUN_X, TUN_Y, flagStage, flagshipArt, roomAnchor, roomThumb } from '../public/js/ui/flagship-art.js';

const HULLS = Object.keys(FLAGSHIP_HULLS);
const rooms = (build, o = {}) => ({ build, hangar: { lv: 0, pot: 0 }, academy: { lv: 0, pot: 0 }, nav: { lv: 0, pot: 0 }, bridge: { lv: 0, pot: 0 }, ...o });
const all = (lv) => Object.fromEntries(FLAG_ROOM_IDS.map((k) => [k, { lv: typeof lv === 'number' ? Math.min(lv, FLAGSHIP_ROOMS[k].mc.length) : lv(k), pot: 0 }]));
const here = (hull, o = {}) => ({ hull, launchedAt: 1, arrivesAt: null, bound: 'madre', rooms: rooms({ lv: 4, pot: 0 }, o) });
const count = (s, re) => (s.match(re) || []).length;
// Bien formado: sin huecos en el texto y con los <g> cerrados.
function wellFormed(svg, what) {
  assert.doesNotMatch(svg, /undefined|NaN|\[object/, what);
  assert.equal(count(svg, /<g[\s>]/g), count(svg, /<\/g>/g), `${what}: <g> sin cerrar`);
  assert.match(svg, /^<svg [^>]*viewBox="0 0 1600 520"/, what);
  assert.ok(svg.trimEnd().endsWith('</svg>'), what);
}
const ariaOf = (svg) => svg.match(/aria-label="([^"]*)"/)[1];

test('etapa: proyecto sin aportar nada, la obra con la etapa en curso, de camino y con la alianza', () => {
  assert.deepEqual(flagStage(null), { kind: 'project', stage: 0 });
  assert.deepEqual(flagStage({ rooms: rooms({ lv: 0, pot: 0 }) }), { kind: 'project', stage: 0 });
  assert.deepEqual(flagStage({ rooms: rooms({ lv: 0, pot: 10 }) }), { kind: 'build', stage: 0 });
  assert.deepEqual(flagStage({ rooms: rooms({ lv: 3, pot: 0 }) }), { kind: 'build', stage: 3 });
  assert.deepEqual(flagStage({ launchedAt: 1, arrivesAt: 500, rooms: rooms({ lv: 4, pot: 0 }) }, 499).kind, 'transit');
  assert.deepEqual(flagStage({ launchedAt: 1, arrivesAt: 500, rooms: rooms({ lv: 4, pot: 0 }) }, 500).kind, 'here');
  assert.deepEqual(flagStage(here('cuna')).kind, 'here');
});

test('cada casco en cada etapa: SVG bien formado, su etiqueta y en trazos discontinuos lo que falta', () => {
  for (const hull of HULLS) {
    // proyecto: todo en discontinuo, sin andamios ni salas
    const p = flagshipArt({ hull, rooms: rooms({ lv: 0, pot: 0 }) }, { name: 'Albatros' });
    wellFormed(p, `${hull} proyecto`);
    assert.match(p, />PROYECTO</);
    assert.equal(count(p, /class="fs-ghost"/g), 3, `${hull}: quilla, casco y motores por hacer`);
    assert.doesNotMatch(p, /fs-scaffold|fs-room|fs-esc/);
    // la obra: cada etapa terminada quita una parte en discontinuo; hay andamios
    const ghosts = [];
    for (let lv = 0; lv < 4; lv++) {
      const b = flagshipArt({ hull, rooms: rooms({ lv, pot: 100 }) }, { name: 'Albatros' });
      wellFormed(b, `${hull} etapa ${lv}`);
      assert.match(b, /fs-scaffold/);
      assert.match(b, new RegExp(`EN CONSTRUCCIÓN · ${['QUILLA', 'CASCO', 'MOTORES', 'SISTEMAS'][lv]}<`));
      assert.match(ariaOf(b), /en construcción/);
      ghosts.push(count(b, /class="fs-ghost"/g));
    }
    assert.deepEqual(ghosts, [3, 2, 1, 0], hull);
    // de camino: sola, con su destino
    const t = flagshipArt({ hull, launchedAt: 1, arrivesAt: Date.now() + 864e5, bound: 'canopo', rooms: rooms({ lv: 4, pot: 0 }) },
      { name: 'Albatros', escort: [{ name: 'Ana', card: { hull: 'halcon', scene: 'home' } }] });
    wellFormed(t, `${hull} de camino`);
    assert.match(t, />DE CAMINO A CANOPO</);
    assert.doesNotMatch(t, /fs-esc|ANA/);
    assert.match(ariaOf(t), /de camino a Canopo/);
    assert.match(t, /stroke-opacity="\.18"/);                                     // con estelas
  }
});

test('con destino el Sistema Madre no viaja: espera a la alianza en el astillero, sin estelas', () => {
  for (const hull of HULLS) {
    const w = flagshipArt({ hull, launchedAt: 1, arrivesAt: Date.now() + 864e5, bound: 'madre', rooms: rooms({ lv: 4, pot: 0 }) }, { name: 'Albatros' });
    wellFormed(w, `${hull} esperando`);
    assert.match(w, />EN EL ASTILLERO · ESPERA A LA ALIANZA</);
    assert.doesNotMatch(w, /DE CAMINO|stroke-opacity="\.18"/);
    assert.match(ariaOf(w), /en el astillero del Sistema Madre, esperando a la alianza/);
    assert.doesNotMatch(ariaOf(w), /de camino/);
  }
});

test('cada sala en cada nivel: cada nivel pone una pieza y lo que falta va en discontinuo', () => {
  for (const hull of HULLS) {
    for (const k of FLAG_ROOM_IDS) {
      const max = FLAGSHIP_ROOMS[k].mc.length, ghosts = [];
      for (let lv = 0; lv <= max; lv++) {
        const svg = flagshipArt(here(hull, { [k]: { lv, pot: 0 } }), { name: 'Albatros' });
        wellFormed(svg, `${hull} ${k} ${lv}`);
        assert.match(ariaOf(svg), new RegExp(`${FLAGSHIP_ROOMS[k].name} nivel ${lv}`));
        ghosts.push(count(svg, /class="fs-ghost"/g));
      }
      // menos piezas por hacer a cada nivel
      for (let i = 1; i < ghosts.length; i++) assert.ok(ghosts[i] < ghosts[i - 1], `${hull} ${k}: ${ghosts}`);
    }
    // todo al máximo: nada en discontinuo; todo a 0: las cuatro salas por hacer
    assert.equal(count(flagshipArt(here(hull, all(5))), /class="fs-ghost"/g), 0, hull);
    assert.equal(count(flagshipArt(here(hull, all(0))), /class="fs-room"/g), 4, hull);
  }
});

test('los niveles se leen en puntitos: rellenos los hechos y discontinuos los que faltan', () => {
  const pips = (svg) => [count(svg, /rx="1" fill="#4fd0e8"\/>/g), count(svg, /rx="1" fill="none" stroke="#4fd0e8" stroke-opacity=".5" stroke-dasharray="2 2"\/>/g)];
  assert.deepEqual(pips(flagshipArt(here('lanza', { hangar: { lv: 2, pot: 0 }, nav: { lv: 1, pot: 0 } }))), [3, 16 - 3]);
  assert.deepEqual(pips(flagshipArt(here('cuna', all(5)))), [16, 0]);
});

const card = (hull, scene, extra = {}) => ({ hull, scene, ...extra });
test('la escolta: cada escena en su sitio, y el aria-label lo cuenta', () => {
  for (const hull of HULLS) {
    const escort = [
      { name: 'Ana', card: card('halcon', 'home') },
      { name: 'Luis', card: card('sombra', 'away') },
      { name: 'Sierra', card: card('faro', 'refit', { refit: { from: 'faro', to: 'mula' } }) },
      { name: 'Mara', card: card('arca', 'orbit') },
      { name: 'Leo', card: null },
    ];
    // sin Hangar, quien cambia de casco está en el muelle del Sistema Madre: su sitio, vacío
    let svg = flagshipArt(here(hull), { name: 'Albatros', escort });
    wellFormed(svg, `${hull} escolta`);
    assert.equal(count(svg, /class="fs-esc"/g), 1, hull);
    for (const t of ['ANA<', 'LUIS<tspan fill="#64748b"> · DE MISIÓN', 'SIERRA<tspan fill="#64748b"> · EN EL MUELLE', 'MARA<tspan fill="#64748b"> · EN EL CAPÍTULO', '>LEO<']) assert.ok(svg.includes(t), `${hull}: ${t}`);
    assert.match(ariaOf(svg), /escoltándola, la nave de Ana; fuera, la de Luis, Sierra, Mara y Leo$/);
    // con el Hangar, dentro, con el casco viejo y el nuevo a medias
    svg = flagshipArt(here(hull, { hangar: { lv: 1, pot: 0 } }), { name: 'Albatros', escort });
    wellFormed(svg, `${hull} hangar`);
    assert.equal(count(svg, /class="fs-esc"/g), 2, hull);
    assert.ok(!svg.includes('SIERRA'), hull);
    assert.match(ariaOf(svg), /en el hangar, la de Sierra/);
    // en el salto, todos juntos y más cerca
    const jump = flagshipArt(here(hull), { escort: [{ name: 'Ana', card: card('halcon', 'jump', { to: 'zeta' }) }, { name: 'Luis', card: card('dardo', 'jump', { to: 'zeta' }) }] });
    assert.equal(count(jump, /class="fs-esc"/g), 2);
    assert.match(jump, /translate\(820 72\)/);
  }
});

test('en el salto de la alianza: el túnel en horizontal, «SALTANDO A …» y la escolta en formación cerrada', () => {
  const escort = [{ name: 'Ana', card: card('halcon', 'jump', { to: 'canopo' }) }, { name: 'Luis', card: card('dardo', 'home') }];
  for (const hull of HULLS) {
    const still = flagshipArt(here(hull), { name: 'Albatros', escort });
    const svg = flagshipArt(here(hull), { name: 'Albatros', escort, jump: { to: 'canopo', arrivesAt: Date.now() + 864e5 } });
    wellFormed(svg, `${hull} saltando`);
    assert.match(svg, />SALTANDO A CANOPO</);
    assert.match(svg, /fill="#67e8f9">SALTANDO/);   // cian, como de camino
    // el túnel en horizontal: banda morada de arriba abajo, luz de proa y estelas paralelas hacia la popa
    // (no las rayas de «de camino»), sin núcleo ni punto de fuga
    assert.equal(count(svg, /class="fs-tun"/g), 80, hull);
    assert.doesNotMatch(svg, /fs-fast|fs-far/);   // la profundidad va en la duración de cada estela
    assert.match(svg, /fill="url\(#fsTunG-fs\)"/);
    assert.match(svg, /fill="url\(#fsTunF-fs\)"/);
    assert.doesNotMatch(svg, /fs-jcore/);
    assert.doesNotMatch(svg, /stroke-opacity="\.18"/);
    const start = svg.indexOf('class="fs-tunnel"');
    const tunnel = svg.slice(start, svg.indexOf('\n', start));
    const lanes = [...tunnel.matchAll(/translate\(([\d.]+) ([\d.]+)\) rotate\(([\d.]+)\)/g)].map((m) => [+m[1], +m[2], +m[3]]);
    assert.equal(lanes.length, 80);
    assert.ok(lanes.every(([x, y, a]) => x === TUN_X && y >= TUN_Y - 245 && y <= TUN_Y + 245 && a === 180), `${hull}: paralelas a la popa`);
    assert.equal(TUN_X, FLAG_W, 'nacen en el borde derecho del lienzo');
    // el túnel va detrás de la nave: antes del casco
    assert.ok(svg.indexOf('class="fs-tunnel"') < svg.indexOf('class="fs-glow"'), `${hull}: detrás de la nave`);
    assert.doesNotMatch(still, /fs-tun|fs-far|fsTun/);
    assert.match(ariaOf(svg), /^Nave insignia Albatros, saltando a Canopo: /);
    assert.equal(count(svg, /class="fs-esc"/g), 2);
    // formación cerrada aunque la tarjeta de Luis aún no diga que salta (abrió la app antes de zarpar)
    assert.match(svg, /translate\(820 72\)/);
    assert.match(svg, /translate\(880 456\)/);
    const homeOnly = flagshipArt(here(hull), { escort: [{ name: 'Luis', card: card('dardo', 'home') }], jump: { to: 'canopo' } });
    assert.match(homeOnly, /translate\(820 72\)/);
    // de camino manda lo suyo: el salto de la alianza no cambia el letrero
    const t = flagshipArt({ hull, launchedAt: 1, arrivesAt: Date.now() + 864e5, bound: 'canopo', rooms: rooms({ lv: 4, pot: 0 }) }, { jump: { to: 'zeta' } });
    assert.match(t, />DE CAMINO A CANOPO</);
    assert.doesNotMatch(t, /SALTANDO|fs-tun|fsTun/);
    assert.match(t, /stroke-opacity="\.18"/);   // de camino, sus estelas de siempre
    // dos dibujos en la página: los ids del túnel no se repiten
    const a = flagshipArt(here(hull), { jump: { to: 'canopo' }, id: 'a' }), b = flagshipArt(here(hull), { jump: { to: 'canopo' }, id: 'b' });
    const ids = (x) => [...x.matchAll(/id="(fsTun[^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(ids(a), ['fsTunG-a', 'fsTunF-a', 'fsTunS0-a', 'fsTunS1-a', 'fsTunS2-a']);
    assert.ok(ids(b).every((i) => !ids(a).includes(i)));
    assert.doesNotMatch(a, /url\(#fsTun[GFS]\d?\)/);   // todas las referencias llevan el sufijo
  }
});

// Las estelas del túnel: su altura respecto al eje (0 en el centro, 1 en el borde), dónde empiezan,
// su largo, lo que tardan y en qué punto del recorrido arrancan.
const tunnelStars = (svg) => [...svg.matchAll(/translate\([\d.]+ ([\d.]+)\) rotate\(180\)"[^>]*><rect class="fs-tun" x="(-?[\d.]+)" y="[^"]+" width="([\d.]+)" [^>]*style="animation-duration:([\d.]+)s;animation-delay:-([\d.]+)s"/g)]
  .map(([, y, x, w, d, l]) => ({ off: Math.abs(+y - TUN_Y) / 245, x: +x, len: +w, dur: +d, delay: +l }));
test('las estelas del salto cruzan todo el dibujo a velocidad constante: 1,0 s en el centro y más lentas y cortas hacia los bordes', () => {
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const [, path] = page.match(/@keyframes fs-tun\{from\{transform:translateX\(0\)\}to\{transform:translateX\((\d+)px\)\}\}/) || [];
  assert.ok(path, 'el recorrido es solo un desplazamiento: ni se estiran ni se apagan');
  const stars = tunnelStars(flagshipArt(here('lanza'), { jump: { to: 'canopo' } }));
  assert.equal(stars.length, 80);
  for (const s of stars) {
    assert.ok(Math.abs(s.x + s.len) < 0.01, 'empieza entera fuera del lienzo, pegada al borde derecho');
    assert.ok(+path >= FLAG_W + s.len, `sale entera por la izquierda (${s.len})`);
    assert.ok(s.delay <= s.dur, 'repartidas por el recorrido desde el primer momento');
    // lo que tarda en recorrer el ancho del dibujo: 1,0 s en el eje y 2,5 s en los bordes
    const cross = s.dur * FLAG_W / +path;
    assert.ok(Math.abs(cross - (1 + 1.5 * s.off)) < 0.02, `a ${s.off.toFixed(2)} del eje cruza en ${cross.toFixed(2)} s`);
    // de 90 a 300 de largo en el eje, y menos cuanto más lejos
    const slow = 1 + 1.5 * s.off;
    assert.ok(s.len * slow > 89 && s.len * slow < 301, `largo ${s.len} a ${s.off.toFixed(2)} del eje`);
  }
  // por todo el alto, sin huecos: una estela en cada franja
  const ys = [...flagshipArt(here('lanza'), { jump: { to: 'canopo' } }).matchAll(/translate\([\d.]+ ([\d.]+)\) rotate\(180\)/g)].map((m) => +m[1]).sort((a, b) => a - b);
  assert.ok(ys[0] < 25 && ys.at(-1) > FLAG_H - 25);
  assert.ok(ys.every((y, i) => !i || y - ys[i - 1] < 13), 'sin huecos');
});

test('el planeta del sistema va en la esquina superior izquierda del lienzo, salvo al saltar', () => {
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull), { name: 'Albatros', system: 'canopo' });
    wellFormed(svg, `${hull} con planeta`);
    assert.match(svg, /id="fsPlG-fs"/);
    assert.match(svg, /id="fsPlC-fs"/);
    // detrás de la nave y de su letrero, pegado a la esquina superior izquierda
    assert.ok(svg.indexOf('id="fsPlG-fs"') < svg.indexOf('class="fs-ghost"') || !svg.includes('class="fs-ghost"'));
    assert.match(svg, /<g transform="translate\(70 -217\) scale\(\.62\) rotate\(90 -20 330\)">/);
    const noIds = svg.replace(/id="fsPl[GAC]-fs"/g, '').replace(/url\(#fsPl[GAC]-fs\)/g, '');
    assert.doesNotMatch(noIds, /fsPl/, `${hull}: referencias sin sufijo`);
  }
  // sin sistema (el encargo y el proyecto no lo piden) no hay planeta
  assert.doesNotMatch(flagshipArt(here('lanza')), /fsPl/);
  // saltando no se muestra ningún sistema
  const jump = flagshipArt(here('lanza'), { system: 'canopo', jump: { to: 'canopo' } });
  wellFormed(jump, 'saltando sin planeta');
  assert.doesNotMatch(jump, /fsPl/);
  // cada dibujo lleva sus propias ids, y un sistema desconocido cae al Madre
  const a = flagshipArt(here('lanza'), { system: 'madre', id: 'a' }), b = flagshipArt(here('lanza'), { system: 'madre', id: 'b' });
  assert.match(a, /id="fsPlG-a"/);
  assert.match(b, /id="fsPlG-b"/);
  assert.equal(
    flagshipArt(here('lanza'), { system: 'no-existe', id: 'z' }),
    flagshipArt(here('lanza'), { system: 'madre', id: 'z' }),
  );
});

test('la escolta: como mucho cinco, varias en el hangar y casco desconocido como el Faro', () => {
  const refit = (n) => ({ name: n, card: card('faro', 'refit', { refit: { from: 'faro', to: 'halcon' } }) });
  const svg = flagshipArt(here('portanaves', { hangar: { lv: 5, pot: 0 } }), { escort: ['A', 'B', 'C', 'D', 'E', 'F'].map(refit) });
  wellFormed(svg, 'cinco en el hangar');
  assert.equal(count(svg, /class="fs-esc"/g), 5);
  assert.match(ariaOf(svg), /en el hangar, la de A, B, C, D y E$/);
  const odd = flagshipArt(here('cuna'), { escort: [{ name: 'X', card: card('nave-rara', 'home') }] });
  wellFormed(odd, 'casco raro');
});

test('los textos van escapados y los ids no se repiten con dos dibujos en la página', () => {
  const svg = flagshipArt(here('lanza'), { name: '<b>"Ala"</b>', escort: [{ name: '<i>Ana</i>', card: card('halcon', 'home') }] });
  assert.doesNotMatch(svg, /<b>|<i>/);
  assert.match(ariaOf(svg), /Nave insignia &lt;b&gt;&quot;Ala&quot;&lt;\/b&gt;/);
  const page = HULLS.map((h, i) => flagshipArt(here(h, all(2)), { id: 'n' + i })).join('') + flagshipArt(here('cuna'), { id: 'otra' });
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  // y cada url(#…) apunta a un id del mismo dibujo
  for (const [i, h] of HULLS.entries()) {
    const one = flagshipArt(here(h, all(2)), { id: 'n' + i }), own = new Set([...one.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, ref] of one.matchAll(/url\(#([^)]+)\)/g)) assert.ok(own.has(ref), `${h}: ${ref}`);
  }
});

test('las salas tienen su sitio en el dibujo, y su miniatura en cada nivel', () => {
  for (const hull of HULLS) for (const k of FLAG_ROOM_IDS) {
    const x = roomAnchor(hull, k);
    assert.ok(x > 0 && x < FLAG_W, `${hull} ${k}`);
  }
  for (const k of FLAG_ROOM_IDS) for (let lv = 0; lv <= FLAGSHIP_ROOMS[k].mc.length; lv++) {
    const t = roomThumb(k, lv);
    assert.doesNotMatch(t, /undefined|NaN/, `${k} ${lv}`);
    assert.equal(t.includes('fs-ghost'), lv === 0, `${k} ${lv}`);
    assert.equal(count(t, new RegExp(`fill="#4fd0e8"`, 'g')), lv, `${k} ${lv}: puntitos`);
  }
});

// Cada sala, sola: desde su <g class="fs-room" data-room="…"> hasta la siguiente (el Puente es la última).
const roomOf = (svg, k) => svg.split('class="fs-room"').find((p) => p.startsWith(` data-room="${k}"`)) || '';
const WARM = 'fill="#fcd34d"';
const bigCircles = (s) => [...s.matchAll(/<circle [^>]*\br="([\d.]+)"/g)].filter((m) => +m[1] >= 10).length;
test('la Academia y la Astrometría no se parecen: ventanas cálidas frente a telescopios', () => {
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull, all(5)));
    const aca = roomOf(svg, 'academy'), nav = roomOf(svg, 'nav');
    assert.ok(aca && nav, hull);
    // la Academia es la única sala con luz cálida
    assert.ok(aca.includes(WARM), `${hull}: la Academia sin ventanas cálidas`);
    for (const k of ['hangar', 'nav', 'bridge']) assert.ok(!roomOf(svg, k).includes(WARM), `${hull}: ${k} con luz cálida`);
    // la Astrometría, con telescopios (el parasol y la lente encendida) y el radomo del nivel 5
    assert.equal(count(nav, /class="fs-lens"/g), 2, `${hull}: sin lentes`);
    assert.ok(bigCircles(nav) > 0, `${hull}: sin radomo`);
    // y la Academia no es un círculo (en la Pica, sus anillos se ven de canto)
    assert.equal(bigCircles(aca), 0, `${hull}: la Academia con cúpulas`);
  }
  // las miniaturas: ninguna de las dos es un círculo
  for (const k of ['academy', 'nav']) assert.equal(bigCircles(roomThumb(k, 3)), 0, k);
  assert.ok(roomThumb('academy', 3).includes(WARM));
});

// Las siluetas sólidas del casco y de las salas, como listas de puntos (y=0 es el eje de la nave).
const hullShapes = (svg) => [...svg.matchAll(/<polygon points="([^"]+)" fill="url\(#hullG-fs\)"/g)].map((m) => m[1].split(' ').map((p) => p.split(',').map(Number)));
function inside(poly, x, y) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r;
  }
  return r;
}

test('las toberas salen de la popa: la boca, fuera del casco, y la campana, metida en él en toda su altura', () => {
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull)), shapes = hullShapes(svg);
    // la campana: M boca,arriba … L cuello,arriba V abajo … boca,abajo
    const bells = [...svg.matchAll(/class="fs-bell" d="M([\d.]+) (-?[\d.]+)L[\d.]+ -?[\d.]+L([\d.]+) (-?[\d.]+)V(-?[\d.]+)L[\d.]+ -?[\d.]+L[\d.]+ (-?[\d.]+)Z"/g)].map((m) => m.slice(1).map(Number));
    assert.ok(bells.length >= 3, hull);
    for (const [x, y0, neck, n0, n1, y1] of bells) {
      for (const y of [y0, (y0 + y1) / 2, y1]) assert.ok(!shapes.some((p) => inside(p, x, y)), `${hull}: la boca en ${x},${y} está dentro del casco`);
      for (const y of [n0 + 1, (n0 + n1) / 2, n1 - 1]) assert.ok(shapes.some((p) => inside(p, neck - 1, y)), `${hull}: hueco entre la tobera y la popa en ${neck},${y}`);
    }
  }
});

test('las ventanas quedan dentro del casco, y no hay hasta que se hacen los sistemas', () => {
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull, all(5))), shapes = hullShapes(svg);
    const rows = [...svg.matchAll(/class="fs-win-row" d="([^"]+)"/g)].flatMap((m) => [...m[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((p) => [+p[1], +p[2]]));
    assert.ok(rows.length >= 20, hull);
    for (const [x, y] of rows) assert.ok(shapes.some((p) => inside(p, x, y)), `${hull}: ventana en ${x},${y} fuera del casco`);
    assert.doesNotMatch(flagshipArt({ hull, rooms: rooms({ lv: 3, pot: 50 }) }), /fs-win-row|fs-glow/, `${hull}: luces antes de los sistemas`);
  }
});

test('los letreros de las salas no pisan la nave ni la escolta, tampoco en el salto', () => {
  // el sitio de cada nave de la escolta: su dibujo, sin el nombre
  const R = 44, slots = (svg) => [...svg.matchAll(/class="fs-esc"><ellipse [^>]*\/><g transform="translate\(([\d.]+) ([\d.]+)\)/g)].map((m) => [+m[1], +m[2]]);
  const escort = ['Ana', 'Luis', 'Sierra', 'Mara', 'Leo'].map((name) => ({ name, card: card('halcon', 'home') }));
  for (const hull of HULLS) for (const jump of [null, { to: 'canopo' }]) {
    const svg = flagshipArt(here(hull, all(5)), { escort, jump }), body = hullShapes(svg), esc = slots(svg);
    assert.equal(esc.length, 5);
    for (const k of FLAG_ROOM_IDS) {
      const [, x, y, t] = roomOf(svg, k).match(/<text x="(\d+)" y="(-?\d+)"[^>]*>([^<]+)</), w = t.length * 10.4 / 2;
      for (const px of [+x - w, +x, +x + w]) for (const py of [+y - 10, +y + 10]) {
        assert.ok(!body.some((p) => inside(p, px, py)), `${hull}: ${t} pisa la nave en ${px},${py}`);
        assert.ok(!esc.some(([ex, ey]) => Math.abs(px - ex) < R && Math.abs(py + FLAG_H / 2 - ey) < R), `${hull}: ${t} pisa la escolta`);
      }
    }
  }
});

test('la nave que cambia de casco queda dentro de una bahía construida', () => {
  for (const hull of HULLS) for (const lv of [1, 5]) {
    const svg = flagshipArt(here(hull, { hangar: { lv, pot: 0 } }), { escort: ['A', 'B'].map((name) => ({ name, card: card('faro', 'refit', { refit: { from: 'faro', to: 'mula' } }) })) });
    const solid = roomOf(svg, 'hangar').replace(/<g class="fs-ghost".*?<\/g>/g, '');
    const bays = [...solid.matchAll(/class="fs-bay" x="([\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
    const ships = [...svg.matchAll(/class="fs-esc"><g transform="translate\(([\d.]+) ([\d.]+)\)/g)].map((m) => [+m[1], +m[2] - FLAG_H / 2]);
    assert.equal(ships.length, 2, hull);
    for (const [x, y] of ships) assert.ok(bays.some(([bx, by, w, h]) => x > bx && x < bx + w && y > by && y < by + h), `${hull} nivel ${lv}: nave en ${x},${y} fuera de las bahías`);
  }
});

// Lo que decide si el dibujo va fluido en un móvil: cuántos elementos hay, cuántos se mueven y que
// nada lleve filtros ni desenfoques (docs/plan-nave-insignia.md, «Que vaya ligera»).
test('la nave, ligera: pocos elementos, pocas animaciones y sin filtros', () => {
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull, all(5)), { system: 'canopo', escort: ['A', 'B', 'C', 'D', 'E'].map((name) => ({ name, card: card('arca', 'home') })) });
    assert.doesNotMatch(svg, /<filter|filter=|<mask|mix-blend|<image|<foreignObject/, hull);
    const n = count(svg, /<[a-z]/gi), moving = count(svg, /class="fs-(glow|esc)"/g);
    assert.ok(n < 950, `${hull}: ${n} elementos`);
    assert.ok(moving <= 15, `${hull}: ${moving} animaciones`);
    assert.ok(svg.length < 180 * 1024, `${hull}: ${Math.round(svg.length / 1024)} KB`);
  }
});

test('cada etapa de la obra pone una parte del casco que se ve, también los motores', () => {
  const ADDS = ['', 'quilla', 'casco', 'motores'];
  for (const hull of HULLS) {
    // las piezas de casco ya hechas (las que faltan van en discontinuo y sin el degradado)
    const solid = (lv) => hullShapes(flagshipArt({ hull, rooms: rooms({ lv, pot: 50 }) })).map(String);
    for (let lv = 1; lv <= 3; lv++) {
      const before = new Set(solid(lv - 1));
      assert.ok(solid(lv).some((p) => !before.has(p)), `${hull}: ${ADDS[lv]} no añade casco`);
    }
  }
});

test('baluarte: la popa la ponen los motores', () => {
  const at = (lv) => flagshipArt({ hull: 'cuna', rooms: rooms({ lv, pot: 50 }) });
  const aft = '<polygon points="166,-84 180,-132 ';
  assert.ok(at(2).split('class="fs-ghost"').slice(1).join('').includes(aft));
  assert.ok(!at(3).includes('class="fs-ghost"'));
  assert.match(at(3), new RegExp(aft + '[^"]+" fill="url'));
});

test('cada casco se calcula una vez: el dibujo sale igual, sea cual sea el orden', () => {
  const a = HULLS.map((h) => flagshipArt(here(h, all(5)))), b = HULLS.toReversed().map((h) => flagshipArt(here(h, all(5)))).reverse();
  assert.deepEqual(a, b);
});

test('cada casco cabe en el visor del encargo: ni la proa ni los letreros salen cortados', () => {
  const src = readFileSync(new URL('../public/js/ui/flagship-view.js', import.meta.url), 'utf8');
  const [x, y, w, h] = src.match(/PICK_BOX=\{x:(\d+),y:(\d+),w:(\d+),h:(\d+)\}/).slice(1).map(Number);
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull, all(5)));
    for (const [px, py] of hullShapes(svg).flat()) assert.ok(px >= x && px <= x + w && py + FLAG_H / 2 >= y && py + FLAG_H / 2 <= y + h, `${hull}: casco cortado en ${px},${py}`);
    for (const k of FLAG_ROOM_IDS) {
      const ty = +roomOf(svg, k).match(/<text x="\d+" y="(-?\d+)"/)[1] + FLAG_H / 2;
      assert.ok(ty - 10 >= y && ty + 10 <= y + h, `${hull}: letrero de ${k} cortado`);   // el texto y sus puntitos
    }
  }
});

test('los letreros de las salas no pisan los nombres de la escolta', () => {
  const escort = ['Ana', 'Luis', 'Sierra', 'Mara', 'Leo'].map((name) => ({ name, card: card('halcon', 'home') }));
  for (const hull of HULLS) for (const jump of [null, { to: 'canopo' }]) {
    const svg = flagshipArt(here(hull, all(5)), { escort, jump });
    const names = [...svg.matchAll(/<text x="(\d+)" y="(\d+)"[^>]*fill="#94a3b8">([^<]+)</g)].map(([, x, y, t]) => [+x, +x + t.length * 9.2, +y - 10, +y + 2]);
    assert.equal(names.length, 5);
    for (const k of FLAG_ROOM_IDS) {
      const [, x, y, t] = roomOf(svg, k).match(/<text x="(\d+)" y="(-?\d+)"[^>]*>([^<]+)</), w = t.length * 10.4 / 2, ty = +y + FLAG_H / 2;
      assert.ok(!names.some(([x0, x1, y0, y1]) => +x + w > x0 && +x - w < x1 && ty > y0 && ty - 11 < y1), `${hull}: ${t} pisa un nombre`);
    }
  }
});

test('las bahías del Hangar se abren al vacío, no contra el casco', () => {
  for (const hull of HULLS) {
    const shapes = hullShapes(flagshipArt(here(hull)));
    for (const b of hullParts(hull).bays) {
      const y = b.s < 0 ? b.y - 10 : b.y + b.h + 10;
      for (const x of [b.x + 10, b.x + b.w / 2, b.x + b.w - 10]) assert.ok(!shapes.some((p) => inside(p, x, y)), `${hull}: la bahía de ${b.x},${b.y} se abre contra el casco`);
    }
  }
});

test('la matrícula se pinta con el casco (la Pica no lleva)', () => {
  for (const hull of HULLS) {
    const plate = (lv) => count(flagshipArt({ hull, rooms: rooms({ lv, pot: 50 }) }), />01<\/text>/g);
    assert.deepEqual([plate(1), plate(2)], [0, hull === 'lanza' ? 0 : 1], hull);
  }
});

test('goleta: las velas las ponen los motores, y se encienden con los sistemas', () => {
  const at = (lv) => flagshipArt({ hull: 'goleta', rooms: rooms({ lv, pot: 50 }) });
  const sails = (svg) => count(svg, /fill="url\(#fkSailD?-fs\)"/g);
  assert.deepEqual([0, 1, 2, 3].map((lv) => sails(at(lv))), [0, 0, 0, 6]);
  assert.doesNotMatch(at(3), /stroke="#cffafe" stroke-opacity="\.9"/);
  assert.equal(count(flagshipArt(here('goleta')), /stroke="#cffafe" stroke-opacity="\.9"/g), 6);
});

test('ariete: el escudo solo se enciende con los sistemas, y la Academia llena los huecos entre los depósitos', () => {
  const shield = /M1491 -156C1565 -104 1565 104 1491 156/;
  assert.doesNotMatch(flagshipArt({ hull: 'ariete', rooms: rooms({ lv: 3, pot: 50 }) }), shield);
  assert.match(flagshipArt(here('ariete')), shield);
  // niveles 1 y 2, una pareja de módulos en los vanos; el 3, el módulo del eje
  const mods = (lv) => count(roomOf(flagshipArt(here('ariete', { academy: { lv, pot: 0 } })), 'academy'), /fill="#fcd34d" fill-opacity="\.09"/g);
  assert.deepEqual([0, 1, 2, 3].map(mods), [0, 2, 4, 5]);
});

test('ciudadela: cada nivel del Hangar abre una de sus cuatro bahías, y el quinto enciende los focos', () => {
  const open = (lv) => count(roomOf(flagshipArt(here('ciudadela', { hangar: { lv, pot: 0 } })), 'hangar').replace(/<g class="fs-ghost".*?<\/g>/g, ''), /class="fs-bay"/g);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(open), [0, 1, 2, 3, 4, 4]);
});
