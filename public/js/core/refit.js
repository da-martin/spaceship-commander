/* El muelle orbital (docs/plan-naves.md, fase 2): el cambio de casco.
 *
 * Es un contrato `kind: 'refit'` sin cuota, como el salto: mientras dura la nave
 * está fuera del sistema (sin tablón ni astillero) y no se puede aceptar
 * misiones ni viajar. El mercado y los tripulantes siguen abiertos
 * (`port: true` en CONTRACT_KINDS, portOpen en core/missions.js). Al empezar se paga y el casco nuevo queda
 * comprado; al empezar llega un informe a la bitácora y, al cumplirse el plazo,
 * la nave sale con el casco nuevo puesto.
 *
 * Se puede cancelar: el contrato pasa a la vuelta (`back`), que tarda la mitad de lo
 * trabajado, redondeada al minuto, de REFIT_BACK_MIN a REFIT_BACK_MAX (con el Hangar,
 * menos), y al terminar la nave sigue con su casco de antes. No se devuelve nada, pero
 * el casco nuevo sigue pagado.
 *
 * Mientras se cambia, state.ship.hull sigue siendo el de antes (`from`). */
import { HULLS, REFIT_BACK_MAX, REFIT_BACK_MIN } from '../config.js';
import { spend } from './books.js';
import { noteHull } from './cantina.js';
import { returnHome } from './crew.js';
import { emit } from './events.js';
import { hangarHours } from './flagship.js';
import { hullQuote, ownsHull, refitBlock } from './hulls.js';
import { logShip } from './log.js';
import { subW } from './rewards.js';
import { hullSays } from './voice.js';
import { state } from '../store.js';
import { HOME } from '../systems.js';
import { fmtN, todayStr, uid } from '../util.js';

const H=36e5;
export const isRefit=(c)=>c?.kind==='refit';
export const refitting=()=>isRefit(state.ship.contract);

// Dónde se cambia el casco: en casa, en el muelle orbital; fuera, en el hangar de la nave
// insignia (solo ahí se puede: hullsHere, core/hulls.js).
export const inHangar=(system=state.ship.system)=>system!==HOME;
export const dockTxt=(system=state.ship.system)=>inHangar(system)?'el hangar de la nave insignia':'el muelle orbital';
export const dockName=(system=state.ship.system)=>inHangar(system)?'Hangar de la insignia':'Muelle orbital';

// El casco con preposición: hullPrep('halcon','a') → «al Halcón», hullPrep('sombra','de') → «de la Sombra».
export function hullPrep(id,prep){
  const the=HULLS[id].the;
  if(the.startsWith('el ')&&(prep==='a'||prep==='de')) return (prep==='a'?'al ':'del ')+the.slice(3);
  return prep+' '+the;
}
// «2 h 40 min», «20 min», «3 h»
export function spanTxt(ms){
  const m=Math.max(0,Math.floor(ms/6e4)), h=Math.floor(m/60), r=m%60;
  return [h&&`${h} h`,(r||!h)&&`${r} min`].filter(Boolean).join(' ');
}

// La vuelta: la mitad de lo que llevaba trabajando, redondeada al minuto, de 15 min a
// REFIT_BACK_MAX. Con el Hangar, se descuenta el máximo; el mínimo se queda en 15 min.
export const backHours=(c,now=Date.now())=>{
  const half=Math.round((Math.max(0,now-c.acceptedAt)/6e4)/2)/60;   // horas, al minuto
  const h=Math.max(REFIT_BACK_MIN,Math.min(REFIT_BACK_MAX,half));
  return Math.max(REFIT_BACK_MIN,hangarHours(h,now));
};

// El relato del informe de salida: lo único que se cuenta mientras dura el cambio.
const refitStory=(c)=>`Los remolcadores ${inHangar()?'meten la nave en el hangar de la nave insignia':'acercan la nave al muelle orbital'}. Los técnicos sueltan los módulos uno a uno y ${inHangar()?'las grúas':'los brazos del anillo'} los sujetan mientras retiran las placas ${hullPrep(c.from,'de')}.`;
const title=(c)=>`${dockName()}: ${HULLS[c.from].name} → ${HULLS[c.to].name}`;

