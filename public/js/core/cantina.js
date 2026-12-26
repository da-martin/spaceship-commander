/* La cantina y la cocina (docs/plan-cantina.md): gente con la que hablar. No dan nada: ni ¢, ni
 * méritos, ni material, ni experiencia.
 *
 * - La cantina, con el puerto abierto (portOpen): dos parroquianos al día, los mismos para todos
 *   los que estén en ese sistema. Se paga una ronda, una vez por sistema y día, y cada uno cuenta
 *   una historia, o un rumor de lo último que habéis hecho. Sin ¢ para la ronda, invita la casa.
 * - La cocina de la nave, con el puerto cerrado: una persona al día en misión, otra en un salto y
 *   otra en Aquerón, estéis en misión allí o no. Es gratis.
 *
 * En la partida, state.ship.cantina (normCantina, en store.js):
 *   heard  — ids de lo ya oído, lo más reciente al final: no se repite nada mientras quede algo por oír
 *   day    — el día de `rounds` y `galley`; al cambiar de día se vacían
 *   rounds — la ronda de cada sistema: {madre:{free, told:[{who, id}], ask:{who, id}}}; `ask`, si has
 *            preguntado allí por la señal, y a quién
 *   galley — lo de la cocina: {mission:{id, name, role}, jump:…}; name y role, si habló un contratado
 *   events — lo que ha pasado y aún no se ha comentado, con su día: {k:'mission', topic},
 *            {k:'chapter', who:[nombres]}, {k:'arrive', sys}, {k:'hull', hull} y {k:'flag'}
 * Los ids llevan el primer nombre de algunos parroquianos ('macario' es Samir): no se cambian, porque
 * están en `heard` y se volvería a contar lo ya oído.
 * Nada de esto guarda: lo hace quien lo llama. */
import BETELGEUSE from '../cantina/betelgeuse.js';
import CANOPO from '../cantina/canopo.js';
import MADRE from '../cantina/madre.js';
import UMBRAL from '../cantina/umbral.js';
import ZETA from '../cantina/zeta.js';
import { GALLEY_LINES, GALLEY_PEOPLE } from '../cantina/cocina.js';
import { EVENT_RUMORS, MISSION_RUMORS } from '../cantina/rumores.js';
import { SIGNAL_ANSWERS, SIGNAL_ASK } from '../cantina/senal.js';
import { HULLS, MISSION_BY_ID } from '../config.js';
import { spend } from './books.js';
import { portOpen } from './missions.js';
import { subW } from './rewards.js';
import { here } from './ship.js';
import { isJump } from './travel.js';
import { state } from '../store.js';
import { SYSTEMS } from '../systems.js';
import { addDays, hash01, todayStr } from '../util.js';

export const CANTINAS = {madre:MADRE, betelgeuse:BETELGEUSE, umbral:UMBRAL, zeta:ZETA, canopo:CANOPO};
export const PEOPLE_DAY = 2, RUMOR_DAYS = 7, EVENTS_MAX = 10, SIGNAL_GALLEY = 1/3;

const pickBy=(a,seed)=>a[Math.floor(hash01(seed)*a.length)];
// Vacía lo de otro día. Solo lo llama lo que escribe: pintar no toca la partida.
function openDay(day){
  const c=state.ship.cantina;
  if(c.day!==day){ c.day=day; c.rounds={}; c.galley={}; }
  return c;
}
function markHeard(id){ const c=state.ship.cantina; c.heard=[...c.heard.filter(x=>x!==id),id]; }
// Lo que toca de una lista: lo primero sin oír, en orden; si ya se ha oído todo, lo oído hace más.
function nextOf(list){
  const h=state.ship.cantina.heard;
  return list.find(x=>!h.includes(x.id))||[...list].sort((a,b)=>h.indexOf(a.id)-h.indexOf(b.id))[0];
}

