import { ADVANCE, ADVANCE_FEE, AGE_BONUS, DEAL_PAY, DIFFS, effOf, hasDeadline, hasQuota, HARD_HIT_MULT, HEAVY_P, HEAVY_P_ART, HIT, HORIZON_MULT, isAway, portKept, MATS, MISSION_BY_ID, OFFER_TTL, REGEN, REP_DAYS, RES, ROUTINE_MULT, ROUTINE_REST, RUSH_MIN, RUSH_START, RUSH_STEP, SHIELD_GAP, SHIELD_GAP_LOCK, SIZES, STORM_MISS, SWEEP_MC, threatFor, THREATS, TRAIT_ROLL, TRAITS, VEIN_PTS, WINDOW_MULT } from '../config.js';
import { gainCrewXp, missionCrewXp, returnHome } from './crew.js';
import { academyXp } from './flagship.js';
import { earn, spend } from './books.js';
import { chronicle } from './chronicle.js';
import { missedOn } from './habits.js';
import { logShip } from './log.js';
import { addW, subW } from './rewards.js';
import { boardCap, cargoMult, here, herePrep, mod, offerPayMult, signalRate } from './ship.js';
import { fmtCost, modCost } from './shipyard.js';
import { specMult } from './hulls.js';
import { hullSays } from './voice.js';
import { finishRefit, isRefit } from './refit.js';
import { arrive, isJump, tellJump } from './travel.js';
import { newRoute } from './route.js';
import { perHead } from './chapters.js';
import { MISSIONS } from '../missions.js';
import { state } from '../store.js';
import { addDays, dayParse, fDate, fmtEf, fmtN, pick, todayStr, uid } from '../util.js';

export const RECENT_MAX = 40;   // las últimas misiones que salieron en el tablón no vuelven a salir
// El relato de un final ('win' | 'partial' | 'fail'). Las misiones de antes del
// catálogo no traen `mid`: se buscan por su frase.
export function missionStory(c,kind){
  const m=MISSION_BY_ID[c?.mid]||MISSIONS.find(x=>x.flavor===c?.flavor);
  return m?.[kind]||null;
}

export function finishContract(frac, voluntary=true){
  const c=state.ship.contract; if(!c) return null;
  // la especialidad del casco (docs/plan-naves.md): +HULL_SPEC en las misiones de su tamaño o sus temas
  const spec=specMult(c);
  const p={mc:Math.floor(c.reward.mc*frac*cargoMult()*spec+1e-9),mats:{}};
  if(spec>1) p.spec=state.ship.hull;
  // Anticipo: se descuenta de lo que se cobra; lo que no llegue, del monedero (settleAdvance)
  const due=c.advance?.due||0, back=Math.min(due,p.mc);
  p.mc-=back;
  addW('mc',p.mc); earn(p.mc,'mission');
  for(const [k,n] of Object.entries(c.reward.mats||{})){ const q=Math.floor(n*frac); if(q){ addW(k,q); p.mats[k]=q; } }
  missionCrewXp(c,true);
  // Academia de la nave insignia: solo al completar una misión normal (no un capítulo, un
  // salto ni el muelle orbital), XP para cada tripulante con contrato.
  const ax=frac>=1&&hasQuota(c)&&!c.story&&!c.group?academyXp():0;
  if(ax&&gainCrewXp(state.ship.crew,ax).length) p.academy=ax;
  state.ship.contract=null;
  if(due){
    p.advance=due;
    const settled=settleAdvance(due-back,{back,voluntary});
    if(settled.short) p.advanceShort=settled.short;
  }
  return p;
}

// Texto de la misión cancelada al zarpar o salir a un capítulo: si el anticipo no se
// puede saldar, no promete que la reputación quede intacta.
export function cancelMissionLine(c,rew){
  const short=rew?.advanceShort;
  return `Misión ${c.topic} cancelada con ${fmtEf(c.progress)}/${c.quota}: cobras la parte hecha, ${short?`el anticipo no se puede saldar: faltan ${fmtN(short)} ¢, que quedan como deuda, y la reputación queda dañada`:'sin daño a la reputación'}.`;
}

