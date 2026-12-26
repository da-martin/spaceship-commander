// La vista de la nave insignia (docs/plan-nave-insignia.md, fase 5): qué parte de la sección ve
// cada uno, los textos de las salas y del chat, los cascos fuera de casa con el Hangar y lo que
// necesita la página (la hoja, la ventana con scroll y dónde va la sección).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FLAGSHIP_BUILD, FLAGSHIP_HULLS, FLAGSHIP_ON, FLAGSHIP_ROOMS, UPDATES } from '../public/js/config.js';
import { FLAG_DISBAND_TXT, FLAG_LEAVE_TXT, FLAG_LV_MAX, canRepick, flagJump, flagLvTotal, flagWhereTxt, leftTxt, flagNameOf, flagNotice, flagSection, roomNext, roomNow } from '../public/js/core/flagship.js';
import { hullsHere } from '../public/js/core/hulls.js';
import { clock, fresh, restore, seed } from './helpers.js';

const T = new Date('2026-12-14T10:00:00').getTime(), H = 36e5;
beforeEach(() => { clock('2026-12-14T10:00:00'); seed(); });
afterEach(restore);

const rooms = (o = {}) => ({ build: { lv: 0, pot: 0 }, hangar: { lv: 0, pot: 0 }, academy: { lv: 0, pot: 0 }, nav: { lv: 0, pot: 0 }, bridge: { lv: 0, pot: 0 }, ...o });
const ship = (o = {}) => ({ hull: 'lanza', name: null, orderedAt: T - 9 * H, launchedAt: null, arrivesAt: null, bound: null, rooms: rooms(), ...o });
// La alianza de la foto: Ana es la fundadora. Sin `flagship`, el servidor no la trae (FLAGSHIP_ON apagado).
const ally = (o = {}) => ({ id: 'a1', name: 'Los Valientes', founderId: 'ana', system: 'madre', members: [{ id: 'ana' }, { id: 'luis' }], ...o });
const src = (path) => readFile(new URL('../public/' + path, import.meta.url), 'utf8');

test('antes del encargo, la sección solo sale al fundador', () => {
  const a = ally({ flagship: null });
  assert.equal(flagSection(a, 'ana', true), 'order');
  assert.equal(flagSection(a, 'luis', true), null);
});

test('la sección no sale sin alianza, con FLAGSHIP_ON apagado ni si el servidor no trae la nave', () => {
  assert.equal(flagSection(null, 'ana', true), null);
  assert.equal(flagSection(ally({ flagship: ship() }), 'ana', false), null);
  assert.equal(flagSection(ally({ flagship: null }), 'ana', false), null);
  assert.equal(flagSection(ally(), 'ana', true), null);   // sin `flagship` en la foto
});

test('después del encargo la ven todos: en obra, de camino y con la alianza', () => {
  const at = (f) => ['ana', 'luis'].map((me) => flagSection(ally({ flagship: f }), me, true));
  assert.deepEqual(at(ship()), ['build', 'build']);
  assert.deepEqual(at(ship({ rooms: rooms({ build: { lv: 3, pot: 900 } }) })), ['build', 'build']);
  assert.deepEqual(at(ship({ launchedAt: T - H, arrivesAt: T + 2 * H, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 } }) })), ['transit', 'transit']);
  // llega a su hora aunque la foto aún diga la hora de llegada
  assert.deepEqual(at(ship({ launchedAt: T - 9 * H, arrivesAt: T - H, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 } }) })), ['here', 'here']);
  assert.deepEqual(at(ship({ launchedAt: T - H, rooms: rooms({ build: { lv: 4, pot: 0 } }) })), ['here', 'here']);
});