/* ---------- la señal ---------- */
// Si se puede hablar de la señal: desde que la bitácora anuncia la primera pista de Aquerón
// (`clues`, core/aqueron.js) hasta que zarpas hacia allí. Tampoco si ya has ido, ni si tu alianza
// ha empezado esa historia sin ti.
export function signalOpen(){
  const sh=state.ship, c=sh.contract;
  return sh.clues>0&&sh.system!=='aqueron'&&!(isJump(c)&&c.to==='aqueron')
    &&!sh.story.aqueron&&!sh.chronicle.some(e=>e.k==='arrive'&&e.sys==='aqueron');
}
// Lo próximo que contestaría alguien, o null si ya lo ha dicho todo: no se repite.
const answerOf=(who)=>(Object.hasOwn(SIGNAL_ANSWERS,who)?SIGNAL_ANSWERS[who]:[]).find(x=>!state.ship.cantina.heard.includes(x.id))||null;
const askOf=(who,id)=>SIGNAL_ANSWERS[who][0].id===id?SIGNAL_ASK.first:SIGNAL_ASK.again;
// La pregunta que se le puede hacer hoy a alguien, o null. Con la ronda pedida, a quien está hoy, y
// una sola al día contando todos los puertos.
export function signalAsk(who,day=todayStr()){
  if(!cantinaOpen()||!signalOpen()||!roundToday(day)?.told.some(t=>t.who.id===who)) return null;
  if(Object.values(state.ship.cantina.rounds).some(r=>r.ask)) return null;
  const x=answerOf(who); return x&&askOf(who,x.id);
}
// Lo que han contestado hoy aquí, o null: {who, ask, text}.
export function signalSaid(day=todayStr()){
  const s=state.ship.cantina, a=s.day===day?s.rounds[state.ship.system]?.ask:null;
  const x=a&&Object.hasOwn(SIGNAL_ANSWERS,a.who)?SIGNAL_ANSWERS[a.who].find(y=>y.id===a.id):null;
  return x?{who:a.who,ask:askOf(a.who,x.id),text:x.text}:null;
}
// Preguntar. Devuelve lo que contesta, o null si no se puede.
export function askSignal(who,day=todayStr()){
  if(!signalAsk(who,day)) return null;
  const {id}=answerOf(who);
  state.ship.cantina.rounds[state.ship.system].ask={who,id};
  markHeard(id);
  return signalSaid(day);
}

/* ---------- la cantina ---------- */
// La de este sistema, o null si no tiene (Aquerón, que no tiene puerto).
export const cantinaHere=()=>Object.hasOwn(CANTINAS,state.ship.system)?CANTINAS[state.ship.system]:null;
export const cantinaOpen=()=>portOpen()&&!!cantinaHere();
export const sceneToday=(day=todayStr())=>pickBy(cantinaHere().scene,`cantina:${day}:${state.ship.system}:scene`);
// Quién hay hoy: sale de la fecha y del sistema, así que es igual para todos.
export function peopleToday(day=todayStr()){
  const c=cantinaHere(), score=(p)=>hash01(`cantina:${day}:${c.id}:${p.id}`);
  const on=[...c.people].sort((a,b)=>score(a)-score(b)).slice(0,PEOPLE_DAY);
  return c.people.filter(p=>on.includes(p));
}
// Si una historia se puede contar ya, y todavía. `from` mira tu crónica, lo que has vivido tú, para
// no destripar nada a quien entra en una alianza que va por delante; `to`, la historia de la
// alianza, que es cómo está el mundo ahora.
const lived=(sys,n)=>state.ship.chronicle.some(e=>e.k==='done'&&e.sys===sys&&e.n===n);
export const canTell=(x,sys)=>(!x.from||lived(sys,x.from))
  &&(!x.to||(state.ship.story[sys]||0)<x.to);
