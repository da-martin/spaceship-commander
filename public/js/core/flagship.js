/* La nave insignia de la alianza en la partida (docs/plan-nave-insignia.md, fase 2).
 *
 * La alianza vive en el servidor, pero los efectos de las salas tienen que funcionar sin
 * conexión. Por eso la partida guarda una copia (state.ship.flag, normFlag en store.js) que se
 * pone al día con cada foto de la alianza (adoptFlag). Los efectos solo leen la copia, y solo
 * cuentan con la nave botada y ya con la alianza: si va de camino, desde su hora de llegada,
 * aunque no haya conexión en ese momento.
 *
 * Aportar es como reparar la nave de un aliado (core/allyrepair.js): pagas en tu partida, el
 * servidor acepta como mucho lo que falta y la partida devuelve el resto. */
import { FLAGSHIP_BUILD, FLAGSHIP_GIVE, FLAGSHIP_HULLS, FLAGSHIP_JUMP_MAX, FLAGSHIP_ROOMS } from '../config.js';
import { spend, unspend } from './books.js';
import { noteFlag } from './cantina.js';
import { logShip } from './log.js';
import { addW, subW } from './rewards.js';
import { state } from '../store.js';
import { HOME, SYSTEMS, durTxt, routeOf, sysOf, sysPrep } from '../systems.js';

export const FLAG_ROOMS = Object.keys(FLAGSHIP_ROOMS);

// El coste del paso `lv` (0: el primero) de la obra ('build') o de una sala; null al máximo.
export const flagCost = (room, lv) => (room === 'build' ? FLAGSHIP_BUILD[lv]?.mc : FLAGSHIP_ROOMS[room]?.mc[lv]) ?? null;

// ¿Botada y ya con la alianza? `now`: la hora a la que se mira.
export function flagBuilt(now = Date.now()) {
  const f = state.ship.flag;
  return !!f?.built && !(f.arrivesAt > now);
}
// El nivel de una sala que cuenta para sus efectos: 0 sin botar o de camino.
export const flagLv = (room, now) => (flagBuilt(now) ? state.ship.flag.lv[room] || 0 : 0);
/* ---------- los efectos (fase 3) ---------- */
// Hangar: el recorte del tiempo en el muelle orbital (0,1 por nivel).
export const hangarCut = (now) => FLAGSHIP_ROOMS.hangar.cut * flagLv('hangar', now);
// Unas horas en el muelle con el Hangar: redondeadas al minuto, sin mínimo propio (los mínimos los pone quien llama).
export function hangarHours(h, now) {
  const cut = hangarCut(now);
  return cut > 0 ? Math.round(h * (1 - cut) * 60) / 60 : h;
}
// Con el Hangar a nivel 1, los cascos se cambian fuera del Sistema Madre: en el hangar de la
// nave insignia, donde esté la alianza, también en un sistema sin puerto.
export const hangarAway = (now) => state.ship.system !== HOME && flagLv('hangar', now) >= 1;
// Academia: la XP de más para cada tripulante con contrato al completar una misión.
export const academyXp = (now) => FLAGSHIP_ROOMS.academy.xp[flagLv('academy', now) - 1] || 0;
// Astrometría: el nivel que recorta los saltos de la alianza (core/travel.js, navCut).
export const navFlagLv = (now) => flagLv('nav', now);

// Lo que lleva invertido la nave según la copia: la obra, si está botada, y los niveles de las salas.
export function flagTotal() {
  const f = state.ship.flag;
  if (!f) return 0;
  const sum = (a, n) => a.slice(0, n).reduce((x, y) => x + y, 0);
  return (f.built ? sum(FLAGSHIP_BUILD.map((b) => b.mc), FLAGSHIP_BUILD.length) : 0)
    + FLAG_ROOMS.reduce((t, k) => t + sum(FLAGSHIP_ROOMS[k].mc, f.lv[k]), 0);
}