test('la selección de nave insignia: solo el fundador, con la nave botada y si le queda la elección', async () => {
  const launched = ship({ launchedAt: T - H, repick: true });
  const can = (f, me = 'ana') => canRepick(ally({ flagship: f }), me);
  assert.equal(can(launched), true);
  assert.equal(can({ ...launched, arrivesAt: T + H, bound: 'canopo' }), true);   // de camino también
  assert.equal(can(launched, 'luis'), false);
  assert.equal(can(ship({ repick: true })), false);                              // en obra
  assert.equal(can(ship({ launchedAt: T - H })), false);                         // ya elegida, o encargada con los seis
  assert.equal(can(null), false);
  assert.equal(canRepick(null, 'ana'), false);
  assert.equal(canRepick(ally({ founderId: undefined, flagship: launched }), undefined), false);
  assert.deepEqual(flagNotice('flag_hull', 'goleta', 'Ana'), { big: true, txt: 'Ana ha cambiado la nave insignia: ahora es de tipo Goleta' });
  // va encima de la nave, y pide confirmación antes de gastar la única elección
  const fv = await src('js/ui/flagship-view.js');
  assert.match(fv, /\(canRepick\(a,me\)\?repickPanel\(a\):''\)\+shipPanel\(a,me,kind\)/);
  assert.match(fv, /k==='repick'\) return openSheet\(\{kind:'repick'/);
  assert.match(fv, /Solo se elige una vez/);
});

test('el salto de la alianza con la nave insignia: solo con ella ya allí y mientras dura', () => {
  const launched = ship({ launchedAt: T - 9 * H, rooms: rooms({ build: { lv: 4, pot: 0 } }) });
  const jump = { id: 't1', from: 'madre', to: 'canopo', departedAt: T - H, arrivesAt: T + 30 * H };
  // la alianza ya tiene como sistema el destino desde que zarpa: la cabecera dice «Saltando a…»
  assert.deepEqual(flagJump(ally({ system: 'canopo', flagship: launched, jump }), T), { to: 'canopo', arrivesAt: T + 30 * H });
  assert.equal(flagJump(ally({ system: 'canopo', flagship: launched, jump: { ...jump, arrivesAt: T } }), T), null);   // ya llegó
  assert.equal(flagJump(ally({ flagship: launched, jump: null }), T), null);
  assert.equal(flagJump(ally({ flagship: launched }), T), null);
  // de camino (lo dice su `bound`), en obra o sin nave: nada
  assert.equal(flagJump(ally({ flagship: { ...launched, arrivesAt: T + 30 * H, bound: 'canopo' }, jump }), T), null);
  assert.equal(flagJump(ally({ flagship: ship(), jump }), T), null);
  assert.equal(flagJump(ally({ flagship: null, jump }), T), null);
  assert.equal(flagJump(ally({ jump }), T), null);
  // la que acaba de llegar (arrivesAt ya pasado) sí salta con la alianza
  assert.equal(flagJump(ally({ flagship: { ...launched, arrivesAt: T - H }, jump }), T).to, 'canopo');
});

test('la cabecera: de camino, saltando con la alianza o en su sistema; la cuenta atrás baja con la hora', () => {
  const launched = ship({ launchedAt: T - 9 * H, rooms: rooms({ build: { lv: 4, pot: 0 } }) });
  const jump = { id: 't1', from: 'madre', to: 'canopo', departedAt: T - H, arrivesAt: T + 30 * H };
  const nb = (s) => s.replace(/\u00a0/g, ' ');
  const a = ally({ system: 'canopo', flagship: launched, jump });
  assert.equal(nb(flagWhereTxt(a, T)), 'Saltando a Canopo · llega en 1 día 6 h');
  assert.equal(nb(flagWhereTxt(a, T + 25 * H)), 'Saltando a Canopo · llega en 5 h');
  assert.equal(nb(flagWhereTxt(a, T + 29.5 * H)), 'Saltando a Canopo · llega en 30 min');
  // al llegar, en el sistema (el de la alianza ya era el destino desde que zarpó)
  assert.equal(flagWhereTxt(a, T + 30 * H), 'En Canopo');
  assert.equal(flagWhereTxt(ally({ flagship: launched }), T), 'En el Sistema Madre');
  // de camino a la alianza: su destino y su llegada, aunque la alianza también salte
  const transit = ally({ system: 'canopo', jump, flagship: { ...launched, arrivesAt: T + 2 * H, bound: 'canopo' } });
  assert.equal(nb(flagWhereTxt(transit, T)), 'De camino a Canopo · llega en 2 h');
  // la alianza salta al Sistema Madre con la nave de camino: la nave no viaja, la espera en el astillero
  const home = ally({ system: 'madre', jump: { ...jump, from: 'umbral', to: 'madre' }, flagship: { ...launched, arrivesAt: T + 30 * H, bound: 'madre' } });
  assert.equal(nb(flagWhereTxt(home, T)), 'En el astillero del Sistema Madre · la alianza llega en 1 día 6 h');
  assert.equal(flagWhereTxt(home, T + 30 * H), 'En el Sistema Madre');
  // sin partirse en dos líneas, y nunca en negativo
  assert.doesNotMatch(leftTxt(30 * H), / /);
  assert.equal(nb(leftTxt(-H)), nb(leftTxt(0)));
});

test('la vista se repinta al llegar un salto, aunque la foto no cambie, y la cuenta atrás baja cada minuto', async () => {
  const view = await src('js/ui/alliance-view.js'), flag = await src('js/ui/flagship-view.js');
  assert.match(view, /setInterval\(tickAlliance,60000\)/);
  assert.match(view, /ui\.phase=allyPhase\(ally\.data\.alliance\)/);           // lo que se pintó
  const tick = view.slice(view.indexOf('function tickAlliance'), view.indexOf('// Entrar en la vista'));
  assert.match(tick, /if\(allyPhase\(ally\.data\.alliance\)!==ui\.phase\) renderAlliance\(\);\s*else paintFlagClock\(\);/);
  assert.match(tick, /uiMode!=='alliance'/);                                         // solo con la vista a la vista
  assert.match(view, /\} else tickAlliance\(\);/);                                    // y al volver a la app
  assert.match(flag, /data-flag-where>\$\{where\}/);
  assert.match(flag, /export function paintFlagClock\(\)\{[^]*?flagWhereTxt\(a\)/);
});

test('el estado vacío no rompe: sin filas, el nombre por defecto y el nivel total a 0', () => {
  const f = ship({ rooms: {} });
  assert.equal(flagSection(ally({ flagship: f }), 'luis', true), 'build');
  assert.equal(flagNameOf(f, 'Los Valientes'), 'Insignia de Los Valientes');
  assert.equal(flagNameOf(ship({ name: 'Albatros' }), 'Los Valientes'), 'Albatros');
  assert.equal(flagNameOf(null, ''), 'Insignia de la alianza');
  assert.equal(flagLvTotal(f), 0);
  assert.equal(flagLvTotal(null), 0);
  assert.equal(FLAG_LV_MAX, 16);
  assert.equal(flagLvTotal(ship({ rooms: rooms({ hangar: { lv: 2 }, academy: { lv: 1 }, nav: { lv: 9 }, bridge: { lv: 1 } }) })), 9);
});

test('cada sala dice lo que hace a su nivel y lo que hará al siguiente', () => {
  for (const [k, R] of Object.entries(FLAGSHIP_ROOMS)) {
    assert.match(roomNow(k, 0), /^Sin construir/, k);
    for (let lv = 1; lv <= R.mc.length; lv++) assert.doesNotMatch(roomNow(k, lv), /undefined|NaN/, `${k} ${lv}`);
    for (let lv = 0; lv < R.mc.length; lv++) assert.match(roomNext(k, lv), new RegExp(`^Nivel ${lv + 1}: `), `${k} ${lv}`);
    assert.equal(roomNext(k, R.mc.length), null, `${k} al máximo`);
  }
  // los números salen de la tabla
  assert.match(roomNow('hangar', 3), /30 % menos de tiempo/);
  assert.match(roomNext('hangar', 0), /cascos en cualquier sistema/);
  assert.match(roomNow('academy', 2), /\+2 XP/);
  assert.match(roomNow('nav', 3), /15 % menos; sumado a los navegantes, hasta un 40 %/);
  assert.match(roomNow('nav', 5), /25 % menos; sumado a los navegantes, hasta un 40 %/);
  assert.match(roomNow('bridge', 3), /holograma/);
});

// Aquerón es secreto: ningún texto de la nave insignia lo nombra, ni siquiera el Hangar,
// que sí funciona allí.
test('los textos de la nave insignia no nombran Aquerón', async () => {
  const txts = [FLAG_LEAVE_TXT, FLAG_DISBAND_TXT];
  for (const [k, R] of Object.entries(FLAGSHIP_ROOMS)) {
    for (let lv = 0; lv <= R.mc.length; lv++) txts.push(roomNow(k, lv), roomNext(k, lv) || '');
  }
  for (const [kind, body] of [['flag_order', 'portanaves'], ['flag_level', '{"r":"hangar","l":1}'], ['flag_launch', '{"s":"madre","a":1}'], ['flag_arrive', '{"s":"canopo"}'], ['flag_name', 'X']]) {
    txts.push(flagNotice(kind, body, 'Ana').txt);
  }
  for (const t of txts) assert.doesNotMatch(t, /aquer/i, t);
  assert.doesNotMatch(await readFile(new URL('../public/js/ui/flagship-view.js', import.meta.url), 'utf8'), /aquer/i);
});

test('la sala de los saltos se llama Astrometría (Navegación es la de los tripulantes)', async () => {
  assert.equal(FLAGSHIP_ROOMS.nav.name, 'Astrometría');
  assert.equal(flagNotice('flag_level', '{"r":"nav","l":2}').txt, 'La nave insignia estrena la Astrometría, nivel 2');
  const ally = await readFile(new URL('../public/js/ui/alliance-view.js', import.meta.url), 'utf8');
  assert.match(ally, /la Astrometría de la nave insignia/);
  assert.doesNotMatch(ally, /sala de Navegación/);
});

test('los avisos del chat: encargo, etapas, salas, botadura, llegada y nombre', () => {
  assert.deepEqual(flagNotice('flag_order', 'portanaves', 'Ana'), { big: true, txt: 'Ana ha firmado el contrato de construcción de una nave insignia de tipo Albatros' });
  assert.equal(flagNotice('flag_level', '{"r":"build","l":2}').txt, 'La nave insignia ya tiene casco');
  assert.equal(flagNotice('flag_level', '{"r":"hangar","l":2}').txt, 'La nave insignia estrena el Hangar, nivel 2');
  // el Puente dice qué estrena y lleva un botón para verlo
  assert.deepEqual(flagNotice('flag_level', '{"r":"bridge","l":2}'), { big: true, go: 'bridge', txt: 'La nave insignia estrena el Puente, nivel 2: una pared de pantallas con la flota' });
  assert.match(flagNotice('flag_level', '{"r":"bridge","l":3}').txt, /nivel 3: un holograma de la nave insignia$/);
  assert.equal(flagNotice('flag_level', '{"r":"hangar","l":2}').go, undefined);
  assert.equal(flagNotice('flag_launch', '{"s":"madre","a":null}').txt, 'La nave insignia ha salido del astillero del Sistema Madre');
  assert.equal(flagNotice('flag_launch', '{"s":"canopo","a":123}').txt, 'La nave insignia ha salido del astillero del Sistema Madre rumbo a Canopo');
  assert.match(flagNotice('flag_arrive', '{"s":"canopo"}').txt, /ha llegado a la alianza, en Canopo$/);
  // botada con la alianza saltando hacia el Sistema Madre: la espera allí, no va «rumbo al Sistema Madre»
  assert.equal(flagNotice('flag_launch', '{"s":"madre","a":123}').txt, 'La nave insignia ha salido del astillero del Sistema Madre y espera a la alianza');
  assert.equal(flagNotice('flag_arrive', '{"s":"madre"}').txt, 'La alianza ha llegado al Sistema Madre, donde la esperaba la nave insignia');
  assert.deepEqual(flagNotice('flag_name', 'Albatros', 'Ana'), { big: false, txt: 'Ana ha rebautizado la nave insignia: «Albatros»' });
  assert.match(flagNotice('flag_name', '', 'Ana').txt, /su nombre de siempre/);
  // lo que no es suyo, o viene roto, no rompe
  assert.equal(flagNotice('trip_sail', 'canopo'), null);
  assert.equal(flagNotice('text', 'hola'), null);
  for (const k of ['flag_level', 'flag_launch', 'flag_arrive']) assert.doesNotMatch(flagNotice(k, '{roto').txt, /undefined|NaN/, k);
  assert.match(flagNotice('flag_order', 'x', null).txt, /^Alguien .* desconocido$/);
  for (const h of Object.keys(FLAGSHIP_HULLS)) assert.match(flagNotice('flag_order', h, 'Ana').txt, new RegExp(`de tipo ${FLAGSHIP_HULLS[h].name}$`));
});

test('los cascos salen fuera de casa solo con el Hangar, ya botada y con la alianza', () => {
  const s = fresh();
  assert.equal(hullsHere(), true);                      // en el Sistema Madre, siempre
  for (const sys of ['canopo', 'aqueron']) {
    s.ship.system = sys;
    s.ship.flag = null;
    assert.equal(hullsHere(), false, `${sys} sin nave insignia`);
    s.ship.flag = { built: true, arrivesAt: null, lv: { hangar: 0, academy: 3, nav: 3, bridge: 3 } };
    assert.equal(hullsHere(), false, `${sys} sin Hangar`);
    s.ship.flag.lv.hangar = 1;
    assert.equal(hullsHere(), true, `${sys} con Hangar`);
    s.ship.flag.arrivesAt = T + H;
    assert.equal(hullsHere(), false, `${sys}: de camino aún no`);
    assert.equal(hullsHere(T + 2 * H), true, `${sys}: al llegar, sí`);
    s.ship.flag = { built: false, arrivesAt: null, lv: { hangar: 1, academy: 0, nav: 0, bridge: 0 } };
    assert.equal(hullsHere(), false, `${sys}: sin botar no`);
  }
});

test('la página: la hoja, la ventana con scroll, la sección en su sitio y los avisos de salir', async () => {
  const html = await src('index.html');
  for (const id of ['flagSheet', 'fgLabel', 'fgTitle', 'fgBody', 'fgClose', 'yardMods']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /\.fs-win\{[^}]*touch-action:pan-x pan-y/);
  // las estelas del salto: velocidad constante y, con «reducir movimiento», quietas donde les toca
  // (en pausa y no con animation:none, que las dejaría a todas fuera del dibujo)
  assert.match(html, /\.fs-tun\{animation:fs-tun [\d.]+s linear infinite\}/);
  assert.match(html, /prefers-reduced-motion:reduce\)\{\.fs-esc,\.fs-glow\{animation:none\}\.fs-tun\{animation-play-state:paused\}\}/);
  assert.doesNotMatch(html, /fs-fast|fs-far|fs-tun-/);
  const view = await src('js/ui/alliance-view.js');
  // en su pestaña, Insignia, entre Miembros y Rumbo (la historia y los viajes)
  const panel = view.slice(view.indexOf('function alliancePanel'), view.indexOf('/* ---------- notificaciones push'));
  const at = (s) => { const i = panel.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('membersHead(a,me,ui.manage)') < at('flagPanel(a,me)') && at('flagPanel(a,me)') < at('storyPanel(a)'));
  assert.match(panel, /FLAG_LEAVE_TXT/);
  assert.match(panel, /FLAG_DISBAND_TXT/);
  assert.match(FLAG_LEAVE_TXT, /se queda con la alianza\. Dejarás de tener sus ventajas/);
  assert.match(FLAG_DISBAND_TXT, /desaparece/);
  // el chat pinta los avisos de la nave y, al verlos, vuelve a pedir la foto
  const chat = await src('js/ui/alliance-chat.js');
  assert.match(chat, /flagNotice\(m\.kind,m\.body,m\.name\)/);
  assert.match(chat, /\(trip\|chapter\|story\|flag\)_/);
});

