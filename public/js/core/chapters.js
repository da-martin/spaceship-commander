/* Capítulos de historia en grupo (docs/plan-viajes.md, fase 6).
 *
 * La historia de cada sistema es de la alianza: un capítulo se propone y se
 * vota como un viaje, y los que dicen que sí salen juntos y reúnen una sola
 * cuota entre todos. El servidor lleva la cuenta y decide cuándo se termina;
 * aquí se aplica a tu partida lo que dice su foto:
 *
 * - la salida: tu misión en curso se cancela cobrando la parte hecha y empieza
 *   el contrato del capítulo (`group` es el id de la propuesta);
 * - la cuota y lo que lleva cada uno, para pintar la barra compartida;
 * - el final: cada participante cobra según lo aportado (lo suyo entre su parte), y la
 *   historia de la alianza pasa a ser la tuya;
 *
 * El final de Aquerón tiene dos versiones (docs/plan-aqueron.md, fase 4): salen
 * dos grupos y el primero que reúne su cuota decide el final. El otro llega
 * tarde (`status: 'lost'`): cobra la parte hecha y lee su propio texto. Toda la
 * alianza lee después el final que ganó (`a.endings`, que pasa a ser el tuyo).
 *
 * Cada capítulo puede traer una regla de historia (`traits`, rasgos de `kind: 'story'`) y sus
 * propias señales (`events`, core/beats.js) (docs/plan-viajes.md, «Capítulos jugables»).
 *
 * `c.progress` es solo lo tuyo (así deshacer, Motores y demás funcionan como en
 * cualquier misión) y `c.crew` lo de los demás, de la última foto. Nada de esto
 * guarda: lo hace quien lo llama. */
import { DIFFS, hasQuota, HORIZON_STRIKES, MISSION_BY_ID, STORY_FINAL_PTS, STORY_FINAL_WINDOW, STORY_PTS, STORY_WINDOW, threatFor, TRAITS, XP_CONTRACT } from '../config.js';
import { noteClues } from './aqueron.js';
import { beatLost, checkBeats } from './beats.js';
import { noteWin } from './cantina.js';
import { returnHome } from './crew.js';
import { chronicle } from './chronicle.js';
import { logShip } from './log.js';
import { cancelMissionLine, contractFrom, finishContract, hasTrait, logBoardNews, missionStory, rollMats, settleAdvance } from './missions.js';
import { legCount } from './route.js';
import { checkStrikes } from './strikes.js';
import { addXP } from './rewards.js';
import { herePrep } from './ship.js';
import { sysPrep } from '../systems.js';
import { hullSays } from './voice.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';
import { fmtEf, todayStr, uid } from '../util.js';

export const isGroup=(c)=>!!c?.group;
// El final es el último capítulo que no es epílogo: el epílogo, si lo hay, va
// después, con la cuota de un capítulo cualquiera.
export const isFinale=(sys,n)=>n===(SYSTEMS[sys]?.finale||0);
// Cuota por participante y días del capítulo `n` de `sys` (`window`: el tope de la experiencia de la tripulación).
export const chapterPts=(sys,n)=>isFinale(sys,n)?STORY_FINAL_PTS:STORY_PTS;
export const chapterWindow=(sys,n)=>isFinale(sys,n)?STORY_FINAL_WINDOW:STORY_WINDOW;
// `ending`: la versión del final, en los sistemas que lo tienen en varias (Aquerón).
export const chapterOf=(sys,n,ending=null)=>ending?SYSTEMS[sys]?.endings.find(m=>m.chapter===n&&m.ending===ending)||null:SYSTEMS[sys]?.story[n-1]||null;
// El capítulo que toca en el sistema en el que estás, o null si ya no quedan.
export const nextChapter=(sys=state.ship.system)=>chapterOf(sys,(state.ship.story[sys]||0)+1);

