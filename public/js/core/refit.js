/* El muelle orbital (docs/plan-naves.md, fase 2): el cambio de casco.
 *
 * Es un contrato `kind: 'refit'` sin cuota, como el salto: mientras dura la nave
 * está fuera del sistema (sin tablón, mercado ni astillero) y no se puede
 * aceptar misiones ni viajar. Al empezar se paga y el casco nuevo queda
 * comprado; cada 12 h llega un fragmento a la bitácora y, al cumplirse el plazo,
 * la nave sale con el casco nuevo puesto.
 *
 * Se puede cancelar: el contrato pasa a la vuelta (`back`), que tarda tantas
 * horas como llevaba, de 1 a REFIT_BACK_MAX, y al terminar la nave sigue con su
 * casco de antes. No se devuelve nada, pero el casco nuevo sigue pagado.
 *
 * Mientras se cambia, state.ship.hull sigue siendo el de antes (`from`). */
import { HULLS, REFIT_BACK_MAX } from '../config.js';
import { spend } from './books.js';
import { returnHome } from './crew.js';
import { emit } from './events.js';
import { hullQuote, ownsHull, refitBlock } from './hulls.js';
import { logShip } from './log.js';
import { subW } from './rewards.js';
import { state } from '../store.js';
import { todayStr, uid } from '../util.js';

const H=36e5;
export const isRefit=(c)=>c?.kind==='refit';
export const refitting=()=>isRefit(state.ship.contract);

// El casco con preposición: hullPrep('halcon','a') → «al Halcón», hullPrep('sombra','de') → «de la Sombra».
export function hullPrep(id,prep){
  const the=HULLS[id].the;
  if(the.startsWith('el ')&&(prep==='a'||prep==='de')) return (prep==='a'?'al ':'del ')+the.slice(3);
  return prep+' '+the;
}
const dayTxt=(h)=>h%24?`${h} h`:h===24?'1 día':`${h/24} días`;
// «2 h 40 min», «20 min», «3 h»
export function spanTxt(ms){
  const m=Math.max(0,Math.floor(ms/6e4)), h=Math.floor(m/60), r=m%60;
  return [h&&`${h} h`,(r||!h)&&`${r} min`].filter(Boolean).join(' ');
}

// Cuánto tardaría la vuelta si se cancela en `now`: las horas que lleva, redondeadas
// hacia arriba, de 1 a REFIT_BACK_MAX.
export const backHours=(c,now=Date.now())=>Math.min(REFIT_BACK_MAX,Math.max(1,Math.ceil(Math.max(0,now-c.acceptedAt)/H)));

// Fragmentos de la bitácora, uno cada STEP horas del cambio ({to}: el casco nuevo con artículo; {de from}: «del Faro»).
// El de 12 h solo cuenta el primero.
export const REFIT_STORY=[
  'Los remolcadores acercan la nave al muelle orbital. Los técnicos sueltan los módulos uno a uno y los brazos del anillo los sujetan mientras retiran las placas {de from}.',
  'El casco nuevo ya está en el centro del anillo y {to} empieza a tomar forma. Hoy toca volver a colocar cada módulo en su sitio: el puente, los motores, la bodega, la antena, los camarotes y las cuatro cápsulas.',
];
const fill=(t,c)=>t.replace('{de from}',hullPrep(c.from,'de')).replace('{to}',HULLS[c.to].the);
// Un cambio de antes (de 48 h) no repite fragmentos: como mucho, uno por cada uno escrito.
const STEP=12, parts=(c)=>Math.min(REFIT_STORY.length,Math.max(1,Math.ceil(c.hours/STEP)));
const title=(c)=>`Muelle orbital: ${HULLS[c.from].name} → ${HULLS[c.to].name}`;

