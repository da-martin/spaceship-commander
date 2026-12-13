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
import { FLAGSHIP_BUILD, FLAGSHIP_GIVE, FLAGSHIP_ROOMS } from '../config.js';
import { spend, unspend } from './books.js';
import { logShip } from './log.js';
import { addW, subW } from './rewards.js';
import { state } from '../store.js';
import { HOME, sysOf, sysPrep } from '../systems.js';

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
// Unas horas en el muelle con el Hangar: redondeadas a la hora, con un mínimo de 1.
export function hangarHours(h, now) {
  const cut = hangarCut(now);
  return cut > 0 ? Math.max(1, Math.round(h * (1 - cut))) : h;
}
// Con el Hangar a nivel 1, los cascos se cambian fuera del Sistema Madre: en el hangar de la
// nave insignia, donde esté la alianza (también en Aquerón, sin puerto).
export const hangarAway = (now) => state.ship.system !== HOME && flagLv('hangar', now) >= 1;
// Academia: la XP de más para cada tripulante con contrato al completar una misión.
export const academyXp = (now) => FLAGSHIP_ROOMS.academy.xp[flagLv('academy', now) - 1] || 0;
// Navegación: el nivel que recorta los saltos de la alianza (core/travel.js, navCut).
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
      const to = f.bound && next.arrivesAt ? sysOf(f.bound) : null;
      logShip({ kind: 'flagship', tone: 'win', big: true, title: 'La nave insignia ha salido del astillero',
        lines: [to ? `Sale del astillero del Sistema Madre rumbo ${sysPrep(to, 'a')}, donde está la alianza.` : 'Sale del astillero del Sistema Madre y ya está con la alianza.',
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
