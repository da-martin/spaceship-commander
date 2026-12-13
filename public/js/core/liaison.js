/* La oficial de enlace de la nave insignia (docs/plan-nave-insignia.md, «La voz», fase 6).
 *
 * No es la comandante de la nave: cada jugador tiene la suya, con el tono y el nombre que
 * elija (LIAISON_TONES en config.js; state.ship.liaison, normLiaison en store.js). Habla en el
 * chat de la alianza, debajo de los avisos de los momentos grandes, y solo la ve su jugador:
 * el servidor no guarda frases, solo el aviso (`kind` y `body`), y cada cliente pinta la de su
 * oficial. Por eso, si cambias de tono, los avisos de antes también cambian de voz.
 *
 * Los momentos (`ev`):
 *   hello  — la nave llega a la alianza (o se bota con la alianza en el Sistema Madre): se presenta
 *   room   — una sala nueva o un nivel nuevo;   max — una sala llega a su último nivel
 *   join   — un miembro nuevo
 *   story  — la alianza termina la historia de un sistema
 *   arrive — la alianza llega a un sistema tras un salto
 * Huecos: {name} (la oficial), {nave} (el nombre de la nave insignia), {sala} (con su artículo,
 * «la Astrometría»), {nivel}, {quien} (el miembro nuevo), {sis} («Canopo», «el Umbral») y el
 * sistema con preposición: {en}, {a}, {de}.
 *
 * Las frases no marcan el género de quien habla (cada uno pone el nombre que quiere) y son
 * originales: el tono solemne recuerda un ambiente ritual sin citar ninguna película. */
import { FLAGSHIP_ROOMS, LIAISON_NAME_MAX, LIAISON_TONE, LIAISON_TONES } from '../config.js';
import { state } from '../store.js';
import { SYSTEMS, sysOf, sysPrep } from '../systems.js';
import { flagNameOf } from './flagship.js';

export const LIAISON_EVENTS = ['hello', 'room', 'max', 'join', 'story', 'arrive'];
// Los huecos que puede usar cada momento.
export const LIAISON_SLOTS = {
  hello: ['name', 'nave'],
  room: ['sala', 'nivel', 'nave'],
  max: ['sala', 'nave'],
  join: ['quien', 'nave'],
  story: ['de', 'sis', 'nave'],
  arrive: ['sis', 'en', 'a', 'de', 'nave'],
};