/* ---------- Anticipo (Comercio, docs/plan-anticipo.md) ---------- */
// Lo que adelanta y lo que se descuenta al cobrar, para la recompensa base de `c`.
export function advanceQuote(c){
  const mc=Math.round((c?.reward?.mc||0)*ADVANCE);
  return {mc,due:Math.ceil(mc*(1+ADVANCE_FEE)-1e-9)};
}
// Paga del monedero `n` ¢ del anticipo (`back`: lo ya descontado de la paga, solo para la
// bitácora). Lo que no llegue queda como deuda, que bloquea el tablón hasta saldarla, y si
// el final fue cosa tuya (`voluntary`) la reputación queda dañada. No guarda.
export function settleAdvance(n,{back=0,voluntary=true}={}){
  const b=state.ship.board, paid=Math.min(Math.max(0,n),state.wallet.mc), short=Math.max(0,n-paid);
  if(paid){ subW('mc',paid); spend(paid,'debt'); }
  if(short){ b.debt=(b.debt||0)+short; if(voluntary) damageRep(addDays(todayStr(),REP_DAYS-1)); }
  logShip({kind:'mission',tone:short?'warn':'info',title:short?`Anticipo: devueltos ${back+paid} de ${fmtN(back+n)} ¢`:`Anticipo devuelto: ${fmtN(back+n)} ¢`,lines:[
    ...(back?[`${fmtN(back)} ¢ descontados de la paga`]:[]),
    ...(paid?[`${fmtN(paid)} ¢ del monedero`]:[]),
    ...(short?[`Faltan ${fmtN(short)} ¢: quedan como deuda. Hasta saldarla no puedes aceptar misiones del tablón.`]:[]),
    ...(short&&voluntary?[`Reputación dañada hasta el ${fDate(b.repUntil)}: la señal llega a la mitad.`]:[]),
  ]});
  return {paid,short};
}
export const advanceDebt=()=>state.ship.board.debt||0;
// Saldar la deuda del anticipo con lo que haya en el monedero. Devuelve lo pagado. No guarda.
export function payAdvanceDebt(){
  const b=state.ship.board, n=Math.min(advanceDebt(),state.wallet.mc);
  if(!(n>0)) return 0;
  subW('mc',n); spend(n,'debt'); b.debt-=n;
  return n;
}
export function pickDiff(keys=Object.keys(DIFFS)){
  let r=Math.random()*keys.reduce((a,k)=>a+DIFFS[k].w,0);
  for(const k of keys){ r-=DIFFS[k].w; if(r<0) return k; }
  return keys[keys.length-1];
}
// La misión se sortea del catálogo del sistema, entre las que no han salido hace poco ni están en el tablón o en curso.
export function pickMission(){
  const sh=state.ship, busy=new Set([...sh.recentMissions,...sh.board.offers.map(o=>o.mid),sh.contract?.mid]);
  const cat=here().missions;
  const free=cat.filter(m=>!busy.has(m.id));
  const m=pick(free.length?free:cat);
  sh.recentMissions=[...sh.recentMissions.filter(id=>id!==m.id),m.id].slice(-RECENT_MAX);
  return m;
}
export function pickSize(){
  let r=Math.random();
  for(const [k,S] of Object.entries(SIZES)){ r-=S.w; if(r<0) return k; }
  return 'mid';
}
// Rasgos (fase C): uno por casilla de TRAIT_ROLL, sin repetir, de los tipos que admite la casilla.
// En un sistema deshabitado (`inhabited` false) no salen los que suponen otras personas.
export function rollTraits(diff, inhabited=true){
  const out=[];
  for(const kinds of TRAIT_ROLL[diff]||TRAIT_ROLL.normal){
    const pool=Object.keys(TRAITS).filter(k=>kinds.includes(TRAITS[k].kind)&&!out.includes(k)&&(inhabited||!TRAITS[k].inhabited));
    if(pool.length) out.push(pick(pool));
  }
  return out;
}
// Las reglas de historia (`kind: 'story'`) hacen lo de otro rasgo (`as`) con su propio nombre:
// `traitKey` da el rasgo de la misión que hace lo de `k` (el suyo o una regla), para nombrarlo.
export const traitIs=(t,k)=>t===k||TRAITS[t]?.as===k;
export const traitKey=(c,k)=>c?.traits?.find(t=>traitIs(t,k))||null;
export const hasTrait=(c,k)=>!!traitKey(c,k);
// Moral alta (fase E): un rasgo adverso deja de contar hasta que tu avance llega a `suppress.until`
// (un tramo más desde que se usa; docs/plan-impactos-tramos.md).
export const suppressed=(c,k)=>c?.suppress?.trait===k&&(+c.progress||0)<c.suppress.until;
export const traitOn=(c,k)=>hasTrait(c,k)&&!suppressed(c,k);
const r2=(v)=>Math.round(v*100)/100;
// Contra reloj: lo que cuenta el día `day` de la misión `c` (el día en que sale es el primero).
export function rushMult(c,day=todayStr()){
  const d=c?.acceptedOn?Math.max(0,Math.round((dayParse(day)-dayParse(c.acceptedOn))/864e5)):0;
  return Math.max(RUSH_MIN,RUSH_START-RUSH_STEP*d);
}
// Contra reloj con el reactor: cuenta el día en que se marcó (`mk`), no el de liberar. Lo
// marcado antes de aceptar la misión cuenta lo mínimo, como lo que llega tarde: sin eso,
// guardar una semana y soltarla el primer día completaba la misión de golpe.
const rushAt=(c,mk)=>mk<(c?.acceptedOn||'')?RUSH_MIN:rushMult(c,mk);
// Cuánto cuenta para la misión lo que llega de `src` ({kind:'task'|'habit', diff, type, mk}) el día `day`.
// `type`: el de un hábito ('daily', 'weekly'…), para la Ruta diaria. `mk`: el día en que se marcó, si es otro.
export function traitMult(c,src={},day=todayStr()){
  const kind=src.kind==='habit'?'habit':'task', diff=src.diff||'normal';
  let m=1;
  for(const k of c?.traits||[]){
    const t=TRAITS[k]?.as||k;
    if(t==='horizon') m*=HORIZON_MULT;
    else if(t==='rush') m*=rushAt(c,src.mk||day);
    else if(t==='routine') m*=kind==='habit'&&src.type==='daily'?ROUTINE_MULT:ROUTINE_REST;
    else if(t==='solar'&&(diff==='hard'||diff==='epic')) m*=1.5;
    else if(t==='window'&&!(c.daily?.[day]>0)) m*=WINDOW_MULT;
    else if(t==='habits') m*=kind==='habit'?1.5:0.5;
    else if(t==='errands') m*=kind==='task'?1.5:0.5;
    else if(t==='armored'&&(diff==='micro'||diff==='easy')&&!suppressed(c,t)) m*=0.5;
  }
  return m;
}
// Tormenta iónica: una caída de un hábito negativo resta sus puntos a la misión. Devuelve
// lo que restó ({c,n}) para que deshacer la caída lo devuelva, o null.
export function stormLoss(h,day=todayStr()){
  const c=state.ship.contract;
  if(!traitOn(c,'storm')||hasDeadline(c)||(c.acceptedOn||'')>day) return null;
  const n=Math.min(c.progress,effOf(h)); if(!(n>0)) return null;
  c.progress=r2(c.progress-n);
  return {c:c.id,n};
}
export function stormUndo(x){ const c=state.ship.contract; if(x&&c?.id===x.c) c.progress=r2(c.progress+x.n); }
export function rollMats(quota,D){
  const n=Math.max(1,Math.round((+quota||0)/30));
  const mats={}; let units=D.mats;
  for(let i=0;i<n;i++) units+=1+Math.floor(Math.random()*3);
  for(let i=0;i<units;i++){ const k=pick(MATS); mats[k]=(mats[k]||0)+1; }
  return mats;
}
// Misión sin plazo: te saca del sistema como cualquier otra y termina al reunir la cuota (o al abandonarla).
// La cuota es la distancia fija de su tamaño, sin mirar tu ritmo. La paga por punto es la de
// una misión de 1 día y no sube con la espera. `window`: sus días a 10 puntos al día, el tope
// de la experiencia de la tripulación (core/crew.js). La Bodega se aplica al cobrar.
// `safe`: fácil o normal, para que el tablón nunca se quede solo con retos.
// Es la única oferta del tablón: ya no hay urgentes (docs/plan-sin-urgentes.md).
export function genOpenOffer(day,safe=false){
  const m=pickMission(), size=pickSize(), S=SIZES[size], inhabited=here().inhabited;
  const diff=safe?pickDiff(['easy','normal']):pickDiff(), D=DIFFS[diff];
  const quota=S.pts, mc=Math.round(quota*12*D.pay*offerPayMult());
  const mats=rollMats(S.pts,D), [tlo,thi]=OFFER_TTL;
  return {id:uid(),kind:'open',mid:m.id,topic:m.topic,flavor:m.flavor,size,window:S.days,threat:threatFor(m.topic,inhabited),traits:rollTraits(diff,inhabited),quota,diff,reward:{mc,mats},postedOn:day,expiresOn:addDays(day,tlo+Math.floor(Math.random()*(thi-tlo+1))-1)};
}
// Historia del sistema: sus capítulos ya no llegan al tablón. Son de la alianza
// y se proponen y se votan como un viaje (core/chapters.js).
// Las ofertas que ocupan hueco en el tablón (las de historia, que ya no llegan, no contaban).
export const slotsUsed=(b=state.ship.board)=>b.offers.filter(o=>!o.story).length;
// Al aceptar un capítulo (de los de antes, aceptados en solitario), su relato de entrada va a la bitácora.
export function onAccepted(c){
  const m=c?.story&&MISSION_BY_ID[c.mid];
  if(m){ chronicle({k:'go',sys:m.system,n:m.chapter,crew:[]}); logShip({kind:'mission',tone:'info',title:`Capítulo ${m.chapter}: ${m.title}`,story:m.brief||null}); }
  // la frase del casco al zarpar, en la bitácora sin aviso (el botón ya avisa)
  else if(c){
    const deal=state.ship.deal; state.ship.deal=false;   // contractFrom ya la ha sumado a la paga
    logShip({kind:'mission',tone:'info',title:`Zarpas: misión ${c.topic}`,lines:[deal&&`Estudio del destino: +${Math.round(DEAL_PAY*100)} % de paga`,hullSays('leave')].filter(Boolean),seen:true,read:true});
  }
}
// El contrato que sale de aceptar una oferta. Con plazo (solo las urgentes de antes), cada día son 24 h desde ahora.
export function contractFrom(o,now=new Date()){
  const c={...o,reward:{...o.reward,mc:offerMc(o)},acceptedOn:todayStr(now),acceptedAt:now.getTime(),progress:0};
  if(!hasDeadline(o)){
    // amenaza: el escudo empieza cargado y el primer impacto ya se sabe si será fuerte (core/strikes.js)
    if(THREATS[o.threat]) Object.assign(c,{shield:{armed:false,wait:0},heavy:Math.random()<heavyP(c),hits:0,blocked:0,struck:0});
    if(c.traits?.length) c.daily={};   // puntos que contaron cada día: Ventana de lanzamiento y Regenerativo
    const route=newRoute(c); if(route) c.route=route;   // rutas por etapas (fase D)
    return c;
  }
  const end=new Date(now); end.setDate(end.getDate()+o.days);
  return {...c,endsOn:todayStr(end),endsAt:end.getTime()};
}
// si en el tablón no queda ninguna fácil o normal (sin contar la historia), la que llega lo es
export function freshOffer(existing,day=todayStr()){
  const safe=!existing.some(o=>!o.story&&o.diff!=='hard');
  return genOpenOffer(day,safe);   // pickMission ya evita las del tablón y las recientes
}
export const offerAge=(o)=>Math.max(0,Math.round((dayParse(todayStr())-dayParse(o.postedOn))/864e5));
export const agedMc=(o)=>hasDeadline(o)?Math.round(o.reward.mc*(1+AGE_BONUS*offerAge(o))):o.reward.mc;   // la paga sube cada día que sigue en el tablón (las sin plazo, no)
// La paga de una oferta con el estudio del destino (core/shipwork.js), que se gasta al aceptar una (onAccepted).
// Los capítulos de historia ni lo usan ni lo gastan.
export const dealOn=(o)=>!!state.ship.deal&&!o.story;
export const offerMc=(o)=>dealOn(o)?Math.round(agedMc(o)*(1+DEAL_PAY)):agedMc(o);
// señal en tiempo real, simulada día a día: caducan las viejas y llegan nuevas mientras haya hueco
export function tickBoard(){
  const b=state.ship.board, now=Date.now();
  // Congelado hasta la Antena. Vaciar sigAt en cada tick es lo que evita que al
  // desbloquear se reproduzcan los días acumulados y entren varias de golpe:
  // la primera llamada tras abrirlo cae en la rama de «primera vez» de abajo.
  const c=state.ship.contract;
  if(!missionsUnlocked()||(c&&!hasQuota(c))){ b.sigAt=null; return; }   // también durante el salto y en el muelle orbital
  if(!b.sigAt){ b.sigAt=now; b.signal=1; }   // primera vez: una transmisión al momento
  let at=Math.min(now,Math.max(b.sigAt,now-7*864e5));
  for(;;){
    const day=todayStr(new Date(at)), end=Math.min(now,dayParse(addDays(day,1)).getTime()), n=b.offers.length;
    b.offers=b.offers.filter(o=>o.expiresOn>=day); b.news.lost+=n-b.offers.length;
    b.signal+=(end-at)/864e5*signalRate(day);
    while(b.signal>=1&&slotsUsed(b)<boardCap()){ b.signal-=1; b.offers.push(freshOffer(b.offers,day)); b.news.got++; }
    b.signal=Math.min(1,b.signal);   // tablón lleno: la barra espera al 100%
    at=end; if(at>=now) break;
  }
  b.sigAt=now;
}
// aviso de lo que llegó o caducó desde el último aviso (en misión se acumula hasta volver)
export function takeBoardNews(){
  const n=state.ship.board.news, r={got:n.got,lost:n.lost};
  n.got=n.lost=0;
  return (r.got||r.lost)?r:null;
}
export function boardText(r){
  const parts=[];
  if(r.got) parts.push(`${r.got} ${r.got===1?'transmisión nueva':'transmisiones nuevas'}`);
  if(r.lost) parts.push(`${r.lost} ${r.lost===1?'caducada':'caducadas'}`);
  return 'Tablón: '+parts.join(' · ');
}
export function boardNews(){ const r=takeBoardNews(); return r?boardText(r):null; }
export function logBoardNews(){ const r=takeBoardNews(); if(r) logShip({kind:'board',...r,title:boardText(r)}); }
export function damageRep(until){ const b=state.ship.board; if(!b.repUntil||b.repUntil<until) b.repUntil=until; }

