/* Modo pruebas (solo con ?dev=1, ver features/dev.js): cambiar los ¢, llenar
 * o vaciar el reactor y terminar un salto sin esperar. No es parte del juego:
 * cada cambio deja una línea en la bitácora para que se sepa que la partida se
 * tocó a mano. Sin DOM. */
import { logShip } from './log.js';
import { checkContractEnd } from './missions.js';
import { unmarkDay } from './marked.js';
import { isJump } from './travel.js';
import { state } from '../store.js';
import { sysOf, sysPrep } from '../systems.js';
import { fmtN, plural, todayStr, uid } from '../util.js';

export const DEV_MC_MAX = 1e9, DEV_PTS_MAX = 10000;
// Las entradas del reactor que crea el modo pruebas: su `ref` no es de ninguna tarea.
export const DEV_REF = 'dev:pruebas';
const r2=(v)=>Math.round(v*100)/100;
const note=(title)=>logShip({kind:'settings',tone:'warn',title:`Modo pruebas: ${title}`,seen:true});

// Pone los ¢ en `n` (entero entre 0 y DEV_MC_MAX). Devuelve el valor puesto, o null si no vale.
export function setCredits(n){
  n=Number(n);
  if(!Number.isInteger(n)||n<0||n>DEV_MC_MAX) return null;
  state.wallet.mc=n;
  note(`¢ puestos en ${fmtN(n)}`);
  return n;
}

// Añade al reactor una entrada «Ajuste de pruebas» de `pts` puntos, con fecha de hoy.
// Al liberarla paga como una tarea normal sin área que valiera esos puntos.
// No suma a los puntos de hoy en Commander: no se ha marcado nada.
export function addReactorPts(pts,t=todayStr()){
  pts=r2(Number(pts));
  if(!Number.isFinite(pts)||pts<=0||pts>DEV_PTS_MAX) return null;
  const e={id:uid(),ref:DEV_REF,kind:'task',key:t,at:Date.now(),ef:pts,v:pts,diff:'normal',areas:[],title:'Ajuste de pruebas',n:1};
  (state.ship.reactor||(state.ship.reactor=[])).push(e);
  note(`+${fmtN(pts,2)} pts al reactor`);
  return e;
}

// Vacía el reactor sin pagar nada. A lo que se marcó de verdad se le quitan sus
// puntos del día marcado, como al desmarcar; las tareas siguen hechas.
// Devuelve cuántas entradas quitó.
export function clearReactor(){
  const L=state.ship.reactor||[], n=L.length;
  for(const e of L) if(e.ref!==DEV_REF) unmarkDay(e.key,e.ef*(e.kind==='free'?e.n:1));
  state.ship.reactor=[];
  if(n) note(`reactor vaciado (${plural(n,'cosa','cosas')}, sin pagar)`);
  return n;
}

// Termina ya el salto en curso: adelanta la llegada a `now` y la nave llega como
// al cumplirse el plazo (bitácora, tripulación, tablón). Los fragmentos del viaje
// que aún no tocaban se saltan. En un salto de la alianza solo cambia tu partida:
// el servidor sigue con su hora. Devuelve el sistema de llegada, o null si no hay salto.
export function finishJump(now=Date.now()){
  const c=state.ship.contract;
  if(!isJump(c)) return null;
  note(`salto ${sysPrep(sysOf(c.to),'a')} terminado al momento`);
  c.endsAt=Math.min(c.endsAt,now); c.endsOn=todayStr(new Date(c.endsAt));
  return checkContractEnd()?sysOf(state.ship.system):null;
}
