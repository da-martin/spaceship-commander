/* Economía de Commander: méritos y rango, monedero, y lo que paga o devuelve
 * completar tareas y marcar hábitos. */
import { EF_MC, effOf, FREE_MC, MODS, payRound, RANKS, RES, ROLES, TRAITS, WAGE_CUT, WEAR_NEG, XP_BONUS } from '../config.js';
import { earn, unearn } from './books.js';
import { emit } from './events.js';
import { crewTired } from './fatigue.js';
import { undoPutOff } from './habits.js';
import { fillMaterial, unfillMaterial } from './material.js';
import { stormLoss, stormUndo, traitKey } from './missions.js';
import { pendingTaps, reactorOn, stow, stowTap, unstow, unstowTap } from './reactor.js';
import { addMissionEffort, eff, mod, onComplete, onUndo, undoMissionEffort, wear } from './ship.js';
import { markDay, unmarkDay } from './marked.js';
import { workMark, workUnmark } from './shipwork.js';
import { state } from '../store.js';
import { dayParse, fmtEf, fmtN, todayStr } from '../util.js';

/* ---------- rango y ventajas de la tripulación ---------- */
export const rankIdx=(xp=state.cmd.xp)=>{ let i=0; while(i+1<RANKS.length&&xp>=RANKS[i+1][1]) i++; return i; };
// Devuelve lo que realmente sumó (el Observatorio lo infla): onComplete guarda
// ese valor en g.xp y onUndo resta exactamente eso, sin deriva al desmarcar.
export function addXP(n){
  if(!n) return 0;
  n=Math.round(n*(1+XP_BONUS*eff('spirit')));
  const before=rankIdx(); state.cmd.xp+=n; const after=rankIdx();
  // Un ascenso no es noticia de la nave: es del comandante, y sale donde esté.
  if(after>before) emit('rankUp',after);
  return n;
}
export const subXP=(n)=>{ if(n) state.cmd.xp=Math.max(0,state.cmd.xp-n); };
export const crewActive=()=>{ const t=todayStr(); return state.ship.crew.filter(m=>!m.idle&&!m.owed&&m.until>=t); };   // sin contrato o sin cobrar no da bono
// ventaja de una especialidad: la del mejor tripulante a bordo con ese rol (0 si no hay o si la tripulación está cansada)
export const perk=(role)=>crewTired()?0:crewActive().reduce((a,m)=>m.role===role?Math.max(a,ROLES[role].eff[m.lv-1]):a,0);
// el nivel del mejor tripulante a bordo con ese rol (0 si no hay o si la tripulación está cansada)
export const bestLv=(role)=>crewTired()?0:crewActive().reduce((a,m)=>m.role===role?Math.max(a,m.lv):a,0);
// Salón: el sueldo se guarda en bruto y se rebaja al cobrarlo, así subir el
// módulo abarata también a quien ya está a bordo.
export const wageOf=(base)=>Math.max(1,Math.round(base*(1-WAGE_CUT*eff('social'))));

