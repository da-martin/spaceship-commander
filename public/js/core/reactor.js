/* Reactor (docs/plan-reactor.md). Con el ajuste encendido, lo que se marca en
 * Commander no se paga al momento: se guarda una entrada en state.ship.reactor
 * con sus puntos (ef) y su valor completo (v, fijado al marcar). Liberarla paga
 * como se pagaba al marcar, el día en que se libera.
 * Marcar sigue siendo marcar: rachas, «Hoy», desgaste y TaskHero no esperan.
 * Sin DOM. */
import { REACTOR_DAYS, REACTOR_MAX, REACTOR_STATES, RES } from '../config.js';
import { logShip } from './log.js';
import { payFreeExtra, payFreeFirst, payHabit, payTask } from './rewards.js';
import { unmarkDay } from './marked.js';
import { workUnmark } from './shipwork.js';
import { state } from '../store.js';
import { addDays, efRound, fmtN, plural, todayStr, uid } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;
const list=()=>state.ship.reactor||(state.ship.reactor=[]);
export const reactorOn=()=>!!state.settings?.reactor;
// El número del botón de Spaceship: 0 (oculto) con el reactor o el contador apagados.
export const reactorBadge=()=>reactorOn()&&state.settings.reactorCount!==false?list().length:0;
// El contador se ve si hay cosas y no hay una señal esperando: con señal, manda ella
// (chip «Señal») en el botón de Spaceship y en la pestaña Nave.
export const reactorBadgeShown=(n,signal)=>n>0&&!signal;
// Lo que vale una entrada: la suma de sus toques en un hábito libre.
export const entryPts=(e)=>Array.isArray(e.v)?r2(e.v.reduce((a,b)=>a+b,0)):e.v;
export const reactorPts=()=>r2(list().reduce((a,e)=>a+entryPts(e),0));
// Estado y color según los puntos acumulados: solo decoración.
export const reactorState=(pts=reactorPts())=>REACTOR_STATES.find(s=>pts<=s.max)||REACTOR_STATES[REACTOR_STATES.length-1];

const copy=(x,kind,key,ef,v)=>({id:uid(),ref:String(x.id),kind,key,at:Date.now(),ef,v,diff:x.diff||'normal',areas:[...(x.areas||[])],title:String(x.title||''),n:1});
const stowed=(e,ef,v)=>({stowed:true,mc:0,ef,v});
// Guarda una tarea, una acción rápida o un hábito marcado.
export function stow(x,kind,key,ef,v){ const e=copy(x,kind,key,ef,v); list().push(e); return stowed(e,ef,v); }
// Un toque de un hábito libre: los del mismo día pendientes forman una sola entrada,
// salvo los de antes de zarpar en un salto: al llegar solo se libera lo del salto.
export function stowTap(h,key,ef,v){
  const c=state.ship.contract, from=c?.kind==='jump'?c.acceptedAt:0;
  const e=pendingTaps(h.id,key);
  if(e&&!e.jump&&e.at>=from){ e.v.push(v); e.n=e.v.length; e.at=Date.now(); return stowed(e,ef,v); }
  const n=copy(h,'free',key,ef,[v]); list().push(n); return stowed(n,ef,v);
}
// La última entrada de esos toques: −1 quita primero el más reciente.
export const pendingTaps=(ref,key)=>list().filter(e=>e.kind==='free'&&e.ref===String(ref)&&e.key===key).pop()||null;
export const pendingOf=(ref,key)=>list().filter(e=>e.ref===String(ref)&&(key==null||e.key===key)).pop()||null;
// Cuándo se marcó lo pendiente de `ref` (para dejar la fila a la vista como con x.grant.at).
export const pendingAt=(ref,key)=>pendingOf(ref,key)?.at;

// Desmarcar algo pendiente: se quita la entrada y sus puntos del día marcado. Nada que devolver.
export function unstow(ref,key){
  const L=list(), i=L.findIndex(e=>e.kind!=='free'&&e.ref===String(ref)&&e.key===key);
  if(i<0) return false;
  const [e]=L.splice(i,1); unmarkDay(e.key,e.ef); workUnmark(e.jump,e.ef); return true;
}
// −1 en un hábito libre: quita primero el último toque pendiente.
export function unstowTap(ref,key){
  const e=pendingTaps(ref,key); if(!e) return false;
  e.v.pop(); e.n=e.v.length; unmarkDay(e.key,e.ef); workUnmark(e.jump,e.ef);
  if(!e.n) list().splice(list().indexOf(e),1);
  return true;
}

