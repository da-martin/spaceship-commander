/* Lo que tu juego comparte con la alianza: los hitos que el chat anuncia
 * (ascensos y misiones completadas) y la tarjeta de tu nave. Nunca tareas ni
 * hábitos, ni cuántos son. Los hitos tienen su interruptor en Ajustes; la nave se
 * comparte siempre, solo lo justo para dibujarla y ver su salud (core/card.js).
 * Se publica tras cada guardado, así que la alianza ve el daño de cada impacto.
 *
 * El porcentaje del día ya no se comparte (docs/plan-impactos-tramos.md, fase 4):
 * en su lugar la alianza ve la salud de la nave. Si el servidor aún guarda el
 * tuyo, se borra una vez. */
import { shipCard } from '../core/card.js';
import { ally, postEvent, postProgress, postShip } from '../sync/alliance.js';
import { cloud } from '../sync/cloud.js';
import { state } from '../store.js';

const OUTKEY='spaceship-commander:ally-out';
const OUT_MAX=20;
const myAlliance=()=>cloud.user&&ally.status==='ready'&&ally.data&&ally.data.alliance;

/* ---------- hitos ---------- */
// Los hitos esperan en una cola de este dispositivo: sin conexión no se pierden.
const readOut=()=>{ try{ const a=JSON.parse(localStorage.getItem(OUTKEY)||'[]'); return Array.isArray(a)?a:[]; }catch{ return []; } };
const writeOut=(a)=>{ try{ localStorage.setItem(OUTKEY,JSON.stringify(a.slice(-OUT_MAX))); }catch{} };
let flushing=false;

// ev: {kind:'rank', rank} | {kind:'mission', topic}
export function shareEvent(ev){
  if(!cloud.user||!state.settings.allyEvents) return;
  if(ally.status==='ready'&&!ally.data.alliance) return;   // sin alianza no hay a quién contárselo
  writeOut([...readOut(),{user:cloud.user.id,ev}]);
  flushEvents();
}
async function flushEvents(){
  if(flushing||!myAlliance()) return;
  flushing=true;
  try{
    for(;;){
      const me=cloud.user&&cloud.user.id, next=readOut().find(x=>x.user===me);
      if(!next) break;
      const res=await postEvent(next.ev);
      if(res.error==='network') break;                     // se reintenta al volver
      // Enviado, o el servidor no lo quiere (ya no hay alianza): en los dos casos sale de la cola.
      const rest=readOut(), i=rest.findIndex(x=>x.user===me&&JSON.stringify(x.ev)===JSON.stringify(next.ev));
      if(i>=0){ rest.splice(i,1); writeOut(rest); }
    }
  } finally { flushing=false; }
}

/* ---------- el porcentaje del día de antes ---------- */
let clearing=false, timer=null;
async function clearProgress(){
  const a=myAlliance(); if(!a||clearing) return;
  const me=a.members.find(m=>m.id===cloud.user.id); if(!me?.progress) return;
  clearing=true;
  const res=await postProgress({day:null});
  clearing=false;
  if(!res.error) me.progress=null;
}

// Tras cada guardado: se agrupan los toques seguidos en un solo envío.
export function scheduleShare(){ if(!cloud.user) return; clearTimeout(timer); timer=setTimeout(shareSync,2000); }
// Con la foto de la alianza recién cargada, o al volver la red. `onSync` lo
// pone alliance-view: envía tus puntos del capítulo en grupo, si los hay.
let onSync=()=>{};
export function shareSync(){ flushEvents(); clearProgress(); syncShip(); onSync(); }

/* ---------- la nave ---------- */
// Se publica cuando cambia lo que se dibuja. El progreso del muelle va de 5 en 5 %.
let shipSending=false, shipAgain=false;
async function syncShip(){
  const a=myAlliance(); if(!a) return;
  const me=a.members.find(m=>m.id===cloud.user.id); if(!me) return;
  const want=shipCard();
  if(JSON.stringify(me.ship)===JSON.stringify(want)) return;
  if(shipSending){ shipAgain=true; return; }
  shipSending=true;
  const res=await postShip(want);
  shipSending=false;
  if(!res.error) me.ship=want;
  if(shipAgain){ shipAgain=false; syncShip(); }
}
export function onShareSync(fn){ onSync=fn; }
