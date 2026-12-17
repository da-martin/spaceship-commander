/* Astillero y mercado: mejorar y reparar módulos, comprar y vender materiales. */
import { GEN_MAT, GEN_MATS, MARKET_BUY_STEP, MARKET_FACTOR_MAX, MARKET_FACTOR_MIN, MARKET_SELL_STEP, MOD_MAT, MOD_MC, MODS, REPAIR_MC, RES, SELL_RATE, YARD_CUT } from '../config.js';
import { earn, spend } from './books.js';
import { addW, perk, subW } from './rewards.js';
import { eff, here, mod } from './ship.js';
import { marketMult } from '../systems.js';
import { state } from '../store.js';
import { addDays, hash01, todayStr } from '../util.js';

// Taller: abarata lo que se paga en el astillero, salvo sus propias mejoras.
// El sistema también: cada astillero tiene sus precios.
export const craftMult=()=>1-YARD_CUT*eff('craft');
export const yardMult=()=>craftMult()*here().yard.mult;
// módulos que no se pueden mejorar en este sistema (sí reparar)
export const yardClosed=(k)=>here().yard.closed.includes(k);
// Los de área piden material en todos sus niveles; los generales, del 3 al 5
// (4/8/16 uds. entre sus dos materiales). El Taller no descuenta materiales.
export const modCost=(k)=>{ const lv=mod(k).lv; if(lv>=5) return null;
  const craft=(k==='craft'?1:craftMult())*here().yard.mult;
  const c={mc:Math.round(MOD_MC[lv]*(MODS[k].mcMult||1)*craft)};
  if(MODS[k].kind==='area') c[MODS[k].res]=MOD_MAT[lv];
  else if(GEN_MATS[k]&&GEN_MAT[lv]>0) for(const r of GEN_MATS[k]) c[r]=GEN_MAT[lv];
  return c; };
