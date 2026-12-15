/* La tarjeta de la nave: lo que se comparte con la alianza para que los demás
 * miembros vean tu nave como la ves tú (docs/plan-naves.md, «La nave en la alianza»).
 *
 * Solo lo justo para dibujarla y decir dónde está: el nombre, el casco, el nivel y
 * el estado de cada módulo, las literas, el sistema y la escena (en el sistema, en
 * misión, en un capítulo, saltando o en el muelle orbital). Del salto, adónde va; del
 * muelle, de qué casco a cuál y cuánto lleva, solo para dibujar el anillo. Nada de
 * temas de misión, cuotas, horas ni fechas.
 *
 * El dibujo de tu propia nave sale de esta misma tarjeta (ui/ship-view.js, shipArt). */
import { HULL_START, HULLS, MODS } from '../config.js';
import { isRefit, refitProgress } from './refit.js';
import { bestLv } from './rewards.js';
import { berths } from './ship.js';
import { normShipName, state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';

export const SCENES=['home','away','orbit','jump','refit'];
// Dónde está la nave para el dibujo: en el sistema, en misión (con plazo o sin él),
// en órbita (capítulo de la historia de un sistema), saltando o en el muelle orbital.
export const sceneOf=(c)=>!c?'home':isRefit(c)?'refit':c.kind==='jump'?'jump':c.story?'orbit':'away';

// `step`: precisión del progreso del muelle. El dibujo propio va en centésimas; lo que
// se comparte, de 5 en 5 %, para no publicar a cada momento.
export function shipCard(now=Date.now(),step=0.05){
  const sh=state.ship, c=sh.contract, scene=sceneOf(c);
  const card={name:sh.name||'',hull:sh.hull,system:sh.system,scene,berths:berths(),
    mods:Object.fromEntries(Object.keys(MODS).map(k=>[k,[sh.modules[k].lv,sh.modules[k].cond]]))};
  if(scene==='jump') card.to=c.to;
  const nav=bestLv('navigator'); if(nav) card.nav=nav;   // acorta los saltos de la alianza (docs/plan-navegacion.md, fase 3)
  if(scene==='refit'){ const {p,was}=refitProgress(c,now,step); card.refit={from:c.from,to:c.to,back:!!c.back,p,was}; }
  return card;
}

// La salud de una nave para la alianza (docs/plan-impactos-tramos.md, fase 4): solo el estado
// medio de sus módulos construidos. El de cada módulo no se enseña a los demás: es demasiado
// detalle de la nave de otro. null si no tiene ninguno construido.
export function cardHealth(card){
  const conds=Object.keys(MODS).filter(k=>card?.mods?.[k]?.[0]>0).map(k=>card.mods[k][1]);
  if(!conds.length) return null;
  return {pct:Math.round(conds.reduce((a,c)=>a+c,0)/conds.length)};
}

// La tarjeta de otro miembro, tal como llega del servidor: lo que no cuadra se descarta
// o vuelve a su valor de serie, para poder dibujarla siempre. null si no hay nada que dibujar.
export function cleanCard(x){
  if(!x||typeof x!=='object'||!SCENES.includes(x.scene)) return null;
  const hull=Object.hasOwn(HULLS,x.hull??'')?x.hull:HULL_START;
  const int=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d;
  const num=(v)=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0;
  const mods=Object.fromEntries(Object.keys(MODS).map(k=>{ const m=Array.isArray(x.mods?.[k])?x.mods[k]:[]; return [k,[int(m[0],0,5,0),int(m[1],0,100,100)]]; }));
  const card={name:normShipName(x.name),hull,system:Object.hasOwn(SYSTEMS,x.system??'')?x.system:HOME,scene:x.scene,berths:int(x.berths,0,20,2),mods};
  if(x.scene==='jump') card.to=Object.hasOwn(SYSTEMS,x.to??'')?x.to:HOME;
  if(int(x.nav,1,4,0)) card.nav=x.nav;
  if(x.scene==='refit'){
    const r=x.refit||{}, ok=(id)=>Object.hasOwn(HULLS,id??'');
    if(!ok(r.from)||!ok(r.to)) return {...card,scene:'home'};
    card.refit={from:r.from,to:r.to,back:!!r.back,p:num(r.p),was:num(r.was)};
  }
  return card;
}

// La tarjeta de otro miembro `m` (ya limpia: cleanCard) puesta al día con la foto de la alianza `a`.
// La publica su dueño desde su partida, y el salto o el capítulo solo terminan allí, al abrir la
// app: con ella cerrada, la tarjeta se queda saltando o en órbita aunque ya hayan acabado. Lo que
// la foto deja saber se corrige:
// - el salto de la alianza ya ha llegado, iba a ese destino y el miembro ya estaba al zarpar
//   (como en followJump, core/travel.js): está en ese sistema. El salto propio para reunirse con
//   la alianza no lleva horas en la tarjeta, así que ese se deja como está;
// - el salto de la alianza ya zarpó con el miembro dentro y su tarjeta aún no lo sabe (sigue en el
//   sistema, en misión o en órbita en otro sistema que el destino): está saltando hacia allí o, si
//   ya ha llegado, en ese sistema. Su partida lo aplica al abrir la app (followJump), con la hora
//   del servidor. En el muelle orbital se deja: su partida espera a terminar para saltar;
// - en órbita sin ir en ningún capítulo en curso de la alianza (terminó, se canceló o lo dejó):
//   está en el sistema.
export function liveCard(card,m,a,now=Date.now()){
  if(!card||!m||!a) return card;
  const j=a.jump, went=j&&Object.hasOwn(SYSTEMS,j.to??'')&&Number.isFinite(j.arrivesAt)&&!(m.joinedAt>j.departedAt);
  if(went&&card.scene==='jump'&&card.to===j.to&&j.arrivesAt<=now){
    const {to,...rest}=card;
    return {...rest,system:to,scene:'home'};
  }
  if(went&&['home','away','orbit'].includes(card.scene)&&card.system!==j.to){
    if(j.arrivesAt<=now) return {...card,system:j.to,scene:'home'};
    return {...card,system:Object.hasOwn(SYSTEMS,j.from??'')?j.from:card.system,scene:'jump',to:j.to};
  }
  if(card.scene==='orbit'&&Array.isArray(a.chapters)&&!a.chapters.some(ch=>Array.isArray(ch?.crew)&&ch.crew.some(x=>x.id===m.id&&!x.left)))
    return {...card,scene:'home'};
  return card;
}