// Lo que cuenta hoy alguien: primero su presentación (la primera de su lista), después lo que tiene
// que ver con los capítulos, que es lo que se comenta y lo que puede caducar, y después lo demás.
function storyOf(c,who){
  const [first,...rest]=c.stories.filter(x=>x.who===who&&canTell(x,c.id)), tied=(x)=>!!(x.from||x.to);
  return nextOf([first,...rest.filter(tied),...rest.filter(x=>!tied(x))]);
}
// Lo que cuesta la ronda ahora: {mc, free}. `free`: no te llega, y hoy invita la casa. Con `mc` 0 es
// gratis para todos: el agua de Canopo, si has vivido el capítulo en que se reparte (`freeFrom`).
export function roundPrice(){
  const c=cantinaHere(), mc=c.freeFrom&&lived(c.id,c.freeFrom)?0:c.price;
  return {mc,free:state.wallet.mc<mc};
}
const RUMORS=[...Object.values(MISSION_RUMORS),...Object.values(EVENT_RUMORS)].flat();
// El nombre que falta en un rumor. `arg` se guarda con la ronda: lo de hoy no cambia al releerlo.
const fill=(text,arg)=>text.replace(/\{(quien|casco)\}/g,(_,k)=>arg||(k==='casco'?'otro casco':'alguien'));
// La ronda de hoy en este sistema, o null si aún no se ha pedido:
// {free, freeTxt, told:[{who:{id,name,job}, id, text, more}]}.
export function roundToday(day=todayStr()){
  const s=state.ship.cantina, c=cantinaHere(), r=s.day===day&&c?s.rounds[c.id]:null; if(!r) return null;
  const told=r.told.map(t=>{
    const who=c.people.find(p=>p.id===t.who), x=c.stories.find(y=>y.id===t.id)||RUMORS.find(y=>y.id===t.id);
    return who&&x?{who,id:x.id,text:fill(x.text,t.arg),more:x.more||null}:null;
  }).filter(Boolean);
  return {free:r.free,freeTxt:r.free?pickBy(c.free,`cantina:${day}:${c.id}:free`):null,told};
}
// Los rumores que valen para un hecho, aquí y ahora: [] si ya no viene a cuento (otro sistema, otro
// casco, sin nave insignia).
function rumorsFor(e){
  const sh=state.ship;
  if(e.k==='mission') return Object.hasOwn(MISSION_RUMORS,e.topic)?MISSION_RUMORS[e.topic]:[];
  if(e.k==='chapter') return EVENT_RUMORS.chapter.filter(x=>e.who.length||!x.text.includes('{quien}'));
  if(e.k==='arrive'?e.sys!==sh.system:e.k==='hull'?e.hull!==sh.hull:!sh.flag?.built) return [];
  return EVENT_RUMORS[e.k];
}
// El rumor que toca, {id, arg}: de lo último que ha pasado en RUMOR_DAYS días, si queda algo sin
// comentar y hoy no se ha oído ya uno (tampoco en otro puerto). Lo que pasa menos va antes que las
// misiones, que si no lo taparían. null si no hay.
function takeRumor(day){
  const c=state.ship.cantina;
  if(Object.values(c.rounds).some(r=>r.told.some(t=>RUMORS.some(x=>x.id===t.id)))) return null;
  c.events=c.events.filter(e=>e.day>addDays(day,-RUMOR_DAYS));
  const last=(ok)=>c.events.findLastIndex(e=>ok(e)&&rumorsFor(e).length);
  const rare=last(e=>e.k!=='mission'), i=rare<0?last(()=>true):rare; if(i<0) return null;
  const [e]=c.events.splice(i,1), x=nextOf(rumorsFor(e));
  const arg=e.k==='hull'?HULLS[e.hull].the:x.text.includes('{quien}')?pickBy(e.who,`cantina:${day}:quien`):null;
  return {id:x.id,...(arg?{arg}:{})};
}
// Pedir la ronda: se paga (o invita la casa) y hablan los dos. Si ya se pidió hoy aquí, no se
// cobra otra vez. Devuelve la ronda, o null con la cantina cerrada.
export function orderRound(day=todayStr()){
  if(!cantinaOpen()) return null;
  if(roundToday(day)) return roundToday(day);
  const c=cantinaHere(), s=openDay(day), {mc,free}=roundPrice();
  if(mc&&!free){ subW('mc',mc); spend(mc,'cantina',day); }
  const people=peopleToday(day), rumor=takeRumor(day), gossip=rumor&&pickBy(people,`cantina:${day}:${c.id}:rumor`);
  const told=people.map(p=>({who:p.id,...(p===gossip?rumor:{id:storyOf(c,p.id).id})}));
  for(const t of told) markHeard(t.id);
  s.rounds[c.id]={free,told};
  return roundToday(day);
}
// Algo que se comentará en los puertos. De Aquerón no se habla, así que nada de allí se apunta.
function note(e,day){
  const s=state.ship.cantina;
  s.events=[...s.events,{...e,day}].slice(-EVENTS_MAX);
}
// Una misión del tablón o un capítulo, completados. Los epílogos no: son las pistas de Aquerón.
// `c.crew`: con quién fuiste, si salió la alianza en grupo (core/chapters.js).
export function noteWin(c,day=todayStr()){
  if(!here().port) return;
  if(!c.story) return note({k:'mission',topic:c.topic},day);
  const m=MISSION_BY_ID[c.mid]; if(!m?.system||m.epilogue) return;
  note({k:'chapter',who:(c.crew||[]).filter(x=>!x.me&&!x.left&&x.name).map(x=>x.name)},day);
}
// La primera vez que llegas a un sistema.
export function noteArrival(sys,day=todayStr()){ if(SYSTEMS[sys].port) note({k:'arrive',sys},day); }
// El casco que acabas de montar. Solo se comenta el último.
export function noteHull(hull,day=todayStr()){
  const s=state.ship.cantina;
  s.events=s.events.filter(e=>e.k!=='hull');
  note({k:'hull',hull},day);
}
// La nave insignia de la alianza, botada.
export function noteFlag(day=todayStr()){ note({k:'flag'},day); }

