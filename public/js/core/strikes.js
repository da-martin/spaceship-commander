/* Impactos de la amenaza por tramos (docs/plan-impactos-tramos.md).
 *
 * Una misión sin plazo con amenaza recibe un impacto a mitad de cada tramo: tantos impactos
 * como tramos, vaya rápida o lenta. Antes llegaban cada noche, y quien acababa en un día
 * no recibía ninguno.
 *
 * - Con ruta (core/route.js), los tramos son los suyos: el impacto k cae a mitad del tramo k,
 *   con lo que mida en ese momento (los eventos pueden alargarlo).
 * - Sin ruta (los capítulos en grupo y los de antes), la barra se parte en `c.strikes` partes
 *   iguales. En grupo la barra es la compartida y `c.strikes` sale de la cuota de una persona:
 *   cada uno recibe los mismos impactos, seáis los que seáis y aporte quien aporte.
 *
 * `c.struck` cuenta los impactos ya llegados: un impacto no se repite aunque la barra baje
 * (deshacer) y vuelva a subir. Las misiones de antes de este cambio no lo traen: se cuentan
 * como llegados los que ya quedaron atrás, sin daño (ya recibieron los de sus noches).
 *
 * El escudo bloquea el siguiente impacto y después deja pasar SHIELD_GAP (`shield.wait`), o
 * SHIELD_GAP_LOCK con Escudos restringidos (shieldGap). */
import { hasDeadline, MODS, RES, THREATS, TRAITS } from '../config.js';
import { missionTotal } from './chapters.js';
import { logShip } from './log.js';
import { hullArmor } from './hulls.js';
import { heavyP, hitOf, shieldGap, traitKey, traitOn } from './missions.js';
import { legCount, legEnd } from './route.js';
import { weakestMod, wear } from './ship.js';
import { hullBlock, hullHit } from './voice.js';
import { state } from '../store.js';
import { pick } from '../util.js';

export const hasStrikes=(c)=>!!c&&!!THREATS[c.threat]&&!!c.shield&&!hasDeadline(c);
// Cuántos impactos tiene la misión: uno por tramo.
export function strikeCount(c){
  if(c.route) return c.route.legs.length;
  if(Number.isInteger(c.strikes)&&c.strikes>0) return c.strikes;
  // de antes de guardarlo: en grupo, la cuota de una persona
  const n=c.group?Math.max(1,(c.crew||[]).length):1;
  return legCount(c.quota/n);
}
// Dónde cae el impacto k (desde 0), en puntos de la barra: a mitad de su tramo.
export function strikeAt(c,k){
  const r=c.route;
  if(r) return (k?legEnd(r,k-1):0)+r.legs[k].len/2;
  return c.quota*(k+0.5)/strikeCount(c);
}
// El próximo impacto: {k, n, at, left} (left: puntos de barra que faltan) o null si ya no quedan.
export function nextStrike(c=state.ship.contract){
  if(!hasStrikes(c)) return null;
  const n=strikeCount(c), k=c.struck??passed(c,n);
  if(k>=n) return null;
  const at=strikeAt(c,k);
  return {k,n,at,left:Math.max(0,Math.round((at-missionTotal(c))*100)/100)};
}
function passed(c,n){
  const bar=missionTotal(c); let k=0;
  while(k<n&&bar>=strikeAt(c,k)-1e-9) k++;
  return k;
}

// Después de que suba la barra: llega un impacto por cada mitad de tramo cruzada. Devuelve
// cuántos han llegado. No guarda: lo hace quien llama.
export function checkStrikes(c=state.ship.contract){
  if(!hasStrikes(c)) return 0;
  const n=strikeCount(c);
  if(c.struck==null){ c.struck=passed(c,n); return 0; }   // misión de antes del cambio
  const bar=missionTotal(c); let got=0;
  while(c.struck<n&&bar>=strikeAt(c,c.struck)-1e-9){ c.struck++; strike(c,c.struck,n); got++; }
  return got;
}

// El impacto número `i` de `n`. El siguiente se sortea ya, para poder avisar si será fuerte.
function strike(c,i,n){
  const T=THREATS[c.threat], heavy=!!c.heavy, sh=c.shield, where=`Tramo ${i} de ${n}`;
  c.heavy=Math.random()<heavyP(c);
  if(sh.armed){
    sh.armed=false; sh.wait=shieldGap(c); c.blocked++;
    logShip({kind:'mission',tone:'info',title:`Escudo: impacto${heavy?' fuerte':''} bloqueado`,
      lines:[hullBlock(c.threat,T.blocks),`${where}. Deja pasar ${sh.wait} impactos antes de volver a estar listo.`]});
    return;
  }
  c.hits++;
  if(sh.wait>0) sh.wait--;
  const raw0=hitOf(c,heavy), extra=!sh.armed&&!!sh.extra;
  if(extra) sh.extra=false;
  const raw=extra?Math.max(1,Math.round(raw0/2)):raw0;
  const armor=hullArmor(), hit=Math.max(1,raw-armor);
  // Punto débil: va al módulo más dañado en vez de turnarse entre los generales
  const w=wear({},hit,traitOn(c,'weakspot')?weakestMod():null), lines=[w?hullHit(c.threat,T.hits).replace('{m}',MODS[w.k].the):T.hit+'.'];   // sin daño (Ingeniería lo absorbe todo), la frase general
  const pts=(n)=>`${n} ${n===1?'punto':'puntos'}`;
  if(extra) lines.push(`Puenteo del escudo: absorbe ${pts(raw0-raw)} (${raw0} → ${raw})`);
  if(armor>0) lines.push(`Blindaje: absorbe ${pts(raw-hit)} (${raw} → ${hit})`);
  else if(armor<0) lines.push(`Casco frágil: +${pts(hit-raw)} (${raw} → ${hit})`);
  // Saqueadores: el impacto se lleva 1 material de la recompensa
  const loot=traitOn(c,'looters')&&Object.keys(c.reward.mats||{}).filter(k=>c.reward.mats[k]>0);
  if(loot&&loot.length){ const k=pick(loot); if(!--c.reward.mats[k]) delete c.reward.mats[k]; const lost=`1 ${RES[k].sym} ${RES[k].name}`;
    lines.push(traitKey(c,'looters')==='looters'?`Los saqueadores se llevan ${lost} de la recompensa.`:`${TRAITS[traitKey(c,'looters')].name}: se pierde ${lost} de la recompensa.`); }
  lines.push(where+'.');
  logShip({kind:'mission',tone:'warn',title:`${T.name}: impacto${heavy?' fuerte':''}${w?` en ${MODS[w.k].name} −${w.n} %`:''}`,lines});
}
