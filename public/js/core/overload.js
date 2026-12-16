/* Sobrecarga de la nave: el avance de misión de un solo día puede pasar de
 * crucero. Hasta CRUISE_PTS no pasa nada; el primer golpe llega a
 * CRUISE_PTS + OVERLOAD_PTS y después uno cada OVERLOAD_PTS. Cada golpe quita
 * OVERLOAD_WEAR % a un módulo general construido, con la rotación y la rebaja
 * de Ingeniería de `wear`. Deshacer el avance el mismo día revierte el golpe.
 * La misión nunca se detiene. El reinicio diario es diferido por fecha.
 * Sin DOM. */
import { CRUISE_PTS, MODS, OVERLOAD_PTS, OVERLOAD_WEAR } from '../config.js';
import { logShip } from './log.js';
import { builtGeneral, mod, wear } from './ship.js';
import { state } from '../store.js';
import { fmtEf, todayStr } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;
const blank=(day)=>({day,pts:0,hits:[]});

// El medidor del día `day` (hoy por defecto). Si es otro día, empieza limpio.
export function overloadOf(day=todayStr()){
  const f=state.ship.overload;
  if(!f||f.day!==day){ const n=blank(day); state.ship.overload=n; return n; }
  return f;
}
export const overloadPts=(day=todayStr())=>overloadOf(day).pts;
export const overloadHits=(day=todayStr())=>overloadOf(day).hits.length;
// Golpes que corresponden a `pts` de avance en el día (primero a los 20, luego cada 10).
export const overloadHitCount=(pts=overloadPts())=>Math.max(0,Math.floor((pts-CRUISE_PTS)/OVERLOAD_PTS+1e-9));
// Puntos de avance del día a los que llegará el próximo golpe.
export const nextOverloadAt=(day=todayStr())=>CRUISE_PTS+OVERLOAD_PTS*(overloadHits(day)+1);

// Suma puntos de avance de misión del día y aplica los golpes de sobrecarga que
// crucen su umbral. Solo cuenta hoy: el repaso de ayer no sobrecarga la nave.
export function addOverload(pts,day=todayStr()){
  if(day!==todayStr()||!(pts>0)) return 0;
  const f=overloadOf();
  f.pts=Math.min(1e6,r2(f.pts+pts));
  const want=overloadHitCount(f.pts);
  let got=0;
  while(f.hits.length<want){
    const general=builtGeneral(), r=state.ship.rot;
    const w=wear({},OVERLOAD_WEAR);
    const hit={k:w?w.k:null,n:w?w.n:0,...(general.length?{r}:{})};
    if(w||general.length){
      const e=logShip({kind:'wear',tone:'warn',title:'Golpe de sobrecarga',
        lines:[w?`${MODS[w.k].name} −${w.n} % por sobrecarga (${fmtEf(f.pts)} pts de avance en misión hoy).`
          :'La sobrecarga no causa más daño: los módulos generales ya están al 0 %.']});
      if(e?.id) hit.l=e.id;
    }
    f.hits.push(hit);
    got++;
  }
  return got;
}

// Resta avance de misión del mismo día. Si el total baja del umbral de un golpe,
// devuelve el estado al módulo y retira su entrada de la bitácora.
export function undoOverload(pts,day=todayStr()){
  if(day!==todayStr()||!(pts>0)) return 0;
  const f=overloadOf();
  f.pts=Math.max(0,r2(f.pts-pts));
  const want=overloadHitCount(f.pts);
  let back=0;
  while(f.hits.length>want){
    const h=f.hits.pop(); back++;
    if(!h) continue;
    const m=h.k&&state.ship.modules[h.k];
    if(m&&h.n>0) m.cond=Math.min(100,m.cond+h.n);
    if(h.l) state.ship.log=state.ship.log.filter(e=>e.id!==h.l);
    if(Number.isInteger(h.r)&&state.ship.rot===h.r+1) state.ship.rot=h.r;
  }
  return back;
}