/* ---------- la cocina ---------- */
// Dónde estáis para la cocina: 'jump', 'aqueron' (el único sistema sin puerto), 'mission' o null (en puerto).
export function galleyWhere(){
  if(isJump(state.ship.contract)) return 'jump';
  return portOpen()?null:here().port?'mission':'aqueron';
}
// Lo que se ha oído hoy en la cocina, o null: {id, name, job, text}.
export function galleyToday(day=todayStr()){
  const s=state.ship.cantina, at=galleyWhere(), g=at&&s.day===day?s.galley[at]:null; if(!g) return null;
  const x=GALLEY_LINES.find(y=>y.id===g.id); if(!x) return null;
  const p=GALLEY_PEOPLE[x.who];
  return {id:x.id,text:x.text,name:p?p.name:g.name||'Tripulante',job:p?p.job||null:null,role:p?null:g.role||null};
}
// Pasarse por la cocina: habla alguien, y ya es lo de hoy en esa situación. Primero lo que no se
// ha oído; entre eso, la mitad de las veces un contratado, si hay, y si no, según el peso de cada uno.
// Lo de la señal caduca al viajar: mientras quede algo, sale uno de cada tres días (SIGNAL_GALLEY),
// y siempre si ya no hay otra cosa nueva.
export function visitGalley(day=todayStr()){
  const at=galleyWhere(); if(!at) return null;
  if(galleyToday(day)) return galleyToday(day);
  const s=openDay(day), crew=state.ship.crew, seed=`cocina:${day}:${at}`;
  const can=GALLEY_LINES.filter(x=>x.at===at&&(!x.signal||signalOpen())&&(!x.sys||canTell(x,x.sys))&&(x.who!=='crew'||crew.some(m=>!x.role||m.role===x.role)));
  const fresh=can.filter(x=>!s.heard.includes(x.id)), sig=fresh.filter(x=>x.signal), rest=fresh.filter(x=>!x.signal);
  const news=sig.length&&(!rest.length||hash01(seed+':signal')<SIGNAL_GALLEY)?sig:rest;
  let line;
  if(news.length){
    const who=[...new Set(news.map(x=>x.who))], others=who.filter(w=>w!=='crew').reduce((a,w)=>a+GALLEY_PEOPLE[w].w,0);
    const weight=(w)=>w==='crew'?others||1:GALLEY_PEOPLE[w].w;
    let r=hash01(seed+':who')*who.reduce((a,w)=>a+weight(w),0);
    const w=who.find(k=>(r-=weight(k))<0)||who.at(-1);
    line=news.find(x=>x.who===w);
  } else line=nextOf(can);
  const m=line.who==='crew'?pickBy(crew.filter(x=>!line.role||x.role===line.role),seed+':crew'):null;
  s.galley[at]={id:line.id,...(m?{name:m.name,role:m.role}:{})};
  markHeard(line.id);
  return galleyToday(day);
}