export const LIAISON_LINES = {
  calida: {
    hello: ['Aquí {name}, tu oficial de enlace en {nave}. Desde hoy te cuento aquí lo que pase a bordo.',
      'Soy {name}, tu enlace con {nave}. La nave ya está con la alianza; cualquier novedad, te la cuento por este canal.'],
    room: ['Ya funciona {sala} a nivel {nivel}. Buen trabajo de todos.',
      'Nivel {nivel} en {sala}. Gracias a cada aportación, por pequeña que fuera.',
      'Estrenamos {sala}, nivel {nivel}. Se nota en toda la nave.'],
    max: ['Nada más que mejorar en {sala}: está al máximo. Ha sido cosa de todos.',
      'Con este nivel, {sala} queda completa. Pocas alianzas llegan hasta aquí.'],
    join: ['La nave de {quien} ya tiene su sitio en la formación. Que se sienta en casa.',
      '{quien} se une a la alianza. Su sitio junto a {nave} ya está preparado.',
      'Una nave más en la escolta: la de {quien}. Da gusto veros crecer.'],
    story: ['La historia {de} está completa. Lo apunto en el diario del Puente con letra grande.',
      'Habéis cerrado la historia {de}. Desde aquí arriba se ha visto muy bien.',
      'Fin de la historia {de}. Ha sido un honor acompañaros.'],
    arrive: ['Llegamos {a}. Motores al ralentí y la escolta en formación.',
      'Ya estamos {en}. Buen salto.',
      'Salto completado: {en}, sin incidencias. Os doy la bienvenida a un cielo nuevo.'],
  },
  seca: {
    hello: ['{name}, oficial de enlace de {nave}. A sus órdenes. Novedades por este canal.',
      'Enlace operativo. Le habla {name}, desde {nave}. Informaré de cada novedad.'],
    room: ['Nivel {nivel} operativo en {sala}. Sin incidencias.',
      'Mejora completada: {sala}, nivel {nivel}.',
      'Parte de obras: {sala} pasa a nivel {nivel}.'],
    max: ['Parte de obras: {sala} al máximo. No caben más mejoras.',
      'Nivel final alcanzado en {sala}. Obra cerrada.'],
    join: ['Nave de {quien} en formación. Asignación completada.',
      'Alta en la alianza: {quien}. Su nave ocupa puesto en la escolta.',
      'Nueva unidad en la escolta: la nave de {quien}. Puesto asignado.'],
    story: ['Historia {de} cerrada. Queda registrada en el diario del Puente.',
      'Objetivo cumplido: historia {de} completada.',
      'Fin de la historia {de}. Registro actualizado.'],
    arrive: ['Salto completado. Posición: {sis}. Escolta en formación.',
      'Llegada {a}. Sin novedades a bordo.',
      'Fin del salto. Nos encontramos {en}. Todo en orden.'],
  },
  humor: {
    hello: ['Soy {name}, tu oficial de enlace en {nave}. Vengo a contarte lo que pasa a bordo y, si hace falta, a quejarme del café.',
      'Aquí {name}, desde {nave}. Me han asignado tu enlace; espero que no fuera un castigo.'],
    room: ['Nivel {nivel} en {sala}. Los técnicos juran que esta vez no sobra ningún tornillo.',
      'Estrenamos {sala}, nivel {nivel}. Huele a pintura nueva y a horas extra.',
      'Nivel {nivel} para {sala}. Lo he comprobado dos veces: funciona.'],
    max: ['Ya no se puede mejorar {sala}. Los técnicos están desolados.',
      'Máximo nivel en {sala}. A partir de ahora, solo toca sacarle brillo.'],
    join: ['La nave de {quien} ya tiene sitio en la escolta. Procuren no rayar la pintura.',
      '{quien} se une a la alianza. Le he guardado el mejor sitio, que es el que quedaba libre.',
      'Llega la nave de {quien}. Una más para la foto de familia.'],
    story: ['Historia {de} completada. Ya tenemos algo que contar en las cenas.',
      'Se acabó la historia {de}. Hoy el café del Puente corre por cuenta de la casa.',
      'Fin de la historia {de}. Habrá que buscar otra en la que meternos.'],
    arrive: ['Llegamos {a}. Nadie se ha mareado; bueno, casi nadie.',
      'Ya estamos {en}. Las vistas son mejores que las del folleto.',
      'Salto completado: {en}. Recuento de naves: todas. Recuento de tazas: una menos.'],
  },
  solemne: {
    hello: ['Soy {name}, la voz de {nave} ante ti. Las estrellas nos han reunido; desde hoy hablaré cuando algo merezca ser contado.',
      'Aquí {name}. {nave} ha llegado, y con ella este enlace. Lo que ocurra a bordo lo sabrás por esta voz.'],
    room: ['Se alza {sala} hasta el nivel {nivel}. Así se dispuso y así se cumple.',
      'Nivel {nivel} en {sala}. La nave crece como crece la alianza: paso a paso.',
      'Lo que era promesa ya es metal: {sala}, nivel {nivel}.'],
    max: ['Completa queda {sala}. Nada le falta ya.',
      'Ha alcanzado {sala} su forma última. Que dure tanto como la alianza.'],
    join: ['Una nave más se une a la travesía. La de {quien} ocupa su lugar, y así queda escrito.',
      'Llega la nave de {quien}. La formación la acoge como a una más.',
      'Que la nave de {quien} encuentre aquí su rumbo. Su lugar en la escolta ya la esperaba.'],
    story: ['La historia {de} ha llegado a su fin. Lo que hicisteis allí no se olvidará.',
      'Se cierra la historia {de}. Las estrellas guardan memoria de quienes la terminaron.',
      'Cumplida queda la historia {de}. Así consta en el diario del Puente, para siempre.'],
    arrive: ['El salto ha terminado. Ante nosotros, {sis}, como estaba previsto.',
      'Hemos llegado {a}. Ningún viaje es igual a otro, y este tampoco lo ha sido.',
      'Ya estamos {en}. El vacío nos ha dejado pasar una vez más.'],
  },
};