/* ---------- economía ---------- */
export const addW=(k,n)=>{ state.wallet[k]+=n; };
export const subW=(k,n)=>{ state.wallet[k]=Math.max(0,state.wallet[k]-n); };
const num=(v)=>fmtN(+v||0,2);
// La recompensa se anuncia donde ocurrió, también fuera de la nave: era lo que
// más se jugaba y lo único que no se veía desde donde se juega.
// Incluye el material: el que sale o cómo va su barra.
export function gainText(g){
  if(g.stowed) return `Al reactor · ${num(g.v)} ${g.v===1?'pt':'pts'}`;
  const out=[`+${fmtN(g.mc)} ¢`];
  const mats=Object.entries(g.mats||{}).filter(([,n])=>n>0);
  if(mats.length) for(const [k,n] of mats) out.push(`+${n} ${RES[k].sym} ${RES[k].name}`);
  else for(const k of Object.keys(g.fill||{})) out.push(`${RES[k].name} ${num(state.ship.fill?.[k])}/1`);
  if(g.res) out.push(`+${1+(g.bonus||0)} ${RES[g.res].sym} ${RES[g.res].name}`);   // lo marcado antes de la barra
  return out.join(' · ');
}
// Marcar y pagar van por separado: con el reactor (core/reactor.js), marcar
// guarda una entrada y pagar llega al liberarla. Sin él, se paga al marcar.
// Lo que se marca suma sus puntos al día y vale lo mismo (core/marked.js),
// fijado al marcar. Ese valor (g.v) paga ¢, méritos, reparación, misión y la barra de material.
// `day`: el día en que se paga (el de liberar); `mk`: el día marcado, si es otro (g.mk, para deshacer los puntos).
// `jump`: el salto durante el que se marcó (g.jump; core/shipwork.js): no avanza misiones.
function valued(x,ef,v,day,mk,jump){
  const g={mc:0,ef,v}, m=fillMaterial(x.areas,v);
  if(m){ g.fill=m.fill; if(Object.keys(m.mats).length) g.mats=m.mats; }
  if(mk&&mk!==day) g.mk=mk;
  if(jump) g.jump=jump;
  return g;
}
// El material de lo marcado antes de la barra (g.res, g.bonus) o con ella (g.fill, g.mats).
function unmat(g){ if(g.res) subW(g.res,1); unfillMaterial(g); }
export function payTask(x,ef,v,day,mk=day,jump=null){
  const g=valued(x,ef,v,day,mk,jump); g.mc=payRound(EF_MC*v*(1+perk('quarter')),ef);
  addW('mc',g.mc); earn(g.mc,'task',day);
  onComplete(x,g,day); return g;
}
export function payHabit(h,k,ef,v,day=k,jump=null){
  const g=valued(h,ef,v,day,k,jump); g.mc=payRound((EF_MC+perk('instructor'))*v,ef);
  addW('mc',g.mc); earn(g.mc,'habit',day);
  h.g=h.g||{}; h.g[k]=g; onComplete(h,g,day,'habit'); return g;
}
// Primer toque de un hábito libre: material, reparación, méritos y actividad del día.
export function payFreeFirst(h,k,ef,v,day=k,jump=null){
  const g=valued(h,ef,v,day,k,jump); g.mc=g.tap=payRound(FREE_MC*v,ef);
  addW('mc',g.mc); earn(g.mc,'free',day);
  h.g=h.g||{}; h.g[k]=g; onComplete(h,g,day,'habit'); return g;
}
// Toque extra: solo ¢ y avance de la misión. Lo que dio va en h.g[k].more, para que −1 reste exactamente eso.
export function payFreeExtra(h,k,v,day=k,jump=null){
  const p=h.g[k], ef=p.ef??effOf(h), m={ef,v,mc:payRound(FREE_MC*v,ef)};
  if(day!==k) m.day=day;
  if(jump) m.jump=jump;
  addW('mc',m.mc); earn(m.mc,'free',day);
  const c=addMissionEffort(v,day,m,{kind:'habit',diff:h.diff||'normal',type:h.type,mk:k,jump}); if(c) m.c=c; (p.more=p.more||[]).push(m);
  return {mc:m.mc,ef,v};
}
// Todo se calcula con los puntos de esfuerzo y se guarda en g.ef y g.v: al desmarcar
// se resta lo que se dio, aunque después haya cambiado la dificultad.
// También sirve para las acciones rápidas del Focus (tarea fácil, sin área).
export function grantTask(x,day=todayStr()){
  const ef=effOf(x), v=markDay(day,ef), jump=workMark(day,v);
  x.doneOn=day;
  const g=reactorOn()?stow(x,x.kind==='acc'?'acc':'task',day,ef,v,jump):(x.grant=payTask(x,ef,v,day,day,jump));
  emit('track',x,'task','+',day,ef); return g;
}
export function revokeTask(x){
  const day=x.doneOn||todayStr();
  emit('track',x,'task','-',day);
  delete x.doneOn;
  if(unstow(x.id,day)) return;   // aún en el reactor: no hay nada que devolver
  if(!x.grant) return;
  subW('mc',x.grant.mc); unearn(x.grant.mc,'task',x.grant.day||day); unmat(x.grant);
  onUndo(x.grant); delete x.grant;
}
export function checkHabit(h,k){
  undoPutOff(h,k);   // hecho al final: ya no está pospuesto
  const ef=effOf(h), v=markDay(k,ef), jump=workMark(k,v);
  const g=reactorOn()?stow(h,'habit',k,ef,v,jump):payHabit(h,k,ef,v,k,jump);
  emit('track',h,'habit','+',k,ef); return g;
}
export function uncheckHabit(h,k){
  if(h.g?.[k]){ emit('track',h,'habit','-',k); const g=h.g[k]; subW('mc',g.mc); unearn(g.mc,'habit',g.day||k); unmat(g); onUndo(g); delete h.g[k]; }
  else if(unstow(h.id,k)) emit('track',h,'habit','-',k);
}
// El primer toque del día fija los puntos de cada toque ese día (g.ef), para que
// −1 reste lo mismo aunque la dificultad cambie a media jornada. Cada toque vale
// sus puntos completos; los toques extra guardan sus ¢ en h.g[k].more.
// g.tap: lo que valió el primero; los toques de antes de guardar cada uno valían eso.
export function freeTap(h,k){ const p=h.g?.[k]; if(p?.tap!==undefined) return p.tap; if(p) return FREE_MC; const ef=effOf(h); return payRound(FREE_MC*ef,ef); }
export function tapFree(h,k){
  const first=(h.log?.[k]||0)===0, e=pendingTaps(h.id,k);
  let g;
  // toques de antes de que se guardara cada uno: valen lo del primero
  if(!first&&!h.g?.[k]&&!e){ g={mc:freeTap(h,k)}; addW('mc',g.mc); earn(g.mc,'free',k); }
  else {
    const ef=h.g?.[k]?.ef??e?.ef??effOf(h), v=markDay(k,ef), jump=workMark(k,v);
    if(reactorOn()) g=stowTap(h,k,ef,v,jump);
    // solo el primer registro del día cuenta como actividad (material, reparación, méritos);
    // la misión en curso, en cambio, suma cada toque, con los puntos que fijó el primero.
    else g=h.g?.[k]?payFreeExtra(h,k,v,k,jump):payFreeFirst(h,k,ef,v,k,jump);
  }
  h.log=h.log||{}; h.log[k]=(h.log[k]||0)+1;
  if(h.g?.[k]) h.g[k].at=Date.now();   // último toque: la mecha de la fila marca cuándo se sincroniza
  emit('track',h,'habit','+',k,first?effOf(h):0);   // con pareja, cada toque es una repetición allí
  return g;
}
// Hábito negativo: cada toque daña un módulo y no da nada. Se guarda qué
// módulo y cuánto dañó cada toque (h.g[k].hits) para que −1 lo devuelva exacto.
// Con Tormenta iónica, además resta a la misión (h.g[k].storm, en paralelo a hits).
export function tapNeg(h,k){
  const hit=wear(h,WEAR_NEG*effOf(h)), st=stormLoss(h,k);
  h.log=h.log||{}; h.log[k]=(h.log[k]||0)+1;
  h.g=h.g||{}; const g=h.g[k]=h.g[k]||{hits:[]}; (g.hits=g.hits||[]).push(hit);
  if(st||g.storm){ g.storm=g.storm||g.hits.slice(0,-1).map(()=>null); g.storm.push(st); }
  return hit;
}
export function untapNeg(h,k){
  h.log=h.log||{}; if(!(h.log[k]>0)) return;
  h.log[k]--;
  const hit=h.g?.[k]?.hits?.pop();
  if(hit&&mod(hit.k)) mod(hit.k).cond=Math.min(100,mod(hit.k).cond+hit.n);
  stormUndo(h.g?.[k]?.storm?.pop());
  if(h.log[k]===0){ delete h.log[k]; if(h.g) delete h.g[k]; }
}
// Al cambiar el tipo de un hábito entre libre y de comprobación (o al revés),
// los días que ya tienen marcas dejan de contar: se devuelven sus ¢ y se
// desmarcan cada día (la forma en que el propio hábito lo desmarca).
export function revokeHabitMarks(h){
  if(!h) return;
  const days=new Set([...Object.keys(h.log||{}),...Object.keys(h.g||{})]);
  for(const k of days){
    if((h.log?.[k]||0)>0){
      if(h.type==='free') untapFree(h,k);
      else if(h.type==='neg') untapNeg(h,k);
      else { uncheckHabit(h,k); h.log[k]=0; }
    }
  }
}
// Lo que resta la Tormenta iónica, o la regla de historia que hace lo mismo (Tormentas de Brumal).
const stormName=()=>{ const k=traitKey(state.ship.contract,'storm'); return k&&k!=='storm'?`la regla «${TRAITS[k].name}»`:'la Tormenta iónica'; };
export const negText=(hit,st)=>[hit?`−${hit.n} % ${MODS[hit.k].name}`:'Caída anotada',...(st?[`−${fmtEf(st.n)} a la misión por ${stormName()}`]:[])].join(' · ');
// Días seguidos sin caer, contando hoy si aún no ha caído.
export function cleanDays(h){
  const t=todayStr(); let last=null;
  for(const [d,n] of Object.entries(h.log||{})) if(n>0&&d<=t&&(!last||d>last)) last=d;
  const from=last||todayStr(new Date(h.createdAt||Date.now()));
  return Math.max(0,Math.round((dayParse(t)-dayParse(from))/864e5)+(last?0:1));   // sin caídas, el día de alta también cuenta
}
export function untapFree(h,k){
  h.log=h.log||{}; if(h.log[k]>0) emit('track',h,'habit','-',k);
  h.log[k]=Math.max(0,(h.log[k]||0)-1);
  if(unstowTap(h.id,k)) return;   // −1 quita primero los toques que siguen en el reactor
  const m=h.log[k]>0&&h.g?.[k]?.more?.pop();   // los toques de antes de contar cada uno no tienen registro
  // se resta del día en que se pagó (con el reactor, el de liberar)
  const n=m&&m.mc!=null?m.mc:freeTap(h,k); subW('mc',n); unearn(n,'free',m?(m.day||k):(h.g?.[k]?.day||k));
  if(m){ undoMissionEffort(m,m.day||k); if(m.v!=null){ unmarkDay(k,m.ef); workUnmark(m.jump,m.v); } }
  if(h.log[k]>0&&h.g?.[k]) h.g[k].at=Date.now();
  if(h.log[k]===0&&h.g?.[k]){ unmat(h.g[k]); onUndo(h.g[k]); delete h.g[k]; }
}