export const fmtCost=(c)=>Object.entries(c).map(([k,n])=>`${n} ${RES[k].sym}`).join(' + ');
export const canAfford=(c)=>Object.entries(c).every(([k,n])=>state.wallet[k]>=n);
// Lo que se puede reparar ahora mismo y lo que cuesta. El precio por punto es
// fraccionario (lo baja el Taller), así que solo se redondea el total.
export function repairQuote(k){
  const per=REPAIR_MC*yardMult(), pts=Math.min(100-mod(k).cond,Math.floor(state.wallet.mc/per));
  return {per,pts,mc:Math.ceil(pts*per)};
}
export const repairCost=(k)=>Math.ceil((100-mod(k).cond)*REPAIR_MC*yardMult());
// El precio del día lo multiplica el sistema; con ×0 allí no se compra ni se vende.
export const onSale=(k)=>marketMult(here(),k)>0;
// El nivel del día, de 0 a 1: una onda lenta (de 9 días), otra más corta (de 4)
// y un poco de ruido diario, para que el precio suba y baje por rachas en vez de
// saltar al azar. Sale solo de la fecha y el material: todos ven el mismo precio
// y el historial se recalcula sin guardarlo. Media y extremos, como antes.
const dayNum=(d)=>{ const [y,m,dd]=d.split('-').map(Number); return Math.round(Date.UTC(y,m-1,dd)/864e5); };
const ease=(x)=>x*x*(3-2*x);
function wave(k,n,P){ const i=Math.floor(n/P), f=(n-i*P)/P, a=hash01(`${k}:${P}:${i}`), b=hash01(`${k}:${P}:${i+1}`); return a+(b-a)*ease(f); }
export function marketLevel(k,d){
  const n=dayNum(d), u=0.65*wave(k,n,9)+0.25*wave(k,n,4)+0.10*hash01(d+':'+k);
  return Math.min(1,Math.max(0,0.5+(u-0.5)*1.5));
}
export const priceOf=(k,d=todayStr())=>Math.round(25*(0.6+marketLevel(k,d))*marketMult(here(),k));
// Los últimos n días, del más viejo a hoy, a los precios de este sistema.
export const priceHistory=(k,n,d=todayStr())=>Array.from({length:n},(_,i)=>priceOf(k,addDays(d,i-n+1)));
// Cómo está hoy frente a esos días: mín, máx, media y si es barato, normal o caro (tercios del rango).
export function priceStats(h){
  const p=h[h.length-1], min=Math.min(...h), max=Math.max(...h), avg=Math.round(h.reduce((a,b)=>a+b,0)/h.length);
  const pos=max===min?0.5:(p-min)/(max-min);
  return {min,max,avg,tag:pos<=1/3?'low':pos>=2/3?'high':'mid'};
}
// Precio del día con la presión del mercado (docs/plan-equilibrio.md, fase 5a):
// +2 % por unidad comprada y −1 % por unidad vendida hoy en este sistema y material,
// con el factor entre 0,5× y 2×. Las existencias no tienen tope diario.
const marketToday=()=>{ const m=state.ship.market; return m&&m.day===todayStr()?m:null; };
const marketCount=(side,k)=>{ const m=marketToday(); return m?.[side]?.[state.ship.system]?.[k]||0; };
const pressureFactor=(bought,sold)=>Math.min(MARKET_FACTOR_MAX,Math.max(MARKET_FACTOR_MIN,1+MARKET_BUY_STEP*bought-MARKET_SELL_STEP*sold));
export const marketPressure=(k)=>pressureFactor(marketCount('bought',k),marketCount('sold',k));
const buyUnit=(k,bought,sold)=>Math.max(1,Math.round(priceOf(k)*pressureFactor(bought,sold)));
const sellUnit=(k,bought,sold)=>Math.max(1,Math.floor(priceOf(k)*pressureFactor(bought,sold)*SELL_RATE*(1+perk('trader'))));
// Comercio bonifica la venta (ya no rebaja la compra): +10/15/20/25 % al vender.
export const sellOf=(k)=>sellUnit(k,marketCount('bought',k),marketCount('sold',k));
export const buyPrice=(k)=>buyUnit(k,marketCount('bought',k),marketCount('sold',k));
// Apunta las unidades compradas o vendidas hoy en este sistema, conservando el resto
// del día. Viajar a otro sistema no borra lo de este (cada sistema tiene su presión).
function moveMarket(k,side,n){
  const cur=marketToday(), sys=state.ship.system;
  const next={day:todayStr(),bought:{...(cur?.bought||{})},sold:{...(cur?.sold||{})}};
  const per={...(next[side]||{})}, c={...(per[sys]||{})};
  c[k]=(c[k]||0)+n; per[sys]=c; next[side]=per;
  state.ship.market=next;
}
// Compra `n` (por defecto 1) de `k`. Si son varias, cada unidad paga su precio con la
// presión acumulada. Devuelve {mc} con lo pagado, o {why:'sale'|'units'|'mc'}.
export function buyMat(k,n=1){
  if(!onSale(k)) return {why:'sale'};
  if(!Number.isInteger(n)||n<1) return {why:'units'};
  const b=marketCount('bought',k), s=marketCount('sold',k);
  let mc=0; for(let i=0;i<n;i++) mc+=buyUnit(k,b+i,s);
  if(state.wallet.mc<mc) return {why:'mc'};
  moveMarket(k,'bought',n);
  subW('mc',mc); spend(mc,'buy'); addW(k,n);
  return {mc};
}
// Vende `n` (por defecto 1) de `k`. Cada unidad baja la presión de la siguiente.
// Devuelve {mc} con lo cobrado, o {why:'sale'|'units'|'stock'}.
export function sellMat(k,n=1){
  if(!onSale(k)) return {why:'sale'};
  if(!Number.isInteger(n)||n<1) return {why:'units'};
  if(state.wallet[k]<n) return {why:'stock'};
  const b=marketCount('bought',k), s=marketCount('sold',k);
  let mc=0; for(let i=0;i<n;i++) mc+=sellUnit(k,b,s+i);
  moveMarket(k,'sold',n);
  subW(k,n); addW('mc',mc); earn(mc,'sale');
  return {mc};
}