// La copia que guarda la partida a partir de la nave de la foto (`alliance.flagship`).
export function flagFrom(f) {
  if (!f) return null;
  return {
    built: f.launchedAt != null,
    arrivesAt: f.arrivesAt > 0 ? f.arrivesAt : null,
    lv: Object.fromEntries(FLAG_ROOMS.map((k) => [k, Math.max(0, Math.min(FLAGSHIP_ROOMS[k].mc.length, Math.floor(+f.rooms?.[k]?.lv || 0)))])),
  };
}

// Pone al día la copia con la foto de la alianza (`data`: {alliance, …}). Sin alianza, o sin
// nave en la foto, la copia se borra. Lo nuevo desde la última copia va a la bitácora: la
// botadura y la primera vez de cada sala como informe; los demás niveles, como entrada normal.
// Quien acaba de entrar en la alianza (o de encargarla) no recibe nada de lo de antes.
// Devuelve true si la copia cambió. Quien llama guarda.
export function adoptFlag(data) {
  if (!data) return false;
  const f = data.alliance?.flagship ?? null, prev = state.ship.flag, next = flagFrom(f);
  if (JSON.stringify(prev) === JSON.stringify(next)) return false;
  state.ship.flag = next;
  if (prev && next) {
    if (!prev.built && next.built) {
      noteFlag();   // en la cantina se comentará
      const to = f.bound && next.arrivesAt ? sysOf(f.bound) : null;
      logShip({ kind: 'flagship', tone: 'win', big: true, title: 'La nave insignia ha salido del astillero',
        lines: [flagWaits(f) ? 'Sale del astillero y espera en el Sistema Madre a que llegue la alianza.'
          : to ? `Sale del astillero del Sistema Madre rumbo ${sysPrep(to, 'a')}, donde está la alianza.` : 'Sale del astillero del Sistema Madre y ya está con la alianza.',
          'Ya se pueden construir sus salas.'] });
    }
    for (const k of FLAG_ROOMS) {
      const a = prev.lv[k], b = next.lv[k], r = FLAGSHIP_ROOMS[k];
      if (b <= a) continue;
      logShip(a === 0
        ? { kind: 'flagship', tone: 'win', big: true, title: `La nave insignia estrena ${r.the}`, lines: [`${r.name}, nivel ${b}.`] }
        : { kind: 'flagship', tone: 'win', title: `La nave insignia estrena ${r.the}, nivel ${b}` });
    }
  }
  return true;
}

// Lo que falta para el paso siguiente de la obra o de una sala de la nave de la foto; null al máximo.
export function flagMissing(f, room) {
  const r = f?.rooms?.[room];
  if (!r) return null;
  const cost = flagCost(room, r.lv);
  return cost == null ? null : cost - r.pot;
}
// Las opciones del botón Aportar: FLAGSHIP_GIVE que no llegan a lo que falta y, la última, lo
// que falta. {mc, all, ok}; `ok`: si te llega el dinero. [] al máximo.
export function giveOpts(missing) {
  if (!(missing > 0)) return [];
  const out = FLAGSHIP_GIVE.filter((mc) => mc < missing).map((mc) => ({ mc }));
  out.push({ mc: missing, all: true });
  return out.map((o) => ({ ...o, ok: state.wallet.mc >= o.mc }));
}

// Pagar `mc` antes de enviarlo. Devuelve los ¢ cobrados, o null si no llega.
export function payGive(mc) {
  if (!(Number.isInteger(mc) && mc >= 1) || state.wallet.mc < mc) return null;
  subW('mc', mc); spend(mc, 'flagship');
  return mc;
}
// El servidor aceptó `got` de los `mc` pagados (0 si falló): se devuelve el resto y se suma lo
// aportado a tu cuenta. Devuelve lo aceptado.
export function settleGive(mc, got) {
  got = Math.max(0, Math.min(mc, Math.floor(+got || 0)));
  const back = mc - got;
  if (back > 0) { addW('mc', back); unspend(back, 'flagship'); }
  state.cmd.stats.flagGiven += got;
  return got;
}

