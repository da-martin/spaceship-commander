/* Barra de material (docs/plan-tramos-material.md). Cada material tiene una
 * barra de 0 a 1 (state.ship.fill). Lo marcado con área la llena con su valor
 * rebajado por el tramo, repartido entre sus áreas; al llegar a 1 se gana un
 * material y la barra se queda con lo que sobra. Prospección llena más. */
import { AREA_RES } from '../config.js';
import { addW, perk, subW } from './rewards.js';
import { state } from '../store.js';

const r2=(v)=>Math.round(v*100)/100;
const bars=()=>state.ship.fill||(state.ship.fill={});
const set=(b,k,v)=>{ v=r2(v); if(v>0) b[k]=v; else delete b[k]; };   // una barra vacía no se guarda
// Llena las barras de las áreas de `areas` con `v` puntos y suma los materiales completos.
// Devuelve {fill, mats} para deshacerlo, o null si no hay área.
export function fillMaterial(areas,v){
  const res=(areas||[]).map(a=>AREA_RES[a]).filter(Boolean);
  if(!res.length||!(v>0)) return null;
  const each=v*(1+perk('prospector'))/res.length, fill={}, mats={}, b=bars();
  for(const k of res) fill[k]=(fill[k]||0)+each;
  for(const k of Object.keys(fill)){
    fill[k]=r2(fill[k]);
    const now=r2((b[k]||0)+fill[k]), n=Math.floor(now+1e-9);
    set(b,k,now-n);
    if(n){ mats[k]=n; addW(k,n); }
  }
  return {fill,mats};
}
// Deshace lo que llenó `g` (g.fill, g.mats). Si lo marcado después completó un
// material con ayuda de esto, se devuelve también ese; si sin esto se habría
// completado uno más, se queda.
export function unfillMaterial(g){
  if(!g?.fill) return;
  const b=bars();
  for(const [k,f] of Object.entries(g.fill)){
    let bar=r2((b[k]||0)-f+(g.mats?.[k]||0)), back=g.mats?.[k]||0;
    while(bar<-1e-9){ bar=r2(bar+1); back++; }
    while(bar>=1-1e-9){ bar=r2(bar-1); back--; }
    set(b,k,bar);
    if(back>0) subW(k,back); else if(back<0) addW(k,-back);
  }
}
