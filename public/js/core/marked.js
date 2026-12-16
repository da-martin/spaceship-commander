/* Puntos de esfuerzo marcados cada día (state.cmd.marked). Cada punto vale
 * completo: este módulo solo lleva la cuenta del día, sin rebajas por tramos.
 * Sin DOM. */
import { MARKED_DAYS } from '../config.js';
import { state } from '../store.js';
import { addDays, fmtN, todayStr } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;
export const markedOn=(day=todayStr())=>+state.cmd.marked?.[day]||0;
// La línea de «Hoy» en Commander: solo los puntos del día, sin porcentajes,
// para no mezclar el juego con la productividad. Vacía sin puntos.
export const todayPtsText=(pts=markedOn())=>pts>0?`${fmtN(pts,1)} pts hoy`:'';
// Suma `ef` puntos al día y devuelve su valor completo: cada punto paga y avanza igual.
export function markDay(day,ef){
  const m=state.cmd.marked||(state.cmd.marked={}), before=+m[day]||0;
  m[day]=r2(before+ef);
  return r2(ef);
}
// Al desmarcar se restan los puntos del día marcado.
export function unmarkDay(day,ef){
  const m=state.cmd.marked; if(!m||!(m[day]>0)) return;
  m[day]=r2(m[day]-ef); if(!(m[day]>0)) delete m[day];
}
// Solo se guardan los últimos MARKED_DAYS días (el repaso de ayer y deshacer miran hoy y ayer).
export function trimMarked(t=todayStr()){
  const m=state.cmd.marked, cut=addDays(t,-MARKED_DAYS+1); if(!m) return;
  for(const k of Object.keys(m)) if(k<cut) delete m[k];
}