// Empieza a montar `id`. Devuelve el contrato, o null si no se puede (refitBlock dice por qué).
// `voting`: la alianza tiene un viaje en votación. No guarda.
export function startRefit(id,now=new Date(),{voting=false}={}){
  if(refitBlock(id,{voting})) return null;
  const sh=state.ship, q=hullQuote(id), end=new Date(now.getTime()+q.hours*H);
  for(const [k,n] of Object.entries(q.mats)) subW(k,n);
  subW('mc',q.mc); spend(q.mc,'yard',todayStr(now));
  if(!ownsHull(id)) sh.hulls[id]={worn:false};
  const c={id:uid(),kind:'refit',from:sh.hull,to:id,topic:dockName(),flavor:title({from:sh.hull,to:id}),quota:0,progress:0,
    reward:{mc:0},diff:'normal',hours:q.hours,paid:q.mc,first:q.first,
    acceptedOn:todayStr(now),acceptedAt:now.getTime(),endsOn:todayStr(end),endsAt:end.getTime(),told:0,back:false};
  sh.contract=c;
  tellRefit();
  return c;
}

// El informe del principio, una sola vez. `told` marca que ya se contó (en un cambio
// guardado antes, que contaba más fragmentos, también hace de aviso). La vuelta de una
// cancelación no cuenta nada.
export function tellRefit(){
  const c=state.ship.contract; if(!isRefit(c)||c.back||c.told>0) return;
  c.told=1;
  logShip({kind:'refit',big:true,tone:'warn',title:title(c),story:refitStory(c),
    lines:[`Pagas ${fmtN(c.paid)} ¢. El cambio estará listo en ${spanTxt(c.hours*H)}.`,
      `Mientras la nave esté en ${dockTxt()} no hay tablón ni astillero, y no puedes aceptar misiones ni viajar. El mercado y los tripulantes siguen abiertos en Starport.`]});
}

// Cancela el cambio: la nave vuelve a montar su casco de antes. Devuelve las horas
// que tarda, o null si no hay cambio que cancelar. No guarda.
export function cancelRefit(now=new Date()){
  const c=state.ship.contract; if(!isRefit(c)||c.back) return null;
  const h=backHours(c,now.getTime()), end=new Date(now.getTime()+h*H);
  logShip({kind:'refit',tone:'warn',title:`Cambio cancelado: vuelta ${hullPrep(c.from,'a')}`,
    lines:[`Llevabas ${spanTxt(now.getTime()-c.acceptedAt)}. Tardaremos ${spanTxt(h*H)} en volver a montar ${HULLS[c.from].the}.`,
      `No se devuelven los ¢, pero ${HULLS[c.to].the} sigue en tu flota: podrás volver a pedirlo más adelante.`]});
  Object.assign(c,{back:true,backAt:now.getTime(),backH:h,endsAt:end.getTime(),endsOn:todayStr(end)});
  return h;
}

// Termina el cambio (o la vuelta) si se ha cumplido el plazo. Devuelve true si terminó. No guarda.
export function finishRefit(now=Date.now()){
  const sh=state.ship, c=sh.contract;
  if(!isRefit(c)||now<c.endsAt) return false;
  sh.contract=null;
  const home=returnHome(), F=HULLS[c.from], T=HULLS[c.to];
  if(c.back){
    const q=hullQuote(c.to);
    logShip({kind:'refit',tone:'info',title:`Vuelta ${hullPrep(c.from,'a')} terminada`,
      lines:[`Sigue en tu flota: montar ${T.the} costará ${fmtN(q.mc)} ¢ y ${spanTxt(q.hours*H)}.`,home].filter(Boolean)});
  } else {
    sh.hull=c.to; sh.hulls[c.to]={worn:true}; noteHull(c.to);
    logShip({kind:'refit',big:true,tone:'win',title:c.first?`Casco nuevo: ${T.name}`:`De nuevo con ${T.the}`,
      story:`${inHangar()?'Las grúas del hangar':'Los brazos del anillo'} se retiran y ${T.the} enciende ${c.first?'por primera vez ':''}sus luces de posición. ${hullSays('aboard')||'La tripulación sube a bordo.'}`,   // sh.hull ya es el casco nuevo
      lines:[`${F.name} → ${T.name}`,'Ya puedes aceptar misiones y viajar.',home].filter(Boolean)});
  }
  emit('refitDone',c);
  return true;
}

// Lo que lleva el cambio (0–1) y, al cancelar, lo que lleva la vuelta y dónde se quedó el
// cambio. Redondeado a `step`: el dibujo va en centésimas; lo que se comparte, más grueso.
export function refitProgress(c,now=Date.now(),step=0.01){
  const r=(v)=>Math.round(Math.min(1,Math.max(0,v))/step)*step, q=(v)=>+r(v).toFixed(2);
  if(!c.back) return {p:q((now-c.acceptedAt)/(c.endsAt-c.acceptedAt)),was:0};
  return {p:q((now-c.backAt)/(c.endsAt-c.backAt)),was:q((c.backAt-c.acceptedAt)/(c.hours*H))};
}
