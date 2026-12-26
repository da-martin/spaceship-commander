/* El salto de un sistema a otro (docs/plan-viajes.md, fase 3).
 *
 * Es un contrato `kind: 'jump'` sin cuota que dura los días de salto. Al zarpar
 * se cancela la misión en curso (cobrando la parte hecha y saldando el anticipo,
 * si lo hay) y se vacía el tablón; cada 24 h llega un fragmento a la bitácora
 * y, al cumplirse el plazo, la nave llega: cambia de sistema y la señal arranca
 * con una transmisión al momento. Durante el salto no hay tablón, mercado ni
 * astillero (docked() es falso) y no se puede abandonar.
 *
 * Rutas conocidas (docs/plan-rutas-conocidas.md): cuando la alianza ya ha ido y ha
 * vuelto, el salto dura un 10 % (Aquerón, 24 h) y lleva `known: true`. La bitácora lo
 * cuenta en dos entradas: un resumen al zarpar y una llegada corta.
 *
 * Nadie llega aquí mientras TRAVEL_ON sea false. Lo lanza la alianza (fase 4):
 * followJump aplica el salto que votó, y joinAlliance lleva al que entra hasta
 * donde está ella. */
import { FLAGSHIP_JUMP_MAX, FLAGSHIP_ROOMS, hasQuota, NAV_JUMP, NAV_JUMP_MAX } from '../config.js';
import { noteArrival } from './cantina.js';
import { missionCrewXp, returnHome } from './crew.js';
import { emit } from './events.js';
import { chronicle } from './chronicle.js';
import { logShip } from './log.js';
import { cancelMissionLine, finishContract } from './missions.js';
import { bestLv } from './rewards.js';
import { releaseJump, workLeftover } from './shipwork.js';
import { state } from '../store.js';
import { HOME, SYSTEMS, durTxt, jumpRoute, routeOf, routeText, sysOf, sysPrep } from '../systems.js';
import { fmtEf, todayStr, uid } from '../util.js';

export const isJump=(c)=>c?.kind==='jump';
// Navegación (docs/plan-navegacion.md, fase 3): lo que acortan el salto los navegantes de las
// naves que zarpan (`navs`, el nivel del mejor de cada una), con tope. Con la sala de Navegación
// de la nave insignia (`room`, su nivel; docs/plan-nave-insignia.md) se suma su recorte, con un
// tope conjunto. La misma suma que navCut en src/alliance.js, que fija la llegada de la alianza.
export const navCut=(navs,room=0)=>Math.min(FLAGSHIP_JUMP_MAX,Math.min(NAV_JUMP_MAX,navs.reduce((a,n)=>a+(NAV_JUMP[n-1]||0),0))+(FLAGSHIP_ROOMS.nav.jump[room-1]||0));
const DAY=864e5, MIN=6e4;
// Lo que se ahorra en un salto que dura `ms` (sin Navegación) con el recorte `cut`, redondeado al minuto.
export const navSavedMs=(ms,cut)=>Math.round(ms*cut/MIN)*MIN;
export const navSaved=(days,cut)=>navSavedMs(days*DAY,cut);
// Lo que se ha ahorrado en un salto de la alianza: lo que tocaba (`ms`) menos lo que dura.
export const jumpSavedMs=(ms,from,to)=>Math.max(0,Math.round((ms-(to-from))/MIN)*MIN);
export const jumpSaved=(days,from,to)=>jumpSavedMs(days*DAY,from,to);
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
// `ends`: la hora de llegada que fija el servidor, la misma para toda la alianza; con
// ella, `known` dice si el servidor lo fijó por ruta conocida. Por tu cuenta, `routes`
// son las rutas que conoce la alianza (su foto). No guarda.
export function startJump(to,now=new Date(),{invite=false,ends=null,known=false,routes=[]}={}){
  const sh=state.ship, c=sh.contract, from=sh.system;
  const kr=ends?(known?[routeOf(from,to),routeOf(HOME,to)]:[]):(Array.isArray(routes)?routes:[]);
  const route=jumpRoute(from,to,kr);
  if(!route||(route.via&&!invite)||(c&&!hasQuota(c))) return null;   // ni saltando ni en el muelle orbital
  const lines=[];
  let rew=null;
  if(c){
    // la misión en curso se cancela cobrando la parte hecha, como al expirar
    rew=finishContract(c.quota>0?Math.min(1,c.progress/c.quota):0,true);
    lines.push(cancelMissionLine(c,rew));
  }
  const b=sh.board;
  b.offers=[]; b.signal=0; b.sigAt=null; b.news={got:0,lost:0};
  // Por ruta conocida dura `route.ms`; si no, sus días de calendario, como siempre.
  const days=route.days, kn=route.known, base=kn?route.ms:days*DAY, end=new Date(now);
  if(kn) end.setTime(now.getTime()+route.ms); else end.setDate(end.getDate()+days);
  // Con la hora del servidor (el salto de la alianza), ya viene acortado por los navegantes de
  // todos; por tu cuenta, lo acorta el tuyo.
  const saved=ends?(route.via?0:jumpSavedMs(base,now.getTime(),ends)):navSavedMs(base,navCut([bestLv('navigator')].filter(Boolean)));
  if(ends) end.setTime(ends); else end.setTime(end.getTime()-saved);
  if(route.via) lines.push(routeText(from,to,kr));
  if(saved>=MIN) lines.push(`Navegación acorta el salto: llegada ${savedTxt(saved)} antes.`);
  const j={id:uid(),kind:'jump',from,to,topic:'Salto',flavor:jumpTitle({to}),days,quota:0,progress:0,
    reward:{mc:0},diff:'normal',acceptedOn:todayStr(now),acceptedAt:now.getTime(),endsOn:todayStr(end),endsAt:end.getTime(),told:0,
    ...(route.via?{via:route.via,leg:route.legs[0]}:{}),...(kn?{known:true}:{})};
  sh.contract=j;
  tellJump(now,{rew:rew&&(rew.mc||Object.keys(rew.mats).length)?rew:null,lines});
  return j;
}