// La misión vence a la hora exacta del plazo: se comprueba en cada tick y cada minuto.
// Solo las urgentes de antes tienen plazo (store.js les quita `urgent`): al vencer, cobran la parte hecha.
// Devuelve true si terminó. Sin repaso de ayer pendiente: lo marcado allí aún puede contar.
export function checkContractEnd(){
  const c=state.ship.contract;
  if(isJump(c)){ tellJump(); if(!arrive()) return false; tickBoard(); return true; }   // el salto: fragmentos diarios y llegada
  if(isRefit(c)){ if(!finishRefit()) return false; tickBoard(); return true; }   // el muelle orbital, igual
  if(!c||!hasDeadline(c)||Date.now()<c.endsAt) return false;
  tickBoard();
  const home=['De vuelta '+herePrep('en'),hullSays('back'),returnHome()].filter(Boolean);
  const p=finishContract(c.progress/c.quota,false);
  logShip({kind:'mission',big:true,tone:'warn',title:`Misión ${c.topic} expirada`,rew:p,story:missionStory(c,c.progress>0?'partial':'fail'),
    lines:[`Plazo agotado con ${fmtEf(c.progress)}/${c.quota}: cobras la parte hecha.`,...home]});
  return true;
}
// Amenaza (docs/plan-misiones.md, fase B): los impactos llegan a mitad de cada tramo
// (core/strikes.js, docs/plan-impactos-tramos.md). El daño es fijo, no depende del ritmo.
// Impactos duros: un 50 % más (redondeado a un punto entero).
export const hitOf=(c,heavy=c.heavy)=>Math.round((HIT[c.diff]||HIT.normal)*(heavy?2:1)*(traitOn(c,'hardhits')?HARD_HIT_MULT:1));
// Los impactos que deja pasar el escudo después de bloquear (Escudos restringidos: más).
export const shieldGap=(c)=>traitOn(c,'shieldlock')?SHIELD_GAP_LOCK:SHIELD_GAP;
// Veta rica: +1 material a la recompensa por cada VEIN_PTS puntos de tu avance. `c.vein` cuenta los
// ya dados, para que deshacer y volver a hacer no los repita. Devuelve cuántos ha dado. No guarda.
export function checkVein(c){
  if(!traitOn(c,'vein')) return 0;
  const n=Math.floor((+c.progress||0)/VEIN_PTS+1e-9); let got=0;
  while((c.vein||0)<n){
    c.vein=(c.vein||0)+1; got++;
    const k=pick(MATS); c.reward.mats=c.reward.mats||{}; c.reward.mats[k]=(c.reward.mats[k]||0)+1;
    logShip({kind:'mission',tone:'info',title:`${TRAITS[traitKey(c,'vein')].name}: +1 ${RES[k].sym} ${RES[k].name} a la recompensa`,lines:[`Llevas ${fmtEf(c.progress)} puntos de avance.`]});
  }
  return got;
}
export const heavyP=(c)=>traitOn(c,'artillery')?HEAVY_P_ART:HEAVY_P;
// La noche que cierra `day` en una misión sin plazo: ya no trae impacto, solo el Regenerativo
// (un día entero sin avance o con una caída de un hábito negativo hace retroceder la misión,
// una vez por noche), los hábitos sin cumplir de la Tormenta iónica y la limpieza de los días viejos. El día en que se acepta no cuenta.
export function missionNight(day){
  const c=state.ship.contract;
  if(!c||!hasQuota(c)||hasDeadline(c)||!c.daily||day<=c.acceptedOn) return;
  const fell=state.habits.some(h=>h.type==='neg'&&(h.log?.[day]||0)>0);
  if(traitOn(c,'regen')&&(!(c.daily[day]>0)||fell)&&c.progress>0){
    // en grupo, el 10 % de lo que te toca a ti (la cuota es la de todos) y lo pierde tu avance
    const n=Math.min(c.progress,r2((c.group?perHead(c):c.quota)*REGEN)); c.progress=r2(c.progress-n);
    logShip({kind:'mission',tone:'warn',title:`${TRAITS[traitKey(c,'regen')].name}: ${c.group?'tu avance':'la misión'} retrocede ${fmtEf(n)} ${n===1?'punto':'puntos'}`,lines:[fell?'Una caída en un hábito negativo.':'Un día entero sin avanzar.']});
  }
  // Tormenta iónica: cada hábito sin cumplir ese día resta la mitad de sus puntos (las caídas ya restaron al tocarlas)
  if(traitOn(c,'storm')&&c.progress>0){
    const miss=state.habits.filter(h=>missedOn(h,day)), n=Math.min(c.progress,r2(miss.reduce((a,h)=>a+effOf(h)*STORM_MISS,0)));
    if(n>0){
      c.progress=r2(c.progress-n);
      logShip({kind:'mission',tone:'warn',title:`${TRAITS[traitKey(c,'storm')].name}: ${c.group?'tu avance':'la misión'} retrocede ${fmtEf(n)} ${n===1?'punto':'puntos'}`,lines:[`${miss.length} ${miss.length===1?'hábito':'hábitos'} sin cumplir.`]});
    }
  }
  for(const d of Object.keys(c.daily)) if(d<addDays(day,-7)) delete c.daily[d];   // solo hacen falta los últimos días
}
// El escudo bloquea el siguiente impacto. Tras bloquear, deja pasar SHIELD_GAP impactos
// (`shield.wait` cuenta los que faltan). Desactivarlo no lo gasta.
export const shieldReady=(c)=>!!c?.shield&&!c.shield.armed&&!(c.shield.wait>0);
export function armShield(on=true){
  const c=state.ship.contract; if(!c?.shield) return false;
  if(on&&!shieldReady(c)) return false;
  c.shield.armed=on;
  return true;
}
// Atracado en el sistema: sin contrato, o con uno que no te saca de él. Fuera no hay tablón, mercado ni astillero.
export const docked=()=>!isAway(state.ship.contract);
// En puerto: atracado en un sistema con muelles. Donde no los hay (Aquerón, `port: false`)
// se vive como en misión: hay tablón, pero no mercado, astillero ni tripulantes nuevos,
// y quien termina contrato sigue a bordo hasta volver al Sistema Madre.
export const inPort=()=>docked()&&here().port;
// Puerto abierto para el mercado y la tripulación (contratar, despedir, desembarcar): en
// puerto o cambiando de casco en el muelle orbital. El astillero y el tablón siguen con inPort.
export const portOpen=()=>portKept(state.ship.contract)&&here().port;
// Por qué Starport no se puede usar ahora: 'away' (en misión o en un salto), 'noport'
// (en un sistema sin puerto, también de misión: se vuelve a él) o null si está abierto.
export function portClosed(){
  if(isJump(state.ship.contract)) return 'away';
  if(!here().port) return 'noport';
  return portOpen()?null:'away';
}
// Las misiones se abren con la Antena. La segunda condición evita dejar a nadie
// tirado a mitad de una misión si llegara con la Antena sin mejorar.
export const missionsUnlocked=()=>mod('comms').lv>=1||!!state.ship.contract;
export const missionHint=()=>`Mejora la Antena a nivel 1 para recibir misiones · ${fmtCost(modCost('comms'))}`;
// barrido de señal: paga lo que le falta a la barra y la transmisión llega ya
export const sweepCost=()=>Math.max(1,Math.ceil((1-state.ship.board.signal)*SWEEP_MC-1e-9));