/* ---------- lo que enseña la vista (fase 5) ---------- */
// Qué parte de la sección ve quien mira (`me`, su id) con la alianza `a` de la foto:
// - null: nada. Sin la función (`on`), sin alianza, sin nave en la foto (el servidor no la
//   trae) o, antes del encargo, si no eres el fundador: los demás no ven ni un aviso.
// - 'order': el fundador elige el casco y la encarga.
// - 'build': en obra; 'transit': botada y de camino; 'here': con la alianza.
export function flagSection(a, me, on, now = Date.now()) {
  if (!on || !a || a.flagship === undefined) return null;
  const f = a.flagship;
  if (!f) return a.founderId === me ? 'order' : null;
  if (f.launchedAt == null) return 'build';
  return f.arrivesAt > now ? 'transit' : 'here';
}
// ¿Puede `me` cambiar el casco? Solo el fundador, con la nave botada y si el servidor dice que aún le
// queda la elección (`repick`: las encargadas cuando solo había tres cascos). Es gratis y una sola vez.
export const canRepick = (a, me) => !!me && a?.founderId === me && a.flagship?.repick === true && a.flagship.launchedAt != null;
// Botada, aún sin la alianza y con destino el Sistema Madre: no viaja, espera en el astillero a
// que llegue la alianza. Pasa si la alianza salta al Sistema Madre con la nave de camino (sail le
// cambia el rumbo) o si la bota mientras salta hacia allí (flagArrival, src/alliance.js).
export const flagWaits = (f, now = Date.now()) => f?.launchedAt != null && f.arrivesAt > now && f.bound === HOME;
// El salto de la alianza en curso, con la nave insignia ya con ella: la vista lo dice en la cabecera
// («Saltando a Canopo · llega en …») y el dibujo lleva estelas. Si va de camino, ya lo dice su
// `bound` (sail la lleva con la alianza). null si no hay salto, ya llegó o la nave no está con ella.
export function flagJump(a, now = Date.now()) {
  const f = a?.flagship, j = a?.jump;
  if (!f || f.launchedAt == null || f.arrivesAt > now) return null;
  return j && typeof j.to === 'string' && Number.isFinite(j.arrivesAt) && j.arrivesAt > now ? { to: j.to, arrivesAt: j.arrivesAt } : null;
}
// Lo que falta para llegar: «2 días 6 h», «5 h 20 min», sin partirse en dos líneas.
export function leftTxt(ms) {
  const h = Math.max(0, Math.ceil(ms / 36e5)), d = Math.floor(h / 24), r = h % 24;
  return (h < 24 ? durTxt(ms) : `${d} ${d === 1 ? 'día' : 'días'}${r ? ` ${r} h` : ''}`).replace(/ /g, '\u00a0');
}
// Dónde está la nave insignia ya botada, para la cabecera de su sección (texto sin escapar): de
// camino a la alianza, esperándola en el astillero, saltando con ella o en su sistema. La vista lo vuelve a pedir cada minuto,
// para que la cuenta atrás baje mientras se mira (ui/alliance-view.js, tickAlliance).
export function flagWhereTxt(a, now = Date.now()) {
  const f = a.flagship, j = flagJump(a, now);
  if (flagWaits(f, now)) return `En el astillero del Sistema Madre · la alianza llega en ${leftTxt(f.arrivesAt - now)}`;
  if (f.arrivesAt > now) return `De camino ${sysPrep(sysOf(f.bound), 'a')} · llega en ${leftTxt(f.arrivesAt - now)}`;
  if (j) return `Saltando ${sysPrep(sysOf(j.to), 'a')} · llega en ${leftTxt(j.arrivesAt - now)}`;
  const t = sysPrep(sysOf(a.system), 'en');
  return t[0].toUpperCase() + t.slice(1);
}
// El nombre que se enseña: el que le puso el fundador o «Insignia de» y el de la alianza.
export const flagNameOf = (f, allianceName) => f?.name || `Insignia de ${allianceName || 'la alianza'}`;
// El nivel total de las salas, de FLAG_LV_MAX: «Nv. total 5/16».
export const FLAG_LV_MAX = FLAG_ROOMS.reduce((n, k) => n + FLAGSHIP_ROOMS[k].mc.length, 0);
export const flagLvTotal = (f) => FLAG_ROOMS.reduce((n, k) => n + Math.max(0, Math.min(FLAGSHIP_ROOMS[k].mc.length, Math.floor(+f?.rooms?.[k]?.lv || 0))), 0);