// Tu oficial: la que elegiste o, mientras no elijas, la de LIAISON_TONE con su nombre.
export function liaisonOf() {
  const l = state.ship.liaison;
  return l ? { ...l, chosen: true } : { tone: LIAISON_TONE, name: LIAISON_TONES[LIAISON_TONE].name, chosen: false };
}
// Elegirla: el tono y el nombre (vacío: el que se propone con ese tono). false si el tono no existe.
export function setLiaison(tone, name) {
  if (!Object.hasOwn(LIAISON_TONES, tone ?? '')) return false;
  const n = String(name ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LIAISON_NAME_MAX).trim();
  state.ship.liaison = { tone, name: n || LIAISON_TONES[tone].name };
  return true;
}

const json = (body) => { try { return JSON.parse(body) || {}; } catch { return {}; } };
// El momento de un aviso del chat ({ev, vars}), o null si la oficial no tiene nada que decir.
export function liaisonEvent(m) {
  const b = /^(flag_|story_)/.test(m?.kind || '') ? json(m.body) : {};
  switch (m?.kind) {
    case 'flag_arrive': return { ev: 'hello', vars: {} };
    // con la alianza en el Sistema Madre, botarla es llegar: no hay hora de llegada
    case 'flag_launch': return b.a == null ? { ev: 'hello', vars: {} } : null;
    case 'flag_level': {
      const R = FLAGSHIP_ROOMS[b.r], l = Math.floor(+b.l || 0);
      if (!R || l < 1) return null;   // también la obra ('build'): aún no hay oficial
      return { ev: l >= R.mc.length ? 'max' : 'room', vars: { sala: R.the, nivel: String(l) } };
    }
    case 'join': return { ev: 'join', vars: { quien: m.name || 'una nave nueva' } };
    case 'story_done': return known(b.s) ? { ev: 'story', vars: sysVars(b.s) } : null;
    case 'trip_arrive': return known(m.body) ? { ev: 'arrive', vars: sysVars(m.body) } : null;
    default: return null;
  }
}
const known = (id) => typeof id === 'string' && Object.hasOwn(SYSTEMS, id);
function sysVars(id) {
  const s = sysOf(id);
  return { sis: s.art + s.name, en: sysPrep(s, 'en'), a: sysPrep(s, 'a'), de: sysPrep(s, 'de') };
}

// ¿Ya hay oficial? Con la nave botada y con la alianza, y solo para lo que pasó desde la botadura.
export function liaisonOn(f, m, now = Date.now()) {
  return !!f && f.launchedAt != null && !(f.arrivesAt > now) && +m?.createdAt >= f.launchedAt;
}

// Lo que dice tu oficial debajo del aviso `m`: {name, txt} o null. `f`: la nave insignia de la
// foto; `allianceName`, para su nombre por defecto. `prevId`: el id del aviso anterior del mismo
// momento, para no repetir la misma frase dos veces seguidas. La frase sale del id del aviso:
// no cambia al repintar.
export function liaisonSays(m, f, { allianceName = '', prevId = null, now = Date.now(), liaison = null } = {}) {
  if (!liaisonOn(f, m, now)) return null;
  const e = liaisonEvent(m);
  if (!e) return null;
  liaison ||= liaisonOf();
  const lines = (LIAISON_LINES[liaison.tone] || LIAISON_LINES[LIAISON_TONE])[e.ev];
  const n = lines.length, at = (id) => Math.abs(Math.floor(+id || 0)) % n;
  let i = at(m.id);
  if (prevId != null && n > 1 && at(prevId) === i) i = (i + 1) % n;
  const vars = { ...e.vars, name: liaison.name, nave: flagNameOf(f, allianceName) };
  return { name: liaison.name, txt: lines[i].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') };
}
