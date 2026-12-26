/* Nave: nivel efectivo de los módulos, desgaste y reparación, esfuerzo del día. */
import { AREA_MOD, BERTHS, BOARD_BASE, CARGO_PUSH, DIFFS, EF_XP, ENGINE_PUSH, hasDeadline, hasQuota, HEAL, isAway, MEDIC_EXTRA_DAY, MISSION_BY_ID, missionXp, MODS, OFFER_PAY, payRound, PILOT_PROGRESS_DAY, RES, SELFHEAL, SIGNAL_DAY, SIGNAL_LV } from '../config.js';
import { noteClues } from './aqueron.js';
import { returnHome } from './crew.js';
import { emit } from './events.js';
import { chronicle } from './chronicle.js';
import { logShip } from './log.js';
import { finishContract, logBoardNews, missionStory, traitMult } from './missions.js';
import { checkLegs, finishLeg } from './route.js';
import { checkBeats } from './beats.js';
import { noteWin } from './cantina.js';
import { SPEC_PCT, hullManeuver } from './hulls.js';
import { hullPrep } from './refit.js';
import { addFatigue, undoFatigue } from './fatigue.js';
import { addOverload, undoOverload } from './overload.js';
import { unmarkDay } from './marked.js';
import { workFill, workUnmark } from './shipwork.js';
import { hullSays } from './voice.js';
import { addXP, perk, subW, subXP } from './rewards.js';
import { state } from '../store.js';
import { HOME, sysOf, sysPrep } from '../systems.js';
import { dayParse, fmtN, listY, plural, todayStr } from '../util.js';

export const mod=(k)=>state.ship.modules[k];
export const eff=(k)=>mod(k).lv*mod(k).cond/100;   // niveles efectivos: el bonus baja con el estado
export const boardCap=()=>BOARD_BASE+Math.floor(eff('bridge'));
export const enginePush=()=>1+ENGINE_PUSH*eff('engines');            // avance por punto en las misiones sin plazo
const r2=(v)=>Math.round(v*100)/100;   // el avance con Motores lleva centésimas: con décimas, 0,5 × 1,08 se quedaría en 0,5
export const cargoMult=()=>1+CARGO_PUSH*eff('cargo');
export const offerPayMult=()=>1+OFFER_PAY*eff('comms');              // paga de las ofertas nuevas con la Antena
// Literas: las hay según el nivel de los Camarotes, así que el desgaste nunca
// echa a nadie de la nave. Lo que sí hace es dejar inservibles las que pasan
// del nivel efectivo: con los Camarotes dañados no se contrata en ellas.
export const berths=()=>BERTHS+mod('quarters').lv;
export const berthsUsable=()=>BERTHS+Math.floor(eff('quarters'));
export const repDamaged=(day=todayStr())=>!!state.ship.board.repUntil&&day<=state.ship.board.repUntil;
export const baseSignal=()=>SIGNAL_DAY+SIGNAL_LV*eff('comms');                      // misiones al día
export const signalRate=(day)=>baseSignal()*(repDamaged(day)?0.5:1);              // con mala reputación, a la mitad
export const msLeft=(c)=>c.endsAt-Date.now();   // el plazo corre en horas reales desde que se acepta