// Lo que lleva la barra: lo tuyo más lo de los demás (en un capítulo en grupo).
export const othersPts=(c)=>(c?.crew||[]).reduce((a,m)=>a+(m.me?0:m.points),0);
// Lo que pide por persona el capítulo en curso: la cuota entre los que siguen (los de antes del cambio, 50 / 75).
export const perHead=(c)=>{ const n=(c?.crew||[]).filter(m=>!m.left).length; return n>0?Math.round(c.quota/n):chapterPts(state.ship.system,c?.chapter); };
export const missionTotal=(c)=>isGroup(c)?Math.round((othersPts(c)+c.progress)*100)/100:c.progress;

// El contrato del capítulo `n` de `sys`, que sale a la hora del servidor. La
// paga es la de la cuota de una persona (no se multiplica ni se reparte); la
// cuota de la barra es la compartida.
// `pts`: lo que pide por persona (los que salieron antes del cambio, 50 / 75).
export function chapterContract(sys,n,t,quota,now=new Date(),pts=chapterPts(sys,n),ending=null){
  const ch=chapterOf(sys,n,ending); if(!ch) return null;
  const D=DIFFS.normal;
  const o={id:uid(),kind:'open',story:true,group:t,chapter:n,mid:ch.id,topic:ch.topic,flavor:ch.flavor,size:'mid',window:chapterWindow(sys,n),
    threat:threatFor(ch.topic,SYSTEMS[sys].inhabited),quota,diff:'normal',reward:{mc:Math.round(pts*12*D.pay),mats:rollMats(pts,D)},
    postedOn:todayStr(now),expiresOn:todayStr(now)};
  // la regla de historia del capítulo, fija y la misma para todos (docs/plan-viajes.md, «Capítulos jugables»)
  if(ch.traits?.length) o.traits=[...ch.traits];
  const c=contractFrom(o,now);
  delete c.postedOn; delete c.expiresOn;
  c.crew=[];
  // Los impactos van por la barra compartida, pero se cuentan por la cuota de una persona: cada uno
  // recibe los mismos, seáis los que seáis (core/strikes.js, docs/plan-impactos-tramos.md).
  // Cerca del horizonte, un 50 % más (9 en vez de 6).
  if(c.shield) c.strikes=Math.round(legCount(pts)*(hasTrait(c,'horizon')?HORIZON_STRIKES:1));
  // sus señales (core/beats.js): ninguna ha llegado todavía
  if(ch.events?.length) c.beats=0;
  return c;
}

// La foto dice quién va y cuánto lleva; lo tuyo se marca (`me`) y se cuenta
// aparte, porque lo de tu partida puede ir por delante de lo enviado.
const crewOf=(ch,me)=>ch.crew.map(m=>({name:String(m.name||''),points:+m.points||0,left:!!m.left,...(m.id===me?{me:true}:{})}));

// La hora del servidor, si la trae la foto.
const when=(t)=>Number.isFinite(+t)&&+t>0?+t:Date.now();

