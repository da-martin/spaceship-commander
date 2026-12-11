/* El salto de un sistema a otro (docs/plan-viajes.md, fase 3).
 *
 * Es un contrato `kind: 'jump'` sin cuota que dura los días de salto. Al zarpar
 * se cancela la misión en curso (cobrando la parte hecha y sin dañar la
 * reputación) y se vacía el tablón; cada 24 h llega un fragmento a la bitácora
 * y, al cumplirse el plazo, la nave llega: cambia de sistema y la señal arranca
 * con una transmisión al momento. Durante el salto no hay tablón, mercado ni
 * astillero (docked() es falso) y no se puede abandonar.
 *
 * Nadie llega aquí mientras TRAVEL_ON sea false. Lo lanza la alianza (fase 4):
 * followJump aplica el salto que votó, y joinAlliance lleva al que entra hasta
 * donde está ella. */
import { hasQuota, NAV_JUMP, NAV_JUMP_MAX } from '../config.js';
import { missionCrewXp, returnHome } from './crew.js';
import { emit } from './events.js';
import { chronicle } from './chronicle.js';
import { logShip } from './log.js';
import { finishContract } from './missions.js';
import { bestLv } from './rewards.js';
import { state } from '../store.js';
import { HOME, SYSTEMS, jumpRoute, routeText, sysOf, sysPrep } from '../systems.js';
import { fmtEf, todayStr, uid } from '../util.js';

export const isJump=(c)=>c?.kind==='jump';
// Navegación (docs/plan-navegacion.md, fase 3): lo que acortan el salto los navegantes de las
// naves que zarpan (`navs`, el nivel del mejor de cada una), con tope. La misma suma que
// navCut en src/alliance.js, que fija la llegada de la alianza.
export const navCut=(navs)=>Math.min(NAV_JUMP_MAX,navs.reduce((a,n)=>a+(NAV_JUMP[n-1]||0),0));
const DAY=864e5, MIN=6e4;
// Lo que se ahorra en un salto de `days` días con el recorte `cut`, redondeado al minuto.
export const navSaved=(days,cut)=>Math.round(days*DAY*cut/MIN)*MIN;
// Lo que se ha ahorrado en un salto de la alianza: los días que tocaban menos lo que dura.
export const jumpSaved=(days,from,to)=>Math.max(0,Math.round((days*DAY-(to-from))/MIN)*MIN);
// «29 min», «5,8 h»
export const savedTxt=(ms)=>ms<36e5?`${Math.round(ms/MIN)} min`:`${fmtEf(Math.round(ms/36e5*10)/10)} h`;
export const jumping=()=>isJump(state.ship.contract);
// Fragmento del día `i` (desde 0): el del destino o, si no tiene, el del regreso
// al Sistema Madre. Un salto con rodeo cuenta primero el tramo hasta el Sistema Madre.
export function jumpFragment(c,i){
  const t=sysOf(c.to).travel, home=SYSTEMS[HOME].travel, leg=c.via?(+c.leg||0):0;
  if(i<leg) return home[i%home.length]||null;
  return t[i-leg]||home[i%home.length]||null;
}
const jumpTitle=(c)=>'Salto '+sysPrep(sysOf(c.to),'a');

// Zarpa hacia `to`. Devuelve el contrato de salto, o null si no se puede
// (sistema desconocido, ya estás allí o ya estás saltando). Entre dos sistemas
// que no son el Sistema Madre no hay ruta directa: solo al aceptar una invitación
// (`invite`) se salta dando el rodeo por él, con los dos tramos sumados.
// `ends`: la hora de llegada que fija el servidor, la misma para toda la alianza.
// No guarda.
export function startJump(to,now=new Date(),{invite=false,ends=null}={}){
  const sh=state.ship, c=sh.contract, route=jumpRoute(sh.system,to);
  if(!route||(route.via&&!invite)||(c&&!hasQuota(c))) return null;   // ni saltando ni en el muelle orbital
  const lines=[];
  let rew=null;
  if(c){
    // la misión en curso se cancela sin penalización: se cobra la parte hecha, como al expirar
    rew=finishContract(c.quota>0?Math.min(1,c.progress/c.quota):0);
    lines.push(`Misión ${c.topic} cancelada con ${fmtEf(c.progress)}/${c.quota}: cobras la parte hecha, sin daño a la reputación.`);
  }
  const b=sh.board;
  b.offers=[]; b.signal=0; b.sigAt=null; b.news={got:0,lost:0};
  const days=route.days, end=new Date(now); end.setDate(end.getDate()+days);
  // Con la hora del servidor (el salto de la alianza), ya viene acortado por los navegantes de
  // todos; por tu cuenta, lo acorta el tuyo.
  const saved=ends?(route.via?0:jumpSaved(days,now.getTime(),ends)):navSaved(days,navCut([bestLv('navigator')].filter(Boolean)));
  if(ends) end.setTime(ends); else end.setTime(end.getTime()-saved);
  if(route.via) lines.push(routeText(sh.system,to));
  if(saved>=MIN) lines.push(`Navegación acorta el salto: llegada ${savedTxt(saved)} antes.`);
  const j={id:uid(),kind:'jump',from:sh.system,to,topic:'Salto',flavor:jumpTitle({to}),days,quota:0,progress:0,
    reward:{mc:0},diff:'normal',acceptedOn:todayStr(now),acceptedAt:now.getTime(),endsOn:todayStr(end),endsAt:end.getTime(),told:0,
    ...(route.via?{via:route.via,leg:route.legs[0]}:{})};
  sh.contract=j;
  tellJump(now,{rew:rew&&(rew.mc||Object.keys(rew.mats).length)?rew:null,lines});
  return j;
}

