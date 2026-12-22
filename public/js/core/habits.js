/* Hábitos: qué días tocan, si está hecho y la racha. */
import { HABIT_LOG_DAYS } from '../config.js';
import { addDays, dayParse, DOW_NAMES, listY, todayStr } from '../util.js';

/* ---------- habit helpers ---------- */
export const countToday = (h) => h.log?.[todayStr()]||0;
// Mensual: si el mes no tiene ese día (29, 30, 31), toca el último del mes.
export function monthDayHit(mdays,s){
  const d=dayParse(s), last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  return (mdays||[]).some(m=>Math.min(m,last)===d.getDate());
}
// ¿Le toca a `h` el día `s` ('AAAA-MM-DD')? Es la única regla: la usan Hoy, el
// progreso del día (y el de la alianza), la racha, el desgaste y el repaso de ayer.
// Libres y negativos no tienen día: siempre tocan.
// Lo pospuesto (h.moved) manda sobre la frecuencia: no toca el día que se dejó
// y sí el día al que pasó.
export function isScheduledOn(h,s){
  if(h.moved){ if(isPutOff(h,s)) return false; if(h.moved[addDays(s,-1)]===s) return true; }
  return fitsOn(h,s);
}
function fitsOn(h,s){
  if(h.type==='weekly') return (h.days||[]).includes(dayParse(s).getDay());
  if(h.type==='monthly') return monthDayHit(h.mdays,s);
  return true;
}
/* ---------- dejar para mañana ----------
   h.moved = {día: día siguiente, o '' si ese ya tocaba y solo se salta}. No
   rompe la racha, pero desgasta PUT_OFF_WEAR de lo que un fallo (core/day.js). */
export const isPutOff = (h,s=todayStr()) => h.moved?.[s]!==undefined;
export const canPutOff = (h) => h.type!=='free'&&h.type!=='neg'&&isScheduledToday(h)&&!isDoneToday(h);
// ¿Es solo saltárselo? Sí, si mañana ya toca (los diarios, siempre).
export const putOffSkips = (h) => isScheduledOn(h,addDays(todayStr(),1));
export function putOff(h){
  if(!canPutOff(h)) return false;
  const t=todayStr(), to=putOffSkips(h)?'':addDays(t,1);
  (h.moved=h.moved||{})[t]=to;
  return true;
}
export function undoPutOff(h,k=todayStr()){
  if(!isPutOff(h,k)) return;
  delete h.moved[k];
  if(!Object.keys(h.moved).length) delete h.moved;
}
// ¿Se quedó sin cumplir el día `s`, ya cerrado? Lo pospuesto o saltado no cuenta, ni lo creado ese día.
export const missedOn = (h,s) => h.type!=='free'&&h.type!=='neg'&&(h.createdAt||0)<dayParse(s).getTime()
  &&!((h.log?.[s]||0)>=1)&&isScheduledOn(h,s);
export const isScheduledToday = (h) => isScheduledOn(h,todayStr());
// El siguiente día que toca después de `from` (null si no toca en dos meses).
export function nextScheduled(h,from=todayStr()){
  for(let i=1;i<=62;i++){ const s=addDays(from,i); if(isScheduledOn(h,s)) return s; }
  return null;
}
export function isDoneToday(h){ return countToday(h)>=1; }
// Días cumplidos en total, también los ya podados (h.past, core/history.js).
export const daysDone = (h) => (h.past||0)+Object.values(h.log||{}).filter(n=>n>=1).length;
export const hasHistory = (h) => h.past>0||Object.values(h.log||{}).some(n=>n>0);
// Días seguidos cumplidos entre los que tocan. Un mensual mira un año atrás: con
// dos días al mes, 60 días no darían para una racha de más de 4.
export function streak(h){
  let s=0; const d=new Date(), span=h.type==='monthly'?HABIT_LOG_DAYS:60;
  for(let i=0;i<span;i++,d.setDate(d.getDate()-1)){
    const k=todayStr(d);
    if(!isScheduledOn(h,k)) continue;
    if((h.log?.[k]||0)>=1) s++; else break;
  }
  return s;
}
// «días 1 y 15», «día 31»
export const mdaysText = (m) => ((m||[]).length===1?'día ':'días ')+listY((m||[]).map(String));
// Cómo se lee la frecuencia en filas, Focus y repaso.
export function habitKind(h){
  if(h.type==='free') return 'Libre';
  if(h.type==='neg') return 'Negativo';
  if(h.type==='daily') return 'Diario';
  if(h.type==='monthly') return 'Mensual · '+mdaysText(h.mdays);
  return 'Semanal'+((h.days||[]).length?' · '+[1,2,3,4,5,6,0].filter(d=>h.days.includes(d)).map(d=>DOW_NAMES[d]).join(' '):'');
}
