/* Señales de los capítulos (docs/plan-viajes.md, «Capítulos jugables»).
 *
 * Cada capítulo de historia puede traer en su ficha (`events`) uno o varios eventos propios,
 * escritos para su relato. Funcionan como los de los puntos de ruta (core/route.js): un texto con
 * opciones, algunas con rol o con suerte, y los mismos efectos. Lo que cambia:
 *
 * - Salen siempre, en puntos fijos de la barra (`at`: la parte de la cuota, 0,5 es la mitad). En
 *   grupo la barra es la de todos: a cada uno le llega a la vez, la cruce quien la cruce, y cada
 *   uno elige por su cuenta para su nave.
 * - No hay tramos: lo que acorta suma a tu avance y lo que alarga lo resta (route.js, applyFx).
 * - Si llega otra con una pendiente, espera a que contestes la primera. La que queda sin respuesta
 *   al terminar el capítulo se pierde.
 *
 * En el contrato: `beats`, cuántas han llegado ya (lo pone chapterContract: los capítulos que ya
 * estaban en marcha no lo traen y no tienen señales), y `beat`, el número de la pendiente.
 * Nada de esto guarda: lo hace quien lo llama. */
import { MISSION_BY_ID } from '../config.js';
import { missionTotal } from './chapters.js';
import { logShip } from './log.js';
import { checkLegs, keepAnswer, optsOf, pendingEvent, playOpt } from './route.js';
import { state } from '../store.js';

// Las señales del capítulo de `c`, o null si no es un capítulo con señales.
export const beatsOf=(c)=>c?.story&&Number.isInteger(c.beats)?MISSION_BY_ID[c.mid]?.events||null:null;
export const pendingBeat=(c=state.ship.contract)=>{ const evs=beatsOf(c); return evs&&Number.isInteger(c.beat)?evs[c.beat]||null:null; };
export const beatOpts=(c=state.ship.contract)=>optsOf(pendingBeat(c));
// La señal que espera respuesta en la misión, de un punto de ruta (core/route.js) o del capítulo, o null.
// Mientras haya una, la alerta «Señal» parpadea en el botón Spaceship (ui/mode.js, paintSignalAlert).
export const pendingSignal=(c=state.ship.contract)=>pendingEvent(c)||pendingBeat(c);

// Después de que suba la barra (lo tuyo, lo de los demás o una cuota que baja): llega la señal
// siguiente si ya toca y no hay otra esperando. Devuelve la que llega o null.
export function checkBeats(c=state.ship.contract){
  const evs=beatsOf(c); if(!evs||pendingBeat(c)||c.beats>=evs.length) return null;
  const e=evs[c.beats];
  if(!(c.quota>0)||missionTotal(c)<e.at*c.quota-1e-9) return null;
  c.beat=c.beats; c.beats++; delete c.answer;   // la nueva sustituye al resultado de la anterior
  logShip({kind:'mission',tone:'info',title:`Señal en el capítulo: ${e.title}`,lines:[e.text,'Decide en el panel de la misión antes de que termine el capítulo.']});
  return e;
}

// Contestar la señal pendiente con la opción `i`. Devuelve lo de playOpt (core/route.js) o null si no se
// puede (no hay señal o esa opción pide un rol que no hay a bordo trabajando).
export function resolveBeat(i){
  const c=state.ship.contract, e=pendingBeat(c), o=e?.opts[i];
  if(!o||!beatOpts(c)[i].ok) return null;
  delete c.beat;
  const res=playOpt(c,e,o);
  checkBeats(c);    // la siguiente, si ya tocaba
  checkLegs(c);     // un atajo también acerca la amenaza (y la Veta rica)
  keepAnswer(c,'beat',res);   // la tarjeta enseña el resultado (aunque ya haya llegado la siguiente)
  return res;
}

// La línea para la bitácora si el capítulo termina con una señal sin contestar, o null.
export function beatLost(c){
  const e=pendingBeat(c);
  return e?`La señal «${e.title}» se quedó sin respuesta.`:null;
}
