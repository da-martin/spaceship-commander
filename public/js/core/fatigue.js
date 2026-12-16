/* Fatiga de la tripulación: un medidor único por día que suma el esfuerzo
 * pagado. Al llegar a FATIGUE_PTS, los bonos y las habilidades se apagan hasta
 * el cambio de día, salvo que se paguen horas extra. El reinicio es diferido:
 * se hace al consultar el medidor si la fecha guardada no es la de hoy.
 * Sin DOM. */
import { FATIGUE_PTS } from '../config.js';
import { state } from '../store.js';
import { todayStr } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;
const blank=(day)=>({day,pts:0,overtime:false});

// El medidor del día `day` (hoy por defecto). Si es otro día, empieza limpio.
export function fatigueOf(day=todayStr()){
  const f=state.ship.fatigue;
  if(!f||f.day!==day){ const n=blank(day); state.ship.fatigue=n; return n; }
  return f;
}
export const fatiguePts=(day=todayStr())=>fatigueOf(day).pts;
export const overtimePaid=(day=todayStr())=>fatigueOf(day).overtime;
// Cansada: llegó al tope del día y no hay horas extra pagadas.
export const crewTired=(day=todayStr())=>{ const f=fatigueOf(day); return f.pts>=FATIGUE_PTS&&!f.overtime; };
// Solo el esfuerzo pagado hoy cansa; el repaso de ayer no toca el medidor de hoy.
export function addFatigue(pts,day=todayStr()){
  if(day!==todayStr()||!(pts>0)) return;
  const f=fatigueOf(); f.pts=Math.min(1e6,r2(f.pts+pts));
}
export function undoFatigue(pts,day=todayStr()){
  if(day!==todayStr()||!(pts>0)) return;
  const f=fatigueOf(); f.pts=Math.max(0,r2(f.pts-pts));
}
export function markOvertime(day=todayStr()){ fatigueOf(day).overtime=true; }
