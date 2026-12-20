/* Sistemas estelares (docs/plan-viajes.md).
 *
 * Cada jugador está siempre en uno: `state.ship.system`. La ficha decide lo que
 * cambia de un sistema a otro:
 *   name, art  — nombre y artículo («el » para «el Sistema Madre»; '' si no lleva)
 *   quote      — epígrafe del sistema (abre la llegada y la tarjeta de destino)
 *   desc       — texto de la tarjeta de destino
 *   days       — días de salto para llegar; `travel` trae un fragmento por día
 *   intro      — relato de llegada
 *   knownDays  — opcional: lo que dura el salto por ruta conocida, en días. Sin él,
 *                days × KNOWN_ROUTE (docs/plan-rutas-conocidas.md).
 *   known      — por ruta conocida (docs/plan-rutas-conocidas.md): `go`, el resumen
 *                del viaje al zarpar, y `arrive`, la llegada corta. El del Sistema
 *                Madre es el de la vuelta.
 *   market     — multiplicador de precio por material; 0 es que allí no se
 *                compra ni se vende. Un material que no aparece vale ×1.
 *   yard       — `mult` multiplica lo que cuesta el astillero (mejoras y
 *                reparaciones); los módulos de `closed` no se pueden mejorar allí.
 *   missions   — catálogo del tablón. Por defecto, las misiones de missions.js
 *                con `system` igual al id (las que no lo llevan son del Sistema
 *                Madre), sin los capítulos de la historia.
 *   story      — capítulos de la historia (misiones con `chapter`), en orden.
 *                El último puede ser un epílogo (`epilogue: true`): llega
 *                después del final y deja una pista de Aquerón (docs/plan-aqueron.md).
 *   endings    — el final en varias versiones (Aquerón: sellar o abrir), fuera
 *                de `story`: misiones con `chapter` y `ending`. Se elige con una
 *                carrera entre los grupos de la alianza (src/alliance.js).
 *   finale     — número del capítulo final: el último que no es epílogo. Con
 *                `endings`, el que viene después del último de `story`.
 *   port       — false si allí no hay muelles: se vive como en misión (sin
 *                mercado, astillero ni tablón de tripulación).
 *   hidden     — se descubre con pistas (los que traen `signal`, Aquerón): no
 *                sale en `destinations()`, sino como su señal.
 *   after      — lo que cambia según el final que ganó la alianza ({sellar: {intro…}}):
 *                `intro` sustituye a la de siempre al llegar, y `known.arrive`, a
 *                la llegada corta.
 *   roles      — roles que salen en el tablón de tripulación. Por defecto, todos.
 *   inhabited  — false si no hay otras personas en el sistema: las amenazas y los
 *                rasgos generales que las suponen (THREATS/TRAITS con `inhabited`)
 *                no salen allí. Por defecto, true (habitado).
 *
 * Los demás sistemas viven en systems/<id>.js. Mientras TRAVEL_ON sea false no
 * se puede viajar a ninguno: `destinations()` no ofrece nada. */
import { KNOWN_ROUTE, ROLES, TRAVEL_ON } from './config.js';
import { MISSIONS, SYSTEM_DATA } from './missions.js';

export const HOME = 'madre';

export function makeSystem(d){
  const mine=MISSIONS.filter(m=>(m.system||HOME)===d.id);
  const story=d.story||mine.filter(m=>m.chapter&&!m.ending).sort((a,b)=>a.chapter-b.chapter);
  const endings=mine.filter(m=>m.ending);
  return {
    id:d.id, name:d.name, art:d.art||'',
    quote:d.quote||'', desc:d.desc||'', days:d.days||0, intro:d.intro||'', travel:d.travel||[],
    known:{go:d.known?.go||'', arrive:d.known?.arrive||''}, knownDays:d.knownDays||0,
    market:{...(d.market||{})},
    yard:{mult:1, closed:[], ...(d.yard||{})},
    missions:d.missions||mine.filter(m=>!m.chapter),
    story, endings, finale:story.filter(m=>!m.epilogue).length+(endings.length?1:0),
    port:d.port!==false, hidden:!!d.signal, after:d.after||{}, inhabited:d.inhabited!==false,
    roles:d.roles||Object.keys(ROLES)
  };
}

// El Sistema Madre no tiene días de salto propios: volver dura lo que se tardó en ir
// (jumpDays). Sus fragmentos e intro son los del regreso.
const MADRE = {id:HOME, name:'Sistema Madre', art:'el ',
  desc:'Los muelles de siempre, el astillero que conoce tu nave y un tablón lleno de encargos de casa. Sus precios son la referencia con la que se comparan los de los demás sistemas.',
  intro:'Las balizas del Sistema Madre os reciben con su parpadeo de siempre. En los muelles nadie os esperaba, pero alguien sale a saludar igualmente. Los mercados, el astillero y el tablón de siempre siguen donde los dejasteis. Es raro sentirse en casa en un sitio del que uno se marchó.',
  known:{go:'La nave salta de vuelta al Sistema Madre por una ruta que ya se sabe de memoria. Alguien pone en el puente la canción de los muelles antes de que nadie la pida.',
    arrive:'Las balizas del Sistema Madre os reciben con su parpadeo de siempre. Los muelles, el astillero y el tablón siguen donde los dejasteis.'},
  travel:[
    'La nave salta de vuelta hacia el Sistema Madre. La tripulación guarda los recuerdos del viaje en la bitácora antes de que se mezclen.',
    'Alguien pone en el puente una canción que sonaba en los muelles del Sistema Madre. Nadie la quita.',
    'Las cartas de navegación se vuelven conocidas: rutas comerciales, balizas con nombre y estaciones donde os deben algún favor.',
    'Los primeros mensajes del Sistema Madre llegan con retraso: ofertas viejas, noticias que ya no lo son y algún saludo.',
    'El sol del Sistema Madre crece en la pantalla. Huele a café recién hecho y a llegar a casa.',
  ]};