// Fase 7: encendida en el juego y en el Worker a la vez (si no, la sección no sale o sus rutas dan 404),
// y la novedad que lo cuenta.
test('encendida: el juego y el Worker a la par, y la novedad en la bitácora', async () => {
  assert.equal(FLAGSHIP_ON, true);
  const wr = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.match(wr, /"FLAGSHIP_ON": "1"/);
  assert.match(wr, /"TRAVEL_ON": "1"/);   // la necesita
  const u = UPDATES.find((x) => x.id === 'flagship-2026-12');
  assert.ok(u, 'falta la novedad');
  assert.equal(u.kind, 'flagship');
  const txt = u.lines.join(' ');
  assert.match(txt, /fundador/);
  // los cascos que llegaron después salen en su propia novedad: la primera ya se vio y no se repite
  const every = UPDATES.filter((x) => x.kind === 'flagship').flatMap((x) => x.lines).join(' ');
  for (const h of Object.values(FLAGSHIP_HULLS)) assert.ok(every.includes(h.name), h.name);
  // la de los tres nuevos cuenta también que las naves de antes se pueden cambiar una vez
  assert.match(UPDATES.find((x) => x.id === 'flagship-hulls-2026-12').lines.join(' '), /el fundador puede cambiarla una sola vez, gratis/);
  for (const R of Object.values(FLAGSHIP_ROOMS)) assert.ok(txt.includes(R.the), R.the);
  assert.ok(txt.includes(`${FLAGSHIP_BUILD.reduce((n, x) => n + x.mc, 0).toLocaleString('es-ES', { useGrouping: 'always' })} ¢`));
  assert.match(txt, /oficial de enlace/);
  // lo que sobra de una etapa se devuelve; lo aportado, no (lo dice el contrato): que no choquen
  assert.match(txt, /si pones más de lo que falta, se te devuelve el resto/);
  assert.doesNotMatch(txt, /lo que sobra se devuelve/);
  assert.doesNotMatch(txt, /aquer|undefined|NaN/i);
});