/* ---------- el Puente: solo exhibición (ui/bridge-art.js lo dibuja) ---------- */
// ¿Ha terminado la alianza la historia de este sistema?
export function storyDone(a, s) {
  const total = Math.max(s.story?.length || 0, s.finale || 0);
  return !!total && (a.story?.[s.id] || 0) >= total;
}
// La mesa de mapas: los sistemas alrededor del Sistema Madre, con su ruta conocida (`known`), su
// historia completada (`done`) y dónde está la alianza (`here`; `home`, en el Sistema Madre). En
// pleno salto no está en ninguno: `jump` es el sistema de la ruta que recorre. Uno oculto solo
// sale si la alianza ya ha estado en él.
export function bridgeMap(a, now = Date.now()) {
  const j = a.jump, on = !!j && j.arrivesAt > now && Object.hasOwn(SYSTEMS, j.to ?? '') && Object.hasOwn(SYSTEMS, j.from ?? '');
  const at = on ? null : a.system, jump = on ? routeOf(j.from, j.to) : null, routes = a.routes || [];
  const nodes = Object.values(SYSTEMS).filter((s) => s.id !== HOME)
    .map((s) => ({ id: s.id, name: s.name, known: routes.includes(s.id), done: storyDone(a, s), here: at === s.id }))
    .filter((n) => !SYSTEMS[n.id].hidden || n.known || n.done || n.here || jump === n.id || a.story?.[n.id] > 0);
  return { home: at === HOME, jump, nodes };
}
// La pared de pantallas: tu nave y las de quienes llevan más tiempo (`list` ya viene por orden de
// llegada). Las demás salen en la lista de debajo.
export const BRIDGE_SCREENS = 6;
export const bridgeWall = (list, me) => [...list.filter((m) => m.id === me), ...list.filter((m) => m.id !== me)].slice(0, BRIDGE_SCREENS);
// ¿Hay algo que estrenar? `seen`: el último Puente que viste ({id: la alianza, lv}), o null.
export const bridgeFresh = (seen, allianceId, lv) => lv > 0 && !(seen?.id === allianceId && seen.lv >= lv);

// Lo que hace cada sala a un nivel, para sus tarjetas. El Puente solo cambia lo que se ve dentro.
const BRIDGE_NEW = ['una mesa de mapas', 'una pared de pantallas con la flota', 'un holograma de la nave insignia'];
const BRIDGE_NOW = ['Una mesa de mapas con vuestras rutas, y la historia, la flota y la nave de la alianza.',
  'La mesa de mapas y una pared de pantallas con la flota: qué hace cada nave y cómo está.',
  'La mesa de mapas, la pared de pantallas y un holograma de la nave insignia con sus salas.'];