// módulo afectado por un item: el de su área si está construido, si no uno general
export function areaModFor(x){ for(const a of x.areas||[]){ const k=AREA_MOD[a]; if(k&&mod(k).lv>0) return k; } return null; }
export const builtGeneral=()=>Object.keys(MODS).filter(k=>MODS[k].kind==='gen'&&mod(k).lv>0);
// `to`: el módulo que lo recibe, si ya está decidido (Punto débil).
export function wear(x,n,to=null){
  n=Math.round(n*(1-perk('engineer')));
  let k=to||areaModFor(x);
  if(!k){ const g=builtGeneral(); if(!g.length) return; k=g[state.ship.rot++%g.length]; }
  const before=mod(k).cond; mod(k).cond=Math.max(0,before-n);
  return before>mod(k).cond?{k,n:before-mod(k).cond}:null;
}
// Punto débil: el módulo construido con menos estado, general o de área. Los que están a 0 no
// cuentan (absorberían los impactos sin daño); si hay empate, se turnan. null si no queda ninguno.
export function weakestMod(){
  const ks=Object.keys(MODS).filter(k=>mod(k).lv>0&&mod(k).cond>0); if(!ks.length) return null;
  const min=Math.min(...ks.map(k=>mod(k).cond)), low=ks.filter(k=>mod(k).cond===min);
  return low.length>1?low[state.ship.rot++%low.length]:low[0];
}
// Contador diario de los roles con tope (docs/plan-equilibrio.md, fase 2): Progresos
// pagados por Pilotaje y puntos curados por Mantenimiento. Reinicio diferido por
// fecha, como la fatiga y la sobrecarga.
export function roleDay(day=todayStr()){
  const r=state.ship.roleDay;
  if(!r||r.day!==day){ const n={day,pilot:0,medic:0}; state.ship.roleDay=n; return n; }
  return r;
}
// Pilotaje: ¢ que paga un Progreso (0 sin Pilotaje, con la tripulación cansada o si
// ya se pagaron PILOT_PROGRESS_DAY Progresos hoy). Cada Progreso pagado suma al tope.
export function pilotProgressPay(day=todayStr()){
  const pm=perk('pilot'); if(!(pm>0)) return 0;
  const r=roleDay(day);
  if(r.pilot>=PILOT_PROGRESS_DAY) return 0;
  r.pilot++;
  return pm;
}
// Completar cura solo el módulo del área de lo completado, si está construido. Sin área, o con
// su módulo sin construir, no cura nada: los generales, que son los que golpea la amenaza, se
// reparan en el astillero, con la Enfermería, Ingeniería, las paradas técnicas o los aliados
// (docs/plan-impactos-tramos.md, fase 3). Mantenimiento es una cura extra aparte (medicHeal).
export function healFor(x,ef=1){
  const k=areaModFor(x); if(!k) return null;
  const before=mod(k).cond; mod(k).cond=Math.min(100,before+Math.round(HEAL*ef));
  return mod(k).cond>before?{k,n:mod(k).cond-before}:null;
}
// Mantenimiento: cura extra al módulo más dañado (general o de área) por tarea o
// hábito completado, 1/2/3/4 puntos según nivel, con tope diario de MEDIC_EXTRA_DAY.
// Cuenta solo los puntos curados de verdad. Devuelve {k,n,day} o null.
export function medicHeal(day=todayStr()){
  const n=Math.round(perk('medic')); if(!(n>0)) return null;
  const r=roleDay(day), left=MEDIC_EXTRA_DAY-r.medic; if(!(left>0)) return null;
  const h=repairWorst(Math.min(n,left)); if(!h) return null;
  r.medic+=h.n;
  return {...h,day};
}

// El módulo construido con menos estado gana `n` puntos, sin pasar de 100. Devuelve {k,n} o null.
// Lo usan la Enfermería, la Parada técnica y la Reparación de emergencia.
export function repairWorst(n){
  const hurt=Object.keys(MODS).filter(k=>mod(k).lv>0&&mod(k).cond<100);
  if(!hurt.length||!(n>0)) return null;
  const k=hurt.reduce((a,b)=>mod(b).cond<mod(a).cond?b:a), before=mod(k).cond;
  mod(k).cond=Math.min(100,before+n);
  return {k,n:mod(k).cond-before};
}
export function selfHeal(){ repairWorst(Math.round(SELFHEAL*eff('health'))); }