// El encargo del fundador: un solo visor con una pestaña por casco, y la firma como un contrato.
test('el encargo: pestañas de casco, un solo visor y el contrato de construcción', async () => {
  const fv = await src('js/ui/flagship-view.js');
  assert.match(fv, /data-flag="pick"/);
  // los nombres de los cascos; el código de cada uno no cambia
  assert.deepEqual(Object.fromEntries(Object.entries(FLAGSHIP_HULLS).map(([k, h]) => [k, h.name])), { cuna: 'Baluarte', lanza: 'Pica', portanaves: 'Albatros', goleta: 'Goleta', ariete: 'Ariete', ciudadela: 'Ciudadela' });
  assert.match(fv, /cuna:'Una fortaleza con la proa partida en dos/);
  // cada casco, con su línea: sin ella el encargo diría «undefined»
  const lines = fv.slice(fv.indexOf('const HULL_LINE={'), fv.indexOf('const INTRO_BUILD'));
  for (const k of Object.keys(FLAGSHIP_HULLS)) assert.match(lines, new RegExp(`^  ${k}:'.{40,}\\.',$`, 'm'), k);
  assert.match(fv, /aria-pressed/);
  assert.match(fv, /win\('pick',pickArt\(h\),\{pick:true\}\)/);
  assert.match(fv, /Firmar el contrato de construcción<\/span><span[^>]*>nave insignia · tipo \$\{name\}/);
  assert.match(fv, /todos dan lo mismo, solo cambia cómo se ve\. No se puede cambiar después/);
  assert.match(fv, /title\.textContent='Contrato de construcción'/);
  for (const s of ['Encarga', 'Objeto', 'Obra', 'Condiciones']) assert.match(fv, new RegExp(`row\\('${s}'`), s);
  assert.match(fv, /que la fundó/);
  assert.match(fv, /Contrato firmado ✓/);
  assert.doesNotMatch(fv, /fs-sm|Encargar la/);
  const html = await src('index.html');
  assert.match(html, /\.fs-win\.fs-pick\{aspect-ratio:auto;height:220px\}/);
  assert.match(html, /min-width:640px\)\{\.fs-win\.fs-pick\{height:auto;overflow-x:hidden\}/);
  assert.doesNotMatch(html, /\.fs-sm/);
});

// El planeta de la esquina: el sistema de la nave en obra, de camino o con la alianza; nunca
// antes del encargo (el encargo no lo pide) ni mientras la alianza salta.
test('la vista pasa al dibujo el sistema que toca, sin planeta en el encargo ni en el salto', async () => {
  const fv = await src('js/ui/flagship-view.js');
  // en obra: el astillero del Sistema Madre
  assert.match(fv, /flagshipArt\(f,\{name,id:'fv',system:HOME\}\)/);
  // botada: el destino de camino o el sistema de la alianza; saltando, ninguno
  assert.match(fv, /const system=jump\?null:transit\?f\.bound:a\.system;/);
  assert.match(fv, /flagshipArt\(f,\{name,escort:transit\?\[\]:escortOf\(a,me\),jump,system,id:'fv'\}\)/);
  // antes del encargo no se pasa sistema
  const pick = fv.slice(fv.indexOf('const pickArt'), fv.indexOf('const buildTotal'));
  assert.match(pick, /flagshipArt\(/);
  assert.doesNotMatch(pick, /system/);
});

// El dibujo va solo, sin placa superpuesta: el nombre, el sistema y el nivel ya están en la cabecera.
test('el dibujo no lleva placa superpuesta y el estado de la obra sigue en la cabecera', async () => {
  const fv = await src('js/ui/flagship-view.js');
  assert.doesNotMatch(fv, /const plate=/);
  assert.doesNotMatch(fv, /\bplate:/);
  assert.match(fv, /function win\(key,svg,\{pick=false\}=\{\}\)/);
  assert.match(fv, /\$\{hint\}\s*<\/div>`;/);
  assert.match(fv, /win\('ship',flagshipArt\(f,\{name,id:'fv',system:HOME\}\)\)/);
  assert.match(fv, /win\('ship',flagshipArt\(f,\{name,escort:transit\?\[\]:escortOf\(a,me\),jump,system,id:'fv'\}\)\)/);
  assert.match(fv, /st\.kind==='project'\?'Proyecto':'En construcción'/);
});

// Aportar: el saldo va en su propio bloque, grande y en ámbar, para decidir cuánto poner sin buscarlo.
test('Aportar: el saldo del jugador destaca en un bloque propio sobre las cantidades', async () => {
  const fv = await src('js/ui/flagship-view.js');
  const from = fv.indexOf("s.kind==='give'"), give = fv.slice(from, fv.indexOf("s.kind==='liaison'", from));
  assert.match(give, /<span[^>]*data-fg-wallet[^>]*>\$\{mcTxt\(state\.wallet\.mc\)\}<\/span>/);
  assert.match(give, /Tu saldo/);
  assert.match(give, /text-xl[^"]*font-bold|font-bold[^"]*text-xl/);
  assert.ok(give.indexOf('data-fg-wallet') < give.indexOf('data-fg-mc'), 'el saldo va antes que las cantidades');
});
