/* Lo que tu juego comparte con la alianza: los hitos que el chat anuncia
 * (ascensos y misiones completadas), el porcentaje de tu día y la tarjeta de tu
 * nave. Nunca tareas ni hábitos, ni cuántos son. Los hitos y el porcentaje tienen
 * su interruptor en Ajustes; la nave se comparte siempre, solo lo justo para
 * dibujarla (core/card.js). */
import { todayProgress } from '../core/day.js';
import { shipCard } from '../core/card.js';
import { ally, postEvent, postProgress, postShip } from '../sync/alliance.js';
import { cloud } from '../sync/cloud.js';
import { state } from '../store.js';
import { todayStr } from '../util.js';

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

/* ---------- porcentaje del día ---------- */
// Lo que debería ver la alianza ahora mismo: null si no compartes.
function wanted(){
  if(!state.settings.allyProgress) return null;
  const {done,total}=todayProgress();
  // Hacia abajo: 100 % es solo con todo hecho. Sin nada programado no hay porcentaje.
  return {day:todayStr(),pct:total?Math.floor(done/total*100):null};
}
const same=(a,b)=>(!a&&!b)||(!!a&&!!b&&a.day===b.day&&a.pct===b.pct);
let sending=false, again=false, timer=null, onShown=()=>{};

async function syncProgress(){
  const a=myAlliance(); if(!a) return;
  const me=a.members.find(m=>m.id===cloud.user.id); if(!me) return;
  const want=wanted();
  if(same(me.progress,want)) return;
  if(sending){ again=true; return; }
  sending=true;
  const res=await postProgress(want||{day:null});
  sending=false;
  if(!res.error){ me.progress=want; onShown(); }
  if(again){ again=false; syncProgress(); }
}

// Tras cada guardado: se agrupan los toques seguidos en un solo envío.
export function scheduleShare(){ if(!cloud.user) return; clearTimeout(timer); timer=setTimeout(shareSync,2000); }
// Con la foto de la alianza recién cargada, o al volver la red. `onSync` lo
// pone alliance-view: envía tus puntos del capítulo en grupo, si los hay.
let onSync=()=>{};
export function shareSync(){ flushEvents(); syncProgress(); syncShip(); onSync(); }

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
// alliance-view repinta el progreso cuando el tuyo se ha publicado.
export function onShareShown(fn){ onShown=fn; }