// Suma puntos de esfuerzo al día y a la misión en curso (solo lo hecho dentro
// de su plazo, si lo tiene). Devuelve el id de la misión si contó, para poder restarlo.
// En las misiones con tamaño (las sin plazo de ahora) los Motores y los rasgos cambian el avance;
// lo que contó se guarda en `g.cef` para que deshacer reste exactamente eso.
// `src`: de dónde llega ({kind:'task'|'habit', diff, mk}), para los rasgos. `mk`: el día en
// que se marcó, si se paga otro (lo liberado del reactor).
// `calm`: no cansa (lo que se libera solo al llegar de un salto).
export function addEffort(ef,day=todayStr(),g=null,src={}){
  const sh=state.ship;
  sh.activity[day]=r2((sh.activity[day]||0)+ef);
  if(!src.calm) addFatigue(ef,day);
  return addMissionEffort(ef,day,g,src);
}
// El capítulo final en grupo de un sistema con varios finales (la carrera de Aquerón).
const isRace=(c)=>!!(c.group&&MISSION_BY_ID[c.mid]?.ending);
// Solo el avance de la misión en curso, sin la actividad del día: lo usan los
// toques repetidos de un hábito libre, que cuentan para la misión y nada más.
export function addMissionEffort(ef,day=todayStr(),g=null,src={}){
  const c=state.ship.contract;
  if(src.jump) return null;   // ya contó al marcarlo, con la primera versión de la rutina de salto
  if(c?.kind==='jump') return workFill(day,ef);   // en un salto, llena la rutina de salto (core/shipwork.js)
  // lo de hoy cuenta hasta la hora del plazo; lo de días pasados (repaso de ayer) si ese día empezó antes del plazo
  if(!hasQuota(c)||(c.acceptedOn||'')>day) return null;   // el muelle orbital no tiene cuota
  if(hasDeadline(c)&&(day===todayStr()?Date.now()>=c.endsAt:dayParse(day).getTime()>=c.endsAt)) return null;
  // la carrera del final de Aquerón: lo guardado en el reactor antes de salir no mueve la barra (sí paga)
  if(isRace(c)&&(src.mk||day)<c.acceptedOn) return null;
  let cef=c.size?r2(ef*enginePush()*Math.max(0,1+hullManeuver()/100)*traitMult(c,src,day)):ef;
  // Doble turno (fase E): lo próximo que se completa cuenta ×2. Solo lo que se puede deshacer (con `g`).
  if(c.size&&c.boost&&g){ cef=r2(cef*2); c.boost=false; g.boost=true; }
  const added=c.size?cef:ef;
  c.progress=r2(c.progress+added);
  if(g&&c.size) g.cef=cef;
  if(c.daily) c.daily[day]=r2((c.daily[day]||0)+cef);
  addOverload(added,day);   // más de 20 pts de avance en misión hoy sobrecargan la nave
  checkLegs(c);   // rutas por etapas: tramos terminados y punto de ruta
  checkBeats(c);  // capítulos: sus señales (core/beats.js)
  finishIfDone(day);
  return c.id;
}
// Si la misión en curso ya reúne su cuota, la cobra y vuelve. También tras elegir un tramo
// más corto. `day`: cuándo se hizo lo último (para la fecha de la crónica).
export function finishIfDone(day=todayStr()){
  const sh=state.ship, c=sh.contract;
  // un capítulo en grupo lo termina el servidor, al reunir entre todos la cuota (core/chapters.js)
  if(!hasQuota(c)||c.group||!(c.quota>0)||c.progress<c.quota) return false;
  // cuándo se hizo: lo del repaso de ayer, como hecho al empezar ese día
  const when=day===todayStr()?Date.now():dayParse(day).getTime();
  finishLeg(c);   // el último tramo da lo suyo (material, reparación) antes de cobrar
  noteWin(c,day);   // en la cantina se comentará (core/cantina.js)
  const p=finishContract(1,true); state.cmd.stats.missions++; p.xp=addXP(missionXp(c));
  const ch=c.story&&MISSION_BY_ID[c.mid];   // capítulo de historia: el siguiente llega al tablón
  if(ch?.system){ sh.story[ch.system]=Math.max(sh.story[ch.system]||0,ch.chapter); chronicle({k:'done',sys:ch.system,n:ch.chapter,at:when}); }
  logShip({kind:'mission',big:true,tone:'win',title:ch?`Capítulo ${ch.chapter} completado: ${ch.title}`:`Misión ${c.topic} (${(DIFFS[c.diff]||DIFFS.normal).name.toLowerCase()}) completada`,rew:p,story:missionStory(c,'win'),lines:[...(p.spec?[`Especialidad ${hullPrep(p.spec,'de')}: +${SPEC_PCT} % de ¢`]:[]),...(p.academy?[`Academia de la nave insignia: +${p.academy} XP a cada tripulante con contrato.`]:[]),...(ch?[]:[hullSays('report')]),...(isAway(c)?['De vuelta '+herePrep('en'),hullSays('back'),returnHome()].filter(Boolean):[])]});
  if(ch) noteClues();
  logBoardNews();
  emit('missionWon',c);
  return true;
}
// `day`: el día en que se hizo (ayer, si llega desde el repaso de ayer). `kind`: 'task' o 'habit'.
// Las acciones rápidas del Focus cuentan como tareas fáciles.
// Paga con el valor fijado al marcar (g.v; lo de antes de guardar cada valor no lo tiene: g.ef).
// El material ya lo ha dado quien llama (core/material.js), Prospección incluida.
export const valOf=(g)=>g.v??g.ef??1;
export function onComplete(x,g,day=todayStr(),kind='task'){
  const ef=g.ef??1, v=valOf(g); g.day=day; g.at=Date.now();   // at: cuándo se marcó (lo recién marcado se queda a la vista)
  const h=healFor(x,v); if(h) g.heal=h;
  const mh=medicHeal(day); if(mh) g.medic=mh;
  const c=addEffort(v,day,g,{kind,diff:x.kind==='acc'?'easy':(x.diff||'normal'),mk:g.mk||day,jump:g.jump,calm:g.calm,...(kind==='habit'?{type:x.type}:{})}); if(c) g.c=c;
  g.xp=addXP(payRound(EF_XP*v,ef));
}
export function onUndo(g){
  if(!g) return;
  const sh=state.ship, t=g.day||todayStr();
  sh.activity[t]=Math.max(0,r2((sh.activity[t]||0)-valOf(g)));
  if(!g.calm) undoFatigue(valOf(g),t);
  if(g.v!=null) unmarkDay(g.mk||t,g.ef);   // los puntos son del día marcado (con el reactor, puede no ser el de pagar)
  workUnmark(g.jump,valOf(g));
  if(g.bonus&&g.res) subW(g.res,g.bonus);   // Prospección de antes de la barra
  if(g.xp) subXP(g.xp);
  if(g.heal) mod(g.heal.k).cond=Math.max(0,mod(g.heal.k).cond-g.heal.n);
  if(g.medic){
    mod(g.medic.k).cond=Math.max(0,mod(g.medic.k).cond-g.medic.n);
    const r=sh.roleDay;
    if(r?.day===(g.medic.day||t)) r.medic=Math.max(0,r.medic-g.medic.n);
  }
  undoMissionEffort(g,t);
}
// Resta de la misión lo que sumó addMissionEffort (g.c, g.cef, g.boost), si sigue en curso.
export function undoMissionEffort(g,t=g.day||todayStr()){
  const c=state.ship.contract;
  if(g.c&&c?.kind==='jump'){ workUnmark(g.c,valOf(g)); return; }
  if(g.c&&c?.id===g.c){
    const lost=g.cef??valOf(g);
    c.progress=Math.max(0,r2(c.progress-lost));
    if(c.daily&&g.cef!=null&&c.daily[t]>0){ c.daily[t]=r2(c.daily[t]-g.cef); if(!(c.daily[t]>0)) delete c.daily[t]; }
    undoOverload(lost,t);
    if(g.boost) c.boost=true;   // el Doble turno vuelve a esperar
  }
}