// Lo que se marcó: el elemento si sigue ahí; si no, la copia de la entrada (lo pagado no se guarda en ningún sitio).
function source(e){
  if(e.kind==='task') return state.tasks.find(x=>x.id===e.ref);
  if(e.kind==='acc') return state.focus.lines.find(x=>x.id===e.ref);
  return state.habits.find(h=>h.id===e.ref);
}
const stub=(e)=>({id:e.ref,kind:e.kind==='acc'?'acc':undefined,diff:e.diff,areas:e.areas,title:e.title,g:{},log:{}});
// Libera una entrada: paga lo que pagaba marcar, con el valor fijado al marcar (completo), hoy.
// Devuelve lo que dio, para el aviso: {mc, ef, v, fill, mats, mission}.
// `calm`: no cansa a la tripulación (lo que se libera solo al llegar de un salto).
export function releaseEntry(id,t=todayStr(),{calm=false}={}){
  const L=list(), i=L.findIndex(e=>e.id===id); if(i<0) return null;
  const [e]=L.splice(i,1), src=source(e), x=src||stub(e), c=state.ship.contract, jump=c?.kind==='jump',
    done=()=>(jump?c.work?.pts:c?.progress)||0, p0=done(), opt={jump:e.jump,calm};
  let gs;
  if(e.kind==='task'||e.kind==='acc'){ const g=payTask(x,e.ef,e.v,t,e.key,opt); if(src) x.grant=g; gs=[g]; }
  else if(e.kind==='habit') gs=[payHabit(x,e.key,e.ef,e.v,t,opt)];
  else gs=e.v.map(v=>x.g?.[e.key]?payFreeExtra(x,e.key,v,t,opt):payFreeFirst(x,e.key,e.ef,v,t,opt));
  if(x.g?.[e.key]) x.g[e.key].at=Date.now();
  const out=sumGains(gs);
  const moved=c&&state.ship.contract===c?r2(done()-p0):0;
  out.mission=jump?0:moved; out.work=jump?moved:0;   // en un salto, a la rutina de salto
  return out;
}
function sumGains(gs){
  const o={mc:0,ef:0,v:0,mats:{}};
  for(const g of gs){ o.mc+=g.mc||0; o.ef=r2(o.ef+(g.ef||0)); o.v=r2(o.v+(g.v??g.ef??0)); for(const [k,n] of Object.entries(g.mats||{})) o.mats[k]=(o.mats[k]||0)+n; }
  return o;
}
// Libera todo, en el orden en que se marcó. Si la misión se completa a mitad, lo
// que queda sigue pagando ¢, material y méritos, sin avance.
export function releaseAll(t=todayStr(),filter=()=>true,opt={}){
  const ids=[...list()].filter(filter).sort((a,b)=>a.at-b.at).map(e=>e.id), o={mc:0,v:0,mats:{},mission:0,work:0,n:0};
  for(const id of ids){
    const r=releaseEntry(id,t,opt); if(!r) continue;
    o.n++; o.mc+=r.mc; o.v=r2(o.v+r.v); o.mission=r2(o.mission+r.mission); o.work=r2(o.work+r.work);
    for(const [k,n] of Object.entries(r.mats)) o.mats[k]=(o.mats[k]||0)+n;
  }
  return o;
}
// El aviso al liberar: «+84 ¢ · +3 ∿ Ecos · +9,5 pts a la misión».
export function releaseText(r){
  const num=(v)=>fmtN(+v||0,2);
  return [`+${fmtN(r.mc)} ¢`,...Object.entries(r.mats||{}).filter(([,n])=>n>0).map(([k,n])=>`+${n} ${RES[k].sym} ${RES[k].name}`),
    ...(r.mission>0?[`+${num(r.mission)} pts a la misión`]:[]),...(r.work>0?[`+${num(r.work)} pts a la rutina de salto`]:[])].join(' · ');
}
// En el cambio de día: lo de hace más de REACTOR_DAYS días y lo que pasa de
// REACTOR_MAX se libera solo, para que la partida no crezca sin fin.
export function expireReactor(t=todayStr()){
  const L=list(); if(!L.length) return null;
  const cut=addDays(t,-REACTOR_DAYS), old=new Set(L.filter(e=>e.key<cut).map(e=>e.id));
  const rest=L.filter(e=>!old.has(e.id)).sort((a,b)=>a.at-b.at);
  for(const e of rest.slice(0,Math.max(0,rest.length-REACTOR_MAX))) old.add(e.id);
  if(!old.size) return null;
  const aged=L.filter(e=>e.key<cut).length===old.size, r=releaseAll(t,e=>old.has(e.id));
  logShip({kind:'reactor',tone:'info',title:`El reactor liberó solo ${plural(r.n,'cosa','cosas')} ${aged?`de hace más de ${REACTOR_DAYS} días`:'de las más antiguas'}`,
    lines:[`+${fmtN(r.mc)} ¢ · ${fmtN(efRound(r.v),2)} pts`]});
  return r;
}
