/* Reparar la nave de un aliado (docs/plan-impactos-tramos.md, fase 5).
 *
 * Quien repara paga en su partida, al mismo precio que reparar la suya (REPAIR_MC por punto,
 * con el descuento de su Taller), y el servidor guarda la reparación hasta que la partida del
 * otro la aplica: los puntos van a sus módulos más dañados, del peor al siguiente. Lo que
 * sobra, si su nave ya está mejor que cuando se pagó, se pierde.
 *
 * `ship.allyRepairs` guarda los id de las ya aplicadas: así otra copia de la partida (otro
 * dispositivo) no las aplica dos veces antes de que el servidor las borre. */
import { REPAIR_MC, MODS } from '../config.js';
import { spend, unspend } from './books.js';
import { logShip } from './log.js';
import { addW, subW } from './rewards.js';
import { repairWorst } from './ship.js';
import { yardMult } from './shipyard.js';
import { state } from '../store.js';

export const ALLY_REPAIR_MC = [10, 25, 50];   // lo que se ofrece pagar, en ¢, además de «todo»
export const ALLY_REPAIRS_KEEP = 50;

const per=()=>REPAIR_MC*yardMult();
// Lo que cuestan `pts` puntos: el precio por punto es fraccionario, solo se redondea el total.
export const allyRepairCost=(pts)=>Math.ceil(pts*per()-1e-9);
// Lo que le falta a una nave según su tarjeta (core/card.js): los puntos de estado de sus módulos construidos.
export const cardMissing=(card)=>Object.values(card?.mods||{}).reduce((n,m)=>n+(m[0]>0?100-m[1]:0),0);

// Las opciones del botón para una nave a la que le faltan `missing` puntos: {pts, mc, ok}, de
// menos a más, sin repetir y la última, todo lo que le falta. `ok`: si te llega el dinero.
export function allyRepairOpts(missing){
  if(!(missing>0)) return [];
  const out=[];
  for(const mc of ALLY_REPAIR_MC){
    const pts=Math.floor(mc/per()+1e-9);
    if(pts>=1&&pts<missing&&!out.some(o=>o.pts===pts)) out.push({pts,mc:allyRepairCost(pts)});
  }
  out.push({pts:missing,mc:allyRepairCost(missing),all:true});
  return out.map(o=>({...o,ok:state.wallet.mc>=o.mc}));
}

// Pagar `pts` puntos para un aliado, antes de enviarlo. Devuelve los ¢ cobrados, o null si no llega.
export function payAllyRepair(pts){
  const mc=allyRepairCost(pts);
  if(!(pts>=1)||state.wallet.mc<mc) return null;
  subW('mc',mc); spend(mc,'repair');
  return mc;
}
// El servidor aceptó `got` de los `pts` pagados (0 si falló): se devuelve lo que no se usó y se
// cuentan los puntos reparados a aliados. Devuelve los ¢ que costó de verdad.
export function settleAllyRepair(pts,got){
  const paid=allyRepairCost(pts), used=got>0?allyRepairCost(got):0, back=paid-used;
  if(back>0){ addW('mc',back); unspend(back,'repair'); }
  if(got>0) state.cmd.stats.allyRepaired+=got;
  return used;
}

// Aplica las reparaciones que han llegado ({id, fromName, pts}). Cada una se apunta en la
// bitácora. Devuelve {ids, applied}: los id que se pueden confirmar al servidor (también los
// que ya se aplicaron antes) y las que se han aplicado ahora.
export function applyAllyRepairs(list){
  const sh=state.ship, ids=[], applied=[];
  for(const r of Array.isArray(list)?list:[]){
    if(!Number.isInteger(r?.id)||!(r.pts>0)) continue;
    ids.push(r.id);
    if(sh.allyRepairs.includes(r.id)) continue;
    let left=Math.floor(r.pts); const got={};
    while(left>0){ const h=repairWorst(left); if(!h) break; left-=h.n; got[h.k]=(got[h.k]||0)+h.n; }
    const lines=Object.keys(got).length?[Object.entries(got).map(([k,n])=>`${MODS[k].name} +${n} %`).join(', ')+'.']:['Tu nave ya estaba al 100 %: no ha hecho falta.'];
    const name=String(r.fromName||'Un aliado');
    logShip({kind:'wear',tone:'win',title:`${name} ha reparado tu nave`,lines});
    sh.allyRepairs=[...sh.allyRepairs,r.id].slice(-ALLY_REPAIRS_KEEP);
    applied.push({...r,got});
  }
  return {ids,applied};
}