export const rewardText=(r)=>[`${fmtN(r.mc)} ¢`,...Object.entries(r.mats||{}).map(([k,n])=>`${n} ${RES[k].sym}`)].join(' + ');
// Solo lo que bajó en neto, ya contada la Enfermería: si se compensa, no hay noticia.
export function logWear(before,miss){
  const hit=Object.keys(MODS).filter(k=>mod(k).cond<before[k]);
  if(!hit.length) return;
  const why=[miss.habits&&plural(miss.habits,'hábito sin cumplir','hábitos sin cumplir'),miss.putOff&&plural(miss.putOff,'hábito pospuesto','hábitos pospuestos'),miss.tasks&&plural(miss.tasks,'tarea atrasada','tareas atrasadas')].filter(Boolean);
  logShip({kind:'wear',tone:'warn',title:`Desgaste en ${plural(hit.length,'módulo','módulos')}`,
    lines:[hit.map(k=>`${MODS[k].name} ${before[k]} → ${mod(k).cond} %`).join(', '),...(why.length?['Por '+listY(why)]:[])]});
}
// El sistema en el que está la nave, y su nombre con preposición: herePrep('en') → «en el Sistema Madre».
export const here=()=>sysOf(state.ship.system);
export const herePrep=(prep)=>sysPrep(here(),prep);
// El puerto al que se vuelve: este sistema o, si no tiene muelles, el Sistema Madre.
export const portPrep=(prep)=>sysPrep(here().port?here():sysOf(HOME),prep);