// Sales al capítulo: la misión en curso se cancela cobrando la parte hecha (y saldando
// el anticipo, si lo hay), como al zarpar, y su relato de entrada va a la bitácora.
// `back`: vuelves a un capítulo del que tu partida te sacó sin que el servidor
// lo supiera (rejoin): con lo que ya habías aportado y sin repetir la salida.
function depart(ch,me,back=false){
  const sh=state.ship, now=new Date(ch.departedAt), lines=[];
  let rew=null;
  const c=sh.contract;
  if(c){
    rew=finishContract(c.quota>0?Math.min(1,c.progress/c.quota):0,true);
    lines.push(cancelMissionLine(c,rew));
  }
  // la paga sale de la cuota del servidor entre los que siguen: así un capítulo que salió antes del cambio paga lo de antes
  const on=(ch.crew||[]).filter(m=>!m.left).length, per=on>0&&ch.quota>0?Math.round(ch.quota/on):undefined;
  const k=chapterContract(ch.system,ch.chapter,ch.id,ch.quota,now,per,ch.ending||null); if(!k) return null;
  k.crew=crewOf(ch,me);
  if(back) resume(k,ch,me);
  sh.contract=k;
  const m=MISSION_BY_ID[k.mid];
  if(back){
    logShip({kind:'mission',big:true,tone:'info',title:`De vuelta al capítulo ${ch.chapter}: ${m.title}`,rew:rew&&(rew.mc||Object.keys(rew.mats).length)?rew:null,
      lines:[...lines,`La alianza te seguía contando en el capítulo: vuelves con ${fmtEf(k.progress)} puntos aportados. Reunís ${ch.quota} puntos entre todos.`,...ruleLines(k)]});
    return k;
  }
  chronicle({k:'go',sys:ch.system,n:ch.chapter,at:when(ch.departedAt),crew:ch.crew.filter(x=>x.id!==me).map(x=>String(x.name||'')),...(ch.ending?{e:ch.ending}:{})});
  logShip({kind:'mission',big:true,tone:'info',title:`Capítulo ${ch.chapter}: ${m.title}`,story:m.brief||null,rew:rew&&(rew.mc||Object.keys(rew.mats).length)?rew:null,
    lines:[...lines,`La alianza sale en grupo: ${ch.crew.map(x=>x.name).join(', ')}. Reunís ${ch.quota} puntos entre todos.`,...ruleLines(k)]});
  return k;
}

// Al volver: lo tuyo es lo que ya sabe el servidor (si empezara de cero, el próximo envío
// lo bajaría), y lo que ya quedó atrás en la barra no se repite: las señales pasadas no
// llegan y los impactos pasados se cuentan como llegados, sin daño (core/strikes.js).
function resume(k,ch,me){
  k.progress=Math.max(0,+ch.crew.find(m=>m.id===me)?.points||0);
  delete k.struck;
  const evs=MISSION_BY_ID[k.mid]?.events;
  if(evs&&Number.isInteger(k.beats)) k.beats=evs.filter(e=>missionTotal(k)>=e.at*k.quota-1e-9).length;
}

// La regla de historia del capítulo, para la bitácora al salir.
export const chapterRules=(c)=>(c?.traits||[]).filter(k=>TRAITS[k]?.kind==='story');
const ruleLines=(c)=>chapterRules(c).map(k=>`Regla del capítulo: ${TRAITS[k].name}. ${TRAITS[k].desc}.`);

// Terminado: cada participante cobra según lo aportado y la historia avanza.
function finish(c,ch){
  const sh=state.ship, m=MISSION_BY_ID[c.mid];
  const per=perHead(c), frac=per>0?Math.min(1,Math.max(0,c.progress/per)):0;
  noteWin(c);   // en la cantina se comentará (core/cantina.js)
  const p=finishContract(frac,true); state.cmd.stats.missions++; p.xp=addXP(Math.round(XP_CONTRACT*per/60));
  sh.story[ch.system]=Math.max(sh.story[ch.system]||0,ch.chapter);
  if(ch.ending) sh.endings[ch.system]=ch.ending;   // el final es el tuyo: no hace falta contártelo otra vez (noteEnding)
  const end=isFinale(ch.system,ch.chapter);
  chronicle({k:'done',sys:ch.system,n:ch.chapter,at:when(ch.doneAt),...(ch.ending?{e:ch.ending}:{})});
  logShip({kind:'mission',big:true,tone:'win',title:end?`Historia completada: ${m.title}`:`Capítulo ${ch.chapter} completado: ${m.title}`,rew:p,story:missionStory(c,'win'),
    lines:[beatLost(c),'De vuelta '+herePrep('en'),hullSays('back'),returnHome()].filter(Boolean)});
  logBoardNews();
}