// Empieza a montar `id`. Devuelve el contrato, o null si no se puede (refitBlock dice por qué).
// `voting`: la alianza tiene un viaje en votación. No guarda.
export function startRefit(id,now=new Date(),{voting=false}={}){
  if(refitBlock(id,{voting})) return null;
  const sh=state.ship, q=hullQuote(id), end=new Date(now.getTime()+q.hours*H);
  subW('mc',q.mc); spend(q.mc,'yard',todayStr(now));
  if(!ownsHull(id)) sh.hulls[id]={worn:false};
  const c={id:uid(),kind:'refit',from:sh.hull,to:id,topic:'Muelle orbital',flavor:title({from:sh.hull,to:id}),quota:0,progress:0,
    reward:{mc:0},diff:'normal',urgent:false,hours:q.hours,paid:q.mc,first:q.first,
    acceptedOn:todayStr(now),acceptedAt:now.getTime(),endsOn:todayStr(end),endsAt:end.getTime(),told:0,back:false};
  sh.contract=c;
  tellRefit(now);
  return c;
}

// Los fragmentos que tocan: el primero al empezar (informe grande) y uno cada STEP horas.
// `told` cuenta los ya contados. La vuelta de una cancelación no cuenta nada.
export function tellRefit(now=new Date()){
  const c=state.ship.contract; if(!isRefit(c)||c.back) return;
  const due=Math.min(parts(c),Math.floor(Math.max(0,now.getTime()-c.acceptedAt)/(STEP*H))+1);
  for(;c.told<due;c.told++){
    const i=c.told, story=fill(REFIT_STORY[i]||REFIT_STORY[REFIT_STORY.length-1],c);
    if(i===0) logShip({kind:'refit',big:true,tone:'warn',title:title(c),story,
      lines:[`Pagas ${c.paid} ¢. El cambio estará listo en ${dayTxt(c.hours)}.`,
        'Mientras la nave esté en el muelle orbital no hay tablón, mercado ni astillero, y no puedes aceptar misiones ni viajar.']});
    else logShip({kind:'refit',title:`${title(c)} · parte ${i+1} de ${parts(c)}`,story});
  }
}

// Cancela el cambio: la nave vuelve a montar su casco de antes. Devuelve las horas
// que tarda, o null si no hay cambio que cancelar. No guarda.
export function cancelRefit(now=new Date()){
  const c=state.ship.contract; if(!isRefit(c)||c.back) return null;
  tellRefit(now);   // los fragmentos de lo que ya llevaba, antes de dar la vuelta
  const h=backHours(c,now.getTime()), end=new Date(now.getTime()+h*H);
  logShip({kind:'refit',tone:'warn',title:`Cambio cancelado: vuelta ${hullPrep(c.from,'a')}`,
    lines:[`Llevabas ${spanTxt(now.getTime()-c.acceptedAt)}. Tardaremos ${h} h en volver a montar ${HULLS[c.from].the}.`,
      `No se devuelven los ¢, pero ${HULLS[c.to].the} sigue en tu flota: podrás volver a pedirlo más adelante.`]});
  Object.assign(c,{back:true,backAt:now.getTime(),backH:h,endsAt:end.getTime(),endsOn:todayStr(end)});
  return h;
}

// Termina el cambio (o la vuelta) si se ha cumplido el plazo. Devuelve true si terminó. No guarda.
export function finishRefit(now=Date.now()){
  const sh=state.ship, c=sh.contract;
  if(!isRefit(c)||now<c.endsAt) return false;
  tellRefit(new Date(c.endsAt-1));   // los fragmentos que faltaran, por si la app estuvo cerrada
  sh.contract=null;
  const home=returnHome(), F=HULLS[c.from], T=HULLS[c.to];
  if(c.back){
    const q=hullQuote(c.to);
    logShip({kind:'refit',tone:'info',title:`Vuelta ${hullPrep(c.from,'a')} terminada`,
      lines:[`Sigue en tu flota: montar ${T.the} costará ${q.mc} ¢ y ${dayTxt(q.hours)}.`,home].filter(Boolean)});
  } else {
    sh.hull=c.to; sh.hulls[c.to]={worn:true};
    const lastFragment = c.told < parts(c) ? fill(REFIT_STORY[c.told]||REFIT_STORY[REFIT_STORY.length-1],c) : '';
    logShip({kind:'refit',big:true,tone:'win',title:c.first?`Casco nuevo: ${T.name}`:`De nuevo con ${T.the}`,
      story: lastFragment + (lastFragment ? '\n\n' : '') + `Los brazos del anillo se retiran y ${T.the} enciende ${c.first?'por primera vez ':''}sus luces de posición. La tripulación sube a bordo.`,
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