export const SYSTEMS = Object.fromEntries([
  MADRE,
  ...SYSTEM_DATA.map(({missions,story,...d})=>d)
].map(d=>[d.id,makeSystem(d)]));

export const sysOf = (id) => SYSTEMS[id]||SYSTEMS[HOME];
export const marketMult = (sys,k) => sys.market[k]??1;
// Días de salto de `from` a `to`: los del destino; para volver al Sistema Madre, los del origen.
// (Con canJump, uno de los dos es siempre el Sistema Madre.)
export const jumpDays = (from,to) => Math.max(1,sysOf(to).days||sysOf(from).days||1);
// Rutas conocidas (docs/plan-rutas-conocidas.md). Una ruta une el Sistema Madre con otro
// sistema: `routeOf` da ese otro. Por ruta conocida, el salto dura `knownDays` del sistema o,
// sin él, un KNOWN_ROUTE de sus días. Las mismas cuentas que src/alliance.js.
const DAY_MS=864e5, MIN_MS=6e4;
export const routeOf = (from,to) => from===HOME?to:from;
export const knownDays = (id) => sysOf(id).knownDays||jumpDays(HOME,id)*KNOWN_ROUTE;
// Lo que dura un tramo sin Navegación, en ms, redondeado al minuto.
const legMs=(from,to,known)=>Math.round((known?knownDays(routeOf(from,to)):jumpDays(from,to))*DAY_MS/MIN_MS)*MIN_MS;
// El Sistema Madre es el centro: desde él se va a cualquier sistema, y desde
// cualquier otro solo se vuelve a él (los días de salto son la distancia al Sistema Madre).
export const canJump = (from,to) => Object.hasOwn(SYSTEMS,to)&&to!==from&&(from===HOME||to===HOME);
// Ruta de `from` a `to`: directa si uno de los dos es el Sistema Madre; si no,
// pasando por él y sumando los dos tramos (solo al aceptar una invitación de una
// alianza que está en otro sistema). null si no hay adónde ir.
// `routes`: las rutas que conoce la alianza (su foto). `known`: si el salto va por ruta
// conocida; el rodeo, solo si lo son las dos. `ms`: lo que dura sin Navegación, y `legMs`,
// lo de cada tramo.
export function jumpRoute(from,to,routes=[]){
  if(!Object.hasOwn(SYSTEMS,to)||to===from) return null;
  const kn=(a,b)=>routes.includes(routeOf(a,b));
  if(canJump(from,to)){
    const d=jumpDays(from,to), known=kn(from,to), ms=legMs(from,to,known);
    return {days:d,via:null,legs:[d],known,ms,legMs:[ms]};
  }
  const a=jumpDays(from,HOME), b=jumpDays(HOME,to), known=kn(from,HOME)&&kn(HOME,to);
  const lm=[legMs(from,HOME,known),legMs(HOME,to,known)];
  return {days:a+b,via:HOME,legs:[a,b],known,ms:lm[0]+lm[1],legMs:lm};
}
const daysTxt=(n)=>n===1?'1 día':`${n} días`;
// Una duración en texto: «2 h 24 min», «24 h», «45 min».
export function durTxt(ms){
  const m=Math.max(0,Math.round(ms/MIN_MS)), h=Math.floor(m/60), r=m%60;
  return h?(r?`${h} h ${r} min`:`${h} h`):`${r} min`;
}
// Lo que dura un salto, para las tarjetas: «4 días» o, por ruta conocida, «9 h 36 min».
export const jumpLenTxt=(r)=>r.known?durTxt(r.ms):daysTxt(r.days);
// El aviso antes de aceptar: cuánto dura el salto y, si da un rodeo, por dónde pasa.
export function routeText(from,to,routes=[]){
  const r=jumpRoute(from,to,routes); if(!r) return null;
  const dest=sysOf(to);
  if(!r.via) return r.known?`Salto ${sysPrep(dest,'a')} por ruta conocida: ${durTxt(r.ms)}.`:`Salto ${sysPrep(dest,'a')}: ${daysTxt(r.days)}.`;
  if(r.known) return `No hay ruta directa: el salto pasa por el Sistema Madre y, por rutas conocidas, dura ${durTxt(r.ms)} (${durTxt(r.legMs[0])} hasta el Sistema Madre y ${durTxt(r.legMs[1])} más hasta ${dest.art}${dest.name}).`;
  return `No hay ruta directa: el salto pasa por el Sistema Madre y dura ${daysTxt(r.days)} (${daysTxt(r.legs[0])} hasta el Sistema Madre y ${daysTxt(r.legs[1])} más hasta ${dest.art}${dest.name}).`;
}
// Adónde se puede viajar desde `from`. Vacío mientras los viajes estén cerrados.
// Los ocultos no: salen como su señal (core/aqueron.js).
export const destinations = (from) => TRAVEL_ON?Object.values(SYSTEMS).filter(s=>!s.hidden&&canJump(from,s.id)):[];
// «en el Sistema Madre», «del Sistema Madre», «al Sistema Madre»; sin artículo, «en Kepler».
export function sysPrep(sys,prep){
  const a=sys.art||'';
  if(a==='el '&&(prep==='de'||prep==='a')) return `${prep}l ${sys.name}`;
  return `${prep} ${a}${sys.name}`;
}