// La carrera del final: otro grupo ha llegado antes. Se cobra la parte hecha (lo
// tuyo de lo que pide a cada uno), sin daño a la reputación, y se lee el texto de
// quien llega tarde. El final que ganó llega después, como a toda la alianza (noteEnding), y
// las novedades del tablón, después de él (followChapter).
function lose(c,ch){
  const m=MISSION_BY_ID[c.mid], per=perHead(c), done=Math.min(c.progress,per);
  const rew=finishContract(per>0?Math.min(1,c.progress/per):0,false);
  logShip({kind:'mission',big:true,tone:'warn',title:`Otro grupo ha llegado antes: ${m?.title||c.topic}`,story:m?.lost||null,rew,
    lines:[`Cobras la parte hecha: ${fmtEf(done)}/${per}, sin daño a la reputación.`,beatLost(c),'De vuelta '+herePrep('en'),hullSays('back'),returnHome()].filter(Boolean)});
}

// El final de cada historia con varias versiones, de la foto (`a.endings`): pasa a
// ser el tuyo, y si es nuevo y no lo has jugado tú, se cuenta en la bitácora. Sin la
// migración el servidor no lo manda, y no se toca nada. Devuelve true si cambió algo.
function noteEnding(a){
  if(!a.endings||typeof a.endings!=='object') return false;
  const sh=state.ship, next=Object.fromEntries(Object.entries(a.endings).filter(([k,e])=>chapterOf(k,SYSTEMS[k]?.finale,e)));
  let out=false;
  for(const [k,e] of Object.entries(next)){
    if(sh.endings[k]===e) continue;
    const m=chapterOf(k,SYSTEMS[k].finale,e);
    chronicle({k:'end',sys:k,n:m.chapter,e});
    logShip({kind:'mission',big:true,tone:'win',title:`El final ${sysPrep(SYSTEMS[k],'de')}: ${m.title}`,story:m.win});
    out=true;
  }
  if(JSON.stringify(next)!==JSON.stringify(sh.endings)){ sh.endings=next; out=true; }
  return out;
}

// Se acabó sin ti (lo abandonaste en otro dispositivo, saliste de la alianza o
// abandonaron todos): vuelves sin cobrar, como al abandonar.
export function dropChapter(why){
  const sh=state.ship, c=sh.contract; if(!isGroup(c)) return false;
  sh.contract=null;
  sh.quit=c.group;   // terminado para ti: no se vuelve a él (follow)
  // el Anticipo se devuelve igual, pero sin daño a la reputación: no siempre ha dependido de ti
  if(c.advance) settleAdvance(c.advance.due,{voluntary:false});
  const m=MISSION_BY_ID[c.mid];
  logShip({kind:'mission',tone:'warn',title:`Capítulo ${c.chapter} abandonado: ${m?.title||c.topic}`,lines:[why,'De vuelta '+herePrep('en'),hullSays('back'),returnHome()].filter(Boolean)});
  return true;
}