// Los fragmentos que tocan: el primero al zarpar (informe grande) y uno cada 24 h.
// `told` cuenta los ya contados, así que varios días sin abrir no repiten ni saltan ninguno.
// Por ruta conocida, solo la del zarpar, con el resumen del viaje (`known.go` del destino;
// para volver, el del Sistema Madre).
export function tellJump(now=new Date(),first={}){
  const c=state.ship.contract; if(!isJump(c)) return;
  if(c.known){
    if(c.told>0) return;
    c.told=1;
    logShip({kind:'travel',big:true,tone:'warn',title:jumpTitle(c)+' · ruta conocida',story:sysOf(c.to).known.go||null,rew:first.rew||null,
      lines:[...(first.lines||[]),`Ruta conocida: llegada en ${durTxt(c.endsAt-c.acceptedAt)}. Durante el salto no hay tablón, mercado ni astillero.`]});
    return;
  }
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
  const released=releaseJump(c), left=workLeftover(c);   // antes de cerrar el salto: llenan su barra (core/shipwork.js)
  sh.contract=null;
  sh.system=Object.hasOwn(SYSTEMS,c.to)?c.to:HOME;
  const sys=sysOf(sh.system), b=sh.board, after=sys.after[sh.endings[sys.id]];
  b.offers=[]; b.signal=0; b.sigAt=null;   // tickBoard da la primera transmisión al momento
  if(chronicle({k:'arrive',sys:sh.system,at:c.endsAt})) noteArrival(sh.system);   // la primera vez, se comentará en la cantina
  // Por ruta conocida, la llegada corta (la del final, si lo hay); si no, el relato de llegada.
  const story=c.known?after?.known?.arrive||sys.known.arrive||sys.intro:after?.intro||sys.intro;
  logShip({kind:'travel',big:true,tone:'win',title:'Llegada '+sysPrep(sys,'a'),quote:sys.quote||null,story:story||null,
    lines:[released,left,returnHome()].filter(Boolean)});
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
  return startJump(j.to,new Date(j.departedAt),{invite:true,ends:j.arrivesAt,known:!!j.known});
}

// Una propuesta de viaje o de capítulo `t` (de la foto): quien la propuso ya dijo que sí al
// proponerla, así que no vota; para echarse atrás, la retira. Solo si su sí sigue en pie: una
// propuesta antigua en la que cambió el voto se vota como cualquiera.
export const proposedByMe=(t,me)=>!!t&&t.proposedBy===me&&t.votes?.[me]==='yes';

// Lo que de la vista de la alianza `a` depende de la hora y no de la foto: si está saltando (el
// túnel de la nave insignia, sin viajes ni historia que proponer) y si su nave insignia va de
// camino. Cambia al llegar, aunque la foto siga igual: entonces la vista se vuelve a pintar
// (ui/alliance-view.js, tickAlliance).
export const allyPhase=(a,now=Date.now())=>[
  a?.jump&&a.jump.arrivesAt>now?'jump:'+a.jump.id:'',
  a?.flagship&&a.flagship.launchedAt!=null&&a.flagship.arrivesAt>now?'flag':'',
].join('|');
// Adónde hay que ir para estar con la alianza `a` (de la foto, o de una
// invitación): su destino si está en pleno salto; si no, su sistema.
export const allianceTarget=(a,now=Date.now())=>a.jump&&a.jump.arrivesAt>now?a.jump.to:a.bound||a.system;
// Al entrar en una alianza que está en otro sistema, saltas hasta ella con tus
// propios días, dando el rodeo si hace falta, y con las rutas que ella conoce
// (docs/plan-rutas-conocidas.md). Su último salto no es tuyo.
// Devuelve el contrato de salto, o null si ya estás allí. No guarda.
export function joinAlliance(a,now=new Date()){
  const sh=state.ship;
  if(a.jump) sh.trip=a.jump.id;
  if(isJump(sh.contract)) return null;
  const to=allianceTarget(a,now.getTime());
  if(!to||to===sh.system) return null;
  return startJump(to,now,{invite:true,routes:Array.isArray(a.routes)?a.routes:[]});
}