const pct = (x) => Math.round(x * 100);
export function roomNow(room, lv) {
  const R = FLAGSHIP_ROOMS[room];
  if (!R) return '';
  if (!lv) return room === 'hangar' ? 'Sin construir: los cascos solo se cambian en el Sistema Madre.' : 'Sin construir.';
  if (room === 'hangar') return `Cascos en cualquier sistema donde esté la alianza, con un ${pct(R.cut * lv)} % menos de tiempo en el muelle.`;
  if (room === 'academy') return `+${R.xp[lv - 1]} XP a cada tripulante con contrato por misión completa.`;
  if (room === 'nav') return `Los saltos de la alianza duran un ${pct(R.jump[lv - 1])} % menos; sumado a los navegantes, hasta un ${pct(FLAGSHIP_JUMP_MAX)} %.`;
  return BRIDGE_NOW[lv - 1];
}
// El nivel siguiente, en una línea; null al máximo.
export function roomNext(room, lv) {
  const R = FLAGSHIP_ROOMS[room];
  if (!R || lv >= R.mc.length) return null;
  const n = lv + 1;
  const what = room === 'hangar' ? (n === 1 ? `cascos en cualquier sistema y un ${pct(R.cut)} % menos de tiempo en el muelle` : `un ${pct(R.cut * n)} % menos de tiempo en el muelle`)
    : room === 'academy' ? `+${R.xp[n - 1]} XP por misión completa`
    : room === 'nav' ? `saltos un ${pct(R.jump[n - 1])} % más cortos`
    : BRIDGE_NEW[n - 1];
  return `Nivel ${n}: ${what}.`;
}

// Los avisos del chat de la nave insignia (src/alliance.js, `notice`), en texto plano: quien
// pinta escapa. {txt, big, go}; null si no es de la nave insignia. `name`: quien lo hizo. `go`:
// 'bridge' si el aviso lleva un botón para ir a ver el Puente.
const STAGE_DONE = ['quilla', 'casco', 'motores'];
export function flagNotice(kind, body, name) {
  if (!/^flag_/.test(kind || '')) return null;
  let b = {}; try { b = JSON.parse(body) || {}; } catch { b = {}; }
  const who = name || 'Alguien';
  switch (kind) {
    case 'flag_order': return { big: true, txt: `${who} ha firmado el contrato de construcción de una nave insignia de tipo ${FLAGSHIP_HULLS[body]?.name || 'desconocido'}` };
    case 'flag_level': {
      const l = Math.floor(+b.l || 0);
      if (b.r === 'build') return { big: true, txt: STAGE_DONE[l - 1] ? `La nave insignia ya tiene ${STAGE_DONE[l - 1]}` : 'La obra de la nave insignia avanza' };
      const R = FLAGSHIP_ROOMS[b.r];
      if (b.r === 'bridge' && BRIDGE_NEW[l - 1]) return { big: true, go: 'bridge', txt: `La nave insignia estrena el Puente, nivel ${l}: ${BRIDGE_NEW[l - 1]}` };
      return { big: true, txt: R ? `La nave insignia estrena ${R.the}, nivel ${l}` : 'La nave insignia estrena una sala' };
    }
    case 'flag_launch': return { big: true, txt: `La nave insignia ha salido del astillero del Sistema Madre${!b.a || !b.s ? '' : b.s === HOME ? ' y espera a la alianza' : ` rumbo ${sysPrep(sysOf(b.s), 'a')}`}` };
    // al Sistema Madre llega la alianza: la nave la esperaba en el astillero (flagWaits)
    case 'flag_arrive': return { big: true, txt: b.s === HOME ? 'La alianza ha llegado al Sistema Madre, donde la esperaba la nave insignia' : `La nave insignia ha llegado a la alianza${b.s ? `, ${sysPrep(sysOf(b.s), 'en')}` : ''}` };
    case 'flag_name': return { big: false, txt: body ? `${who} ha rebautizado la nave insignia: «${body}»` : `${who} ha devuelto a la nave insignia su nombre de siempre` };
    case 'flag_hull': return { big: true, txt: `${who} ha cambiado la nave insignia: ahora es de tipo ${FLAGSHIP_HULLS[body]?.name || 'desconocido'}` };
    default: return null;
  }
}
// Lo que avisan las hojas de salir y de disolver si la alianza tiene nave insignia.
export const FLAG_LEAVE_TXT = 'La nave insignia se queda con la alianza. Dejarás de tener sus ventajas.';
export const FLAG_DISBAND_TXT = 'La nave insignia desaparece con ella.';