// Los fragmentos que tocan: el primero al zarpar (informe grande) y uno cada 24 h.
// `told` cuenta los ya contados, así que varios días sin abrir no repiten ni saltan ninguno.
export function tellJump(now=new Date(),first={}){
  const c=state.ship.contract; if(!isJump(c)) return;
  const due=Math.min(c.days,Math.floor(Math.max(0,now.getTime()-c.acceptedAt)/864e5)+1);
  for(;c.told<due;c.told++){
    const i=c.told, story=jumpFragment(c,i);
    if(i===0) logShip({kind:'travel',big:true,tone:'warn',title:jumpTitle(c),story,rew:first.rew||null,
      lines:[...(first.lines||[]),`Llegada en ${c.days===1?'1 día':c.days+' días'}. Durante el salto no hay tablón, mercado ni astillero.`]});
    else logShip({kind:'travel',title:`${jumpTitle(c)} · día ${i+1} de ${c.days}`,story});
  }
}

// Llega al destino si se ha cumplido el plazo. Devuelve true si llegó. No guarda.
export function arrive(now=Date.now()){
  const sh=state.ship, c=sh.contract;
  if(!isJump(c)||now<c.endsAt) return false;
  tellJump(new Date(c.endsAt-1));   // los fragmentos que faltaran, por si la app estuvo cerrada
  missionCrewXp(c,true);
  sh.contract=null;
  sh.system=Object.hasOwn(SYSTEMS,c.to)?c.to:HOME;
  const sys=sysOf(sh.system), b=sh.board;
  b.offers=[]; b.signal=0; b.sigAt=null;   // tickBoard da la primera transmisión al momento
  chronicle({k:'arrive',sys:sh.system,at:c.endsAt});
  logShip({kind:'travel',big:true,tone:'win',title:'Llegada '+sysPrep(sys,'a'),quote:sys.quote||null,story:sys.after[sh.endings[sys.id]]?.intro||sys.intro||null,
    lines:[returnHome()].filter(Boolean)});
  emit('jumpArrived',c);
  return true;
}

// El salto que votó la alianza (`j`, el `jump` de su foto). Lo aplica una vez
// (state.ship.trip guarda el último aplicado) y solo si ya eras miembro al
// zarpar: quien entra después llega por su cuenta (joinAlliance), y su último
// salto queda marcado como visto. Sale a la hora
// del servidor, así que con la app cerrada puede llegar ya con el salto hecho.
// Devuelve el contrato de salto, o null si no había nada que hacer. No guarda.
export function followJump(j,joinedAt){
  const sh=state.ship;
  // Si aún vas de camino hacia la alianza (por una invitación), se aplica al llegar.
  // saltando o en el muelle orbital se espera: se aplica al terminar
  if(!j||sh.trip===j.id||(sh.contract&&!hasQuota(sh.contract))) return null;
  sh.trip=j.id;
  if(joinedAt>j.departedAt||!Object.hasOwn(SYSTEMS,j.to)) return null;
  return startJump(j.to,new Date(j.departedAt),{invite:true,ends:j.arrivesAt});
}

// Una propuesta de viaje o de capítulo `t` (de la foto): quien la propuso ya dijo que sí al
// proponerla, así que no vota; para echarse atrás, la retira. Solo si su sí sigue en pie: una
// propuesta antigua en la que cambió el voto se vota como cualquiera.
export const proposedByMe=(t,me)=>!!t&&t.proposedBy===me&&t.votes?.[me]==='yes';

// Adónde hay que ir para estar con la alianza `a` (de la foto, o de una
// invitación): su destino si está en pleno salto; si no, su sistema.
export const allianceTarget=(a,now=Date.now())=>a.jump&&a.jump.arrivesAt>now?a.jump.to:a.bound||a.system;
// Al entrar en una alianza que está en otro sistema, saltas hasta ella con tus
// propios días, dando el rodeo si hace falta. Su último salto no es tuyo.
// Devuelve el contrato de salto, o null si ya estás allí. No guarda.
export function joinAlliance(a,now=new Date()){
  const sh=state.ship;
  if(a.jump) sh.trip=a.jump.id;
  if(isJump(sh.contract)) return null;
  const to=allianceTarget(a,now.getTime());
  if(!to||to===sh.system) return null;
  return startJump(to,now,{invite:true});
}
