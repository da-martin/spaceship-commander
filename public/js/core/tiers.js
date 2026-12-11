/* Tramos de esfuerzo diario (docs/plan-tramos-material.md). Cada día se
 * cuentan los puntos marcados (state.cmd.marked); a partir de TIER_PTS, cada
 * tramo de TIER_PTS puntos vale TIER_STEP menos que el anterior, sin bajar de
 * TIER_MIN. Lo que cruza un tramo se reparte entre los dos. Sin DOM. */
import { MARKED_DAYS, TIER_MIN, TIER_PTS, TIER_STEP } from '../config.js';
import { state } from '../store.js';
import { addDays, todayStr } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;
// Lo que vale el siguiente punto con `raw` puntos ya marcados ese día.
export const tierOf=(raw)=>Math.max(TIER_MIN,r2(1-TIER_STEP*Math.floor((Math.max(0,raw)+1e-9)/TIER_PTS)));
// Lo que valen `ef` puntos marcados cuando ya había `before`, repartidos entre tramos.
export function valueOf(before,ef){
  let v=0, at=Math.max(0,+before||0), left=Math.max(0,+ef||0);
  while(left>1e-9){
    const f=tierOf(at), room=f<=TIER_MIN?left:(Math.floor((at+1e-9)/TIER_PTS)+1)*TIER_PTS-at, n=Math.min(left,room);
    v+=n*f; at+=n; left-=n;
  }
  return r2(v);
}
export const markedOn=(day=todayStr())=>+state.cmd.marked?.[day]||0;
// La línea de «Hoy» en Commander: solo los puntos del día, sin tramos ni
// porcentajes, para no mezclar el juego con la productividad. Vacía sin puntos.
export const todayPtsText=(pts=markedOn())=>pts>0?`${pts.toLocaleString('es-ES',{maximumFractionDigits:1})} pts hoy`:'';
// Suma `ef` puntos al día y devuelve lo que valen con el tramo en que caen.
export function markDay(day,ef){
  const m=state.cmd.marked||(state.cmd.marked={}), before=+m[day]||0;
  m[day]=r2(before+ef);
  return valueOf(before,ef);
}
// Al desmarcar se restan los puntos sin rebajar: lo que marques después vuelve al tramo que toca.
export function unmarkDay(day,ef){
  const m=state.cmd.marked; if(!m||!(m[day]>0)) return;
  m[day]=r2(m[day]-ef); if(!(m[day]>0)) delete m[day];
}
// Solo se guardan los últimos MARKED_DAYS días (el repaso de ayer y deshacer miran hoy y ayer).
export function trimMarked(t=todayStr()){
  const m=state.cmd.marked, cut=addDays(t,-MARKED_DAYS+1); if(!m) return;
  for(const k of Object.keys(m)) if(k<cut) delete m[k];
}