// Aplica a tu partida la foto de la alianza (`a`, con `story` y `mine`); `me`
// es tu id. Devuelve qué pasó: 'go' (sales), 'back' (vuelves a uno del que tu partida te
// había sacado), 'done' (terminado y cobrado),
// 'cancel' o 'gone' (se acabó sin cobrar), 'quota' (cambió la barra), 'story'
// (solo la historia, o una pista nueva de Aquerón) o null. La pista, si la hay,
// va a la bitácora después del capítulo que la trae.
export function followChapter(a,me){
  const out=follow(a,me), clues=noteClues(), ended=noteEnding(a);   // la señal, antes que el final
  if(out==='lost') logBoardNews();
  return clues||ended?out||'story':out;
}
const busy=(c)=>!!c&&!hasQuota(c);   // un salto o el muelle orbital: no se interrumpen
function follow(a,me){
  const sh=state.ship;
  let out=null;
  if(a.story&&typeof a.story==='object'){
    const st=Object.fromEntries(Object.entries(a.story).filter(([k,n])=>Object.hasOwn(SYSTEMS,k)&&Number.isInteger(n)&&n>0));
    if(JSON.stringify(st)!==JSON.stringify(sh.story)){ sh.story=st; out='story'; }
  }
  // las rutas conocidas de la alianza (sin la migración 0015 la foto no las trae: se quedan las tuyas)
  if(Array.isArray(a.routes)){
    const r=[...new Set(a.routes.filter(k=>k!==HOME&&Object.hasOwn(SYSTEMS,k)))];
    if(JSON.stringify(r)!==JSON.stringify(sh.routes||[])) sh.routes=r;
  }
  const ch=a.mine, mine=ch&&ch.crew.find(m=>m.id===me);
  // La salida, una vez (sh.chapter guarda el último aplicado). Si con la app
  // cerrada el capítulo ya terminó, se sale y se cobra a la vez.
  // durante el salto o en el muelle orbital se espera: se sale al terminar, si el capítulo sigue
  if(ch&&sh.chapter!==ch.id&&!busy(sh.contract)&&!isGroup(sh.contract)){
    sh.chapter=ch.id;
    if(mine&&!mine.left&&ch.status!=='cancelled'&&depart(ch,me)) out='go';
  }
  // La vuelta: ya saliste a este capítulo y no tienes su contrato, pero el servidor te sigue
  // contando y no lo has dejado tú (`quit`). Pasaba cuando una foto vieja te sacaba (abajo).
  else if(ch&&sh.chapter===ch.id&&sh.quit!==ch.id&&ch.status==='sailing'&&mine&&!mine.left
    &&(sh.story[ch.system]||0)<ch.chapter&&!busy(sh.contract)&&!isGroup(sh.contract)&&depart(ch,me,true)) out='back';
  const c=sh.contract; if(!isGroup(c)) return out;
  // Una foto de antes de salir a tu capítulo no dice nada de él: la de otro dispositivo que
  // aún no se había puesto al día, o una respuesta lenta. Se espera a la siguiente.
  if(!ch||ch.id!==c.group&&!(+ch.departedAt>c.acceptedAt)) return out;
  if(ch.id!==c.group||!mine||mine.left){ dropChapter('Ya no vas en el capítulo de la alianza.'); return 'gone'; }
  if(ch.status==='cancelled'){ dropChapter('Todos lo han abandonado: el capítulo se cancela.'); return 'cancel'; }
  if(ch.status==='lost'){ lose(c,ch); return 'lost'; }
  const crew=crewOf(ch,me);
  if(c.quota!==ch.quota||JSON.stringify(crew)!==JSON.stringify(c.crew)){ c.quota=ch.quota; c.crew=crew; out=out||'quota'; }
  // lo que han avanzado los demás también trae las señales del capítulo y acerca la amenaza; al terminar llegan los impactos que falten
  if(ch.status!=='done') checkBeats(c);   // la que llegaría al terminar ya no da tiempo a contestarla
  checkStrikes(c);
  if(ch.status==='done'){ finish(c,ch); return 'done'; }
  return out;
}

// Sin alianza (te expulsaron o se disolvió), el capítulo en curso se acaba.
export const leftAlliance=()=>dropChapter('Ya no estás en la alianza: abandonas el capítulo.');

// Lo que tu partida tiene que enviar: tu total en el capítulo, como mucho la
// cuota, si no coincide con lo que ya sabe el servidor. null si no hay nada.
export function pointsToSend(a,me){
  const c=state.ship.contract, ch=a?.mine;
  if(!isGroup(c)||!ch||ch.id!==c.group||ch.status!=='sailing') return null;
  const mine=ch.crew.find(m=>m.id===me); if(!mine||mine.left) return null;
  const want=Math.min(c.progress,ch.quota);
  return Math.abs(want-mine.points)>1e-9?{tripId:ch.id,points:want}:null;
}
