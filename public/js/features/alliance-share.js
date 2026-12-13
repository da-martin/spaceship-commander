/* Lo que tu juego comparte con la alianza: los hitos que el chat anuncia
 * (ascensos y misiones completadas) y la tarjeta de tu nave. Nunca tareas ni
 * hábitos, ni cuántos son. Los hitos tienen su interruptor en Ajustes; la nave se
 * comparte siempre, solo lo justo para dibujarla y ver su salud (core/card.js).
 * Se publica tras cada guardado, así que la alianza ve el daño de cada impacto.
 *
 * El porcentaje del día ya no se comparte (docs/plan-impactos-tramos.md, fase 4):
 * en su lugar la alianza ve la salud de la nave. Si el servidor aún guarda el
 * tuyo, se borra una vez. */
import { applyAllyRepairs } from '../core/allyrepair.js';
import { shipCard } from '../core/card.js';
import { adoptFlag } from '../core/flagship.js';
import { ackRepairs, ally, postEvent, postProgress, postShip } from '../sync/alliance.js';
import { cloud } from '../sync/cloud.js';
import { save, state } from '../store.js';
import { render } from '../ui/commander.js';
import { toast } from '../ui/toast.js';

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
export function shareSync(){ syncFlag(); receiveRepairs(); flushEvents(); clearProgress(); syncShip(); onSync(); }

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

/* ---------- reparaciones de aliados (docs/plan-impactos-tramos.md, fase 5) ---------- */
// Las que trae la foto se aplican a tu nave (una vez: core/allyrepair.js) y se confirman al
// servidor, que las borra. Llegan estés o no en una alianza. Al guardar, tu tarjeta nueva
// se publica y la alianza ve la nave reparada.
let acking=false;
async function receiveRepairs(){
  const list=cloud.user&&ally.status==='ready'&&ally.data?.repairs;
  if(!list?.length||acking) return;
  const {ids,applied}=applyAllyRepairs(list);
  if(applied.length){
    save(); render();
    toast(applied.length===1?`${applied[0].fromName} ha reparado tu nave`:'Tus aliados han reparado tu nave');
  }
  if(!ids.length) return;
  acking=true;
  const res=await ackRepairs(ids);
  acking=false;
  if(!res.error) ally.data.repairs=ally.data.repairs.filter(r=>!ids.includes(r.id));
}

/* ---------- nave insignia (docs/plan-nave-insignia.md, fase 2) ---------- */
// La copia de la partida se pone al día con cada foto (core/flagship.js): sus efectos funcionan
// sin conexión. Sin alianza, la copia se borra.
export function syncFlag(){
  if(!cloud.user||ally.status!=='ready'||!ally.data) return;
  if(adoptFlag(ally.data)){ save(); render(); }
}
