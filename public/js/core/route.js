/* Rutas por etapas (docs/plan-misiones-rutas.md, fases D1 y D2): la misión sin plazo se
 * divide en tramos. Al acabar cada uno, menos el último, hay un punto de ruta con
 * cartas para elegir el siguiente y, a veces, un evento. `quota` es siempre la suma de los tramos.
 * Lo que acorta (Maniobra arriesgada, Paso de escombros, los atajos de los eventos) no encoge el
 * tramo: suma esos puntos al avance. Lo que alarga sí alarga el tramo. Para acabar la misión es lo
 * mismo, pero así lo bueno siempre se ve como «+ avance» y lo malo como «más por hacer». */
import { EVENT_P, EVENT_P_MAX, EVENT_RARE_W, EVENT_ROLE_BONUS, LEG_CARDS, LEG_KINDS, LEG_MATS, LEG_PTS, LEG_REPAIR, LEG_WEAR, LEG_XP, MATS, MODS, NAV_ALL_CARDS_LV, RES, ROLES, SIZES } from '../config.js';
import { gainCrewXp } from './crew.js';
import { logShip } from './log.js';
import { addOverload } from './overload.js';
import { bestLv, crewActive, perk } from './rewards.js';
import { repairWorst, wear } from './ship.js';
import { checkStrikes } from './strikes.js';
import { checkVein } from './missions.js';
import { ROUTE_EVENT_BY_ID, ROUTE_EVENTS } from '../route-events.js';
import { state } from '../store.js';
import { fmtEf, fmtN, pick } from '../util.js';

const half=(v)=>Math.max(1,Math.round(v*2)/2);   // medio punto, mínimo 1
const h2=(v)=>Math.round(v*2)/2;
const r2=(v)=>Math.round(v*100)/100;
// Lo que mide un tramo de tipo `kind`. Navegación acorta parte del rodeo de los tipos con `nav`
// (el Yacimiento, docs/plan-navegacion.md): cuenta al elegirlo, y la medida queda en el tramo.
export function legLen(base,kind){
  const K=LEG_KINDS[kind], m=K?.mult??1;
  return half(base*(K?.nav&&m>1?1+(m-1)*(1-perk('navigator')):m));
}
// Lo que mide un tramo de tipo `kind` con los puntos que le han sumado o restado los eventos
// (`adj`). Sin elegir, como Directo. También lo que enseña cada carta.
export const legLenOf=(l,kind=l.kind||'direct')=>half(legLen(l.base,kind)+(+l.adj||0));
// Un tramo que acorta (mult < 1) mide como Directo: lo que acortaba se suma al avance (`gain`).
const shortens=(kind)=>(LEG_KINDS[kind]?.mult??1)<1;
// Lo que deja una carta: cuánto mide el tramo y cuántos puntos suma al avance al elegirla.
export function legPlan(l,kind){
  const direct=legLenOf(l,'direct');
  return shortens(kind)?{len:direct,gain:h2(direct-legLenOf(l,kind))}:{len:legLenOf(l,kind),gain:0};
}
// Suma puntos al avance (atajos y maniobras). Quien llama marca luego los tramos con checkLegs.
function gainProgress(c,n){ c.progress=r2(c.progress+n); addOverload(n); }

// Cuántos tramos tiene una misión: uno por cada LEG_PTS puntos, como mínimo 2.
export const legCount=(quota)=>Math.max(2,Math.round(quota/LEG_PTS));
// La ruta de un contrato recién aceptado: tramos de LEG_PTS, el primero directo y los demás sin
// elegir. Cada tramo acaba en su parte de la cuota redondeada a medio punto, así que suman la
// cuota exacta aunque no sea múltiplo de 10 (una oferta antigua de 15: 7,5 · 7,5).
export function newRoute(c){
  if(!SIZES[c.size]||c.story||!(c.quota>0)) return null;
  const n=legCount(c.quota);
  const end=(i)=>h2(c.quota*i/n);
  return {legs:Array.from({length:n},(_,i)=>{ const base=end(i+1)-end(i); return {kind:i?null:'direct',base,len:half(base),done:false}; }),at:0,pick:null};
}
export const routeTotal=(r)=>Math.round(r.legs.reduce((a,l)=>a+l.len,0)*2)/2;
// Dónde acaba el tramo i, en puntos de la misión
export const legEnd=(r,i)=>r.legs.slice(0,i+1).reduce((a,l)=>a+l.len,0);

// Una carta que no puede hacer nada ahora no se ofrece: la Travesía de instrucción sin
// tripulación activa solo alargaría el tramo.
const legFits=(k)=>k!=='training'||crewActive().length>0;
// Cartas de un punto de ruta: Directo siempre, y el resto sorteado sin repetir. Con un navegante
// Élite trabajando (NAV_ALL_CARDS_LV), todas las que pueden hacer algo.
export function legCards(){
  const rest=Object.keys(LEG_KINDS).filter(k=>k!=='direct'&&legFits(k)), out=['direct'];
  const n=bestLv('navigator')>=NAV_ALL_CARDS_LV?rest.length+1:LEG_CARDS;
  while(out.length<n&&rest.length) out.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0]);
  return out;
}

// Lo que da un tramo al completarse (una sola vez: `done` no se deshace).
function legDone(c,l,i){
  const n=c.route.legs.length, lines=[];
  if(l.kind==='mine'){
    for(let k=0;k<LEG_MATS;k++){ const m=pick(MATS); c.reward.mats[m]=(c.reward.mats[m]||0)+1; }
    lines.push(`Yacimiento: +${LEG_MATS} materiales a la recompensa.`);
  }
  if(l.kind==='station'){
    const h=repairWorst(LEG_REPAIR); if(h) lines.push(`Parada técnica: ${MODS[h.k].name} +${h.n} %.`);
    if(c.shield){ c.shield.wait=0; lines.push('Parada técnica: el escudo vuelve a estar listo.'); }
  }
  if(l.kind==='training'){
    const got=gainCrewXp(crewActive(),LEG_XP);
    if(got.length) lines.push(`Travesía de instrucción: +${LEG_XP} XP a la tripulación.`);
  }
  if(l.kind==='debris'){
    const w=wear({},LEG_WEAR); if(w) lines.push(`Paso de escombros: ${MODS[w.k].name} −${w.n} %.`);
  }
  logShip({kind:'mission',tone:'info',title:`Tramo ${i+1} de ${n} completado`,lines:[...lines,...(i+1<n?['Elige el siguiente tramo en el panel de la misión.']:[])]});
}

// El último tramo no acaba en un punto de ruta, así que checkLegs no lo completa: lo completa
// finishIfDone (core/ship.js) al cumplir la misión, antes de cobrar, para que su material entre en
// la recompensa y su reparación llegue antes del informe. Solo al completarla, no al cancelarla.
export function finishLeg(c){
  const r=c?.route, i=r?r.legs.length-1:-1, l=r?.legs[i];
  if(!l||l.done||r.at!==i) return;
  l.done=true; legDone(c,l,i);
}

// Después de sumar a la misión: marca los tramos terminados y prepara las cartas del
// punto de ruta, y después hace llegar los impactos de la amenaza que toquen (core/strikes.js),
// también en las misiones sin ruta. Si se termina un tramo sin elegir, cuenta como Directo. Si se termina con
// un evento sin contestar, el evento se pierde. Al llegar a un punto de ruta, a veces llega
// uno nuevo (si un avance cruza varios, solo se sortea en el último).
export function checkLegs(c){
  if(c) checkVein(c);   // Veta rica: también con lo que suman atajos, maniobras y habilidades
  const r=c?.route; if(!r){ checkStrikes(c); return; }
  let crossed=false;
  while(r.at<r.legs.length-1&&c.progress>=legEnd(r,r.at)){
    const l=r.legs[r.at];
    if(!l.kind){ l.kind='direct'; r.pick=null; }
    if(r.event&&r.event.at===r.at) loseEvent(r);
    if(!l.done){ l.done=true; legDone(c,l,r.at); }
    r.at++; crossed=true;
    if(!r.legs[r.at].kind) r.pick=legCards();
  }
  if(crossed&&c.progress<c.quota) rollEvent(c);
  checkStrikes(c);
}

// Eventos (fase D2) ------------------------------------------------------------------
const evOf=(r)=>r?.event?ROUTE_EVENT_BY_ID[r.event.id]||null:null;
export const pendingEvent=(c=state.ship.contract)=>evOf(c?.route);
// Un punto de ruta esperando carta: lo anuncia el chip «Tramo» de la cabecera
// (ui/mode.js, paintSignalAlert), como una señal. Si no eliges, el tramo va directo.
export const pendingLeg=(c=state.ship.contract)=>!!c?.route?.pick;
function loseEvent(r){
  const e=evOf(r); r.event=null;
  if(e) logShip({kind:'mission',tone:'info',title:`Señal perdida: ${e.title}`,lines:['El tramo terminó sin respuesta.']});
}
// Si el evento puede salir en la misión `c`: con amenaza los que la usan y, los de un final,
// solo si tu alianza lo eligió.
const fits=(e,c)=>(e.needs!=='threat'||!!c.shield)&&(!e.after||state.ship.endings?.[e.after[0]]===e.after[1]);
const weight=(e)=>e.after?EVENT_RARE_W:1;
// Al llegar a un punto de ruta: EVENT_P de que llegue un evento que no haya salido en la misión.
export function rollEvent(c){
  const r=c.route; if(!r||r.event||Math.random()>=EVENT_P) return null;
  const seen=r.seen||[], pool=ROUTE_EVENTS.filter(e=>!seen.includes(e.id)&&fits(e,c));
  if(!pool.length) return null;
  let x=Math.random()*pool.reduce((t,e)=>t+weight(e),0);
  const e=pool.find(e=>(x-=weight(e))<0)||pool.at(-1);
  r.event={id:e.id,at:r.at}; r.seen=[...seen,e.id]; delete c.answer;   // la nueva sustituye al resultado de la anterior
  logShip({kind:'mission',tone:'info',title:`Señal en el punto de ruta: ${e.title}`,lines:[e.text,'Decide en el panel de la misión antes de terminar este tramo.']});
  return e;
}
// El que actúa en una opción con rol: el de más nivel trabajando y, con el mismo nivel, el de más XP.
const roleLead=(role)=>crewActive().filter(m=>m.role===role).sort((a,b)=>b.lv-a.lv||b.xp-a.xp)[0]||null;
// La probabilidad de una opción con suerte, con el nivel de quien tenga su rol.
export function chanceOf(ch){
  const m=ch.role?roleLead(ch.role):null;
  return Math.min(EVENT_P_MAX,ch.p+(m?EVENT_ROLE_BONUS*m.lv:0));
}
// Las opciones del evento pendiente: {i, label, role, ok, why, p}. `ok` falso si hace falta un rol
// que no hay a bordo trabajando; `p`, la probabilidad si es de suerte.
export const eventOpts=(c=state.ship.contract)=>optsOf(evOf(c?.route));
// Las opciones de un evento cualquiera (también las señales de los capítulos, core/beats.js).
export function optsOf(e){
  if(!e) return [];
  return e.opts.map((o,i)=>{
    const ok=!o.role||!!roleLead(o.role);
    return {i,label:o.label,role:o.role||null,ok,why:ok?null:`Hace falta ${ROLES[o.role].name}`,p:o.chance?chanceOf(o.chance):null};
  });
}
const sgn=(n)=>(n>0?'+':'−')+Math.abs(n);
const fmtPts=(n)=>`${fmtEf(n)} ${n===1?'punto':'puntos'}`;
// Aplica los efectos de una opción. Devuelve las líneas para la bitácora.
// Sin ruta (las señales de los capítulos, core/beats.js) no hay tramo que alargar: `dist` cambia
// tu avance, que en grupo es lo que aportas a la barra de todos. Lo que alarga, lo resta.
function applyFx(c,fx){
  const r=c.route, lines=[];
  if(fx.dist&&!r){
    if(fx.dist<0){ gainProgress(c,-fx.dist); lines.push(`+${fmtPts(-fx.dist)} de avance${c.group?' para la alianza':''}.`); }
    else{
      const n=Math.min(+c.progress||0,fx.dist);
      if(n>0){ c.progress=r2(c.progress-n); lines.push(`−${fmtPts(n)} de avance: más por hacer.`); }
    }
  }
  // dist > 0 alarga el tramo. dist < 0 suma al avance lo que antes acortaba el tramo
  // (nunca más que su largo menos 1 punto).
  if(fx.dist>0&&r){
    // Se suma a lo que ya mide, sin recalcularlo: un tramo elegido con otras reglas (o con otros
    // multiplicadores) conserva su largo. `adj` queda para cuando aún no se ha elegido carta.
    const l=r.legs[r.at], before=l.len; l.adj=(+l.adj||0)+fx.dist; l.len=half(l.len+fx.dist); c.quota=routeTotal(r);
    const d=h2(l.len-before);
    if(d) lines.push(`El tramo se alarga ${fmtPts(d)}: más por hacer.`);
  }
  if(fx.dist<0&&r){
    const l=r.legs[r.at], g=h2(l.len-half(l.len+fx.dist));
    if(g){ gainProgress(c,g); lines.push(`+${fmtPts(g)} de avance.`); }
  }
  if(fx.mats>0){
    const got={}; c.reward.mats=c.reward.mats||{};
    for(let k=0;k<fx.mats;k++){ const m=pick(MATS); c.reward.mats[m]=(c.reward.mats[m]||0)+1; got[m]=(got[m]||0)+1; }
    lines.push(Object.entries(got).map(([k,n])=>`+${n} ${RES[k].sym} ${RES[k].name}`).join(', ')+' a la recompensa.');
  }
  if(fx.mats<0){
    const gone={}, mats=c.reward.mats||{};
    for(let k=0;k<-fx.mats;k++){ const have=Object.keys(mats).filter(m=>mats[m]>0); if(!have.length) break; const m=pick(have); if(!--mats[m]) delete mats[m]; gone[m]=(gone[m]||0)+1; }
    const t=Object.entries(gone).map(([k,n])=>`−${n} ${RES[k].sym} ${RES[k].name}`).join(', ');
    lines.push(t?`${t} de la recompensa.`:'No quedaba material en la recompensa.');
  }
  if(fx.mc){
    const before=c.reward.mc||0; c.reward.mc=Math.max(0,before+fx.mc);
    const d=c.reward.mc-before; if(d) lines.push(`${fmtN(sgn(d))} ¢ ${d>0?'a':'de'} la recompensa.`);
  }
  if(fx.repair){ const h=repairWorst(fx.repair); lines.push(h?`${MODS[h.k].name} +${h.n} %.`:'Todos los módulos estaban al 100 %.'); }
  if(fx.damage){ const w=wear({},fx.damage); lines.push(w?`${MODS[w.k].name} −${w.n} %.`:'Sin daños.'); }
  if(fx.shield&&c.shield){ c.shield.wait=0; lines.push('El escudo vuelve a estar listo.'); }
  if(typeof fx.heavy==='boolean'&&c.shield){ c.heavy=fx.heavy; lines.push(fx.heavy?'El próximo impacto será fuerte.':'El próximo impacto será normal.'); }
  if(fx.crewXp){ const got=gainCrewXp(crewActive(),fx.crewXp); if(got.length) lines.push(`+${fx.crewXp} XP a la tripulación.`); }
  return lines;
}
// Contestar el evento pendiente con la opción `i`. Aplica sus efectos y lo anota en la bitácora.
// Devuelve lo de playOpt o null si no se puede. Su resultado se queda en la tarjeta (`answer`).
// No cobra la misión: si un atajo la deja
// cumplida, quien llama usa finishIfDone().
export function resolveEvent(i){
  const c=state.ship.contract, r=c?.route, e=evOf(r), o=e?.opts[i];
  if(!o||!eventOpts(c)[i].ok) return null;
  r.event=null;
  const res=playOpt(c,e,o);
  checkLegs(c);
  keepAnswer(c,'event',res);
  return res;
}
// El resultado de la última señal contestada (`kind`: 'event' o 'beat'), para que su tarjeta lo
// enseñe hasta que lo cierres o llegue otra: {kind, title, label, txt, fx, good}.
export function keepAnswer(c,kind,res){
  c.answer={kind,title:res.title,label:res.label,txt:res.txt,fx:res.fx,good:res.good};
}
export const answerOf=(c,kind)=>c?.answer?.kind===kind?c.answer:null;
// «Entendido»: la tarjeta del resultado se cierra. Devuelve si había algo que cerrar.
export function dismissAnswer(c=state.ship.contract){
  if(!c?.answer) return false;
  delete c.answer; return true;
}
// Juega la opción `o` del evento `e` en la misión `c`: la suerte, si la hay, sus efectos y la
// bitácora. Devuelve {title, label, txt, fx, text, good}: `txt`, lo que pasa; `fx`, las líneas de
// sus efectos; `text`, todo junto. No mira si se puede elegir: eso lo hace quien llama.
export function playOpt(c,e,o){
  let fx=o.fx||{}, txt=o.txt||'', good=null;
  if(o.chance){ good=Math.random()<chanceOf(o.chance); fx=good?o.chance.ok:o.chance.ko; txt=(good?o.chance.okTxt:o.chance.koTxt)||''; }
  const m=o.role?roleLead(o.role):null;
  const fxLines=applyFx(c,fx), lines=[...(txt?[txt]:[]),...fxLines];
  if(!lines.length) lines.push('Sin consecuencias.');
  const label=`${o.label}${m?` (${m.name})`:''}`;
  logShip({kind:'mission',tone:good===false?'warn':'info',title:`${e.title}: ${label}`,lines});
  return {title:e.title,label,txt,fx:fxLines,text:lines.join(' '),good};
}

// Elegir el tramo en curso entre las cartas. Lo que alarga cambia su distancia y la total;
// lo que acorta suma al avance (`gain` queda en el tramo).
export function pickLeg(kind){
  const c=state.ship.contract, r=c?.route;
  if(!r?.pick||!r.pick.includes(kind)) return false;
  setLeg(c,kind);
  return true;
}
// El tramo en curso pasa a ser de tipo `kind`, como si se hubiera elegido en las cartas.
function setLeg(c,kind){
  const r=c.route, l=r.legs[r.at], {len,gain}=legPlan(l,kind);
  l.kind=kind; l.len=len; r.pick=null;
  if(shortens(kind)){ l.gain=gain; gainProgress(c,gain); }
  c.quota=routeTotal(r);
  if(kind==='short'&&c.shield) c.heavy=true;   // la maniobra arriesgada pasa cerca de la amenaza
  checkLegs(c);
}
// Recalcular rumbo (Navegación, docs/plan-navegacion.md): por qué no se puede cambiar ahora el
// tramo en curso (null si se puede). La Maniobra arriesgada ya sumó sus puntos al avance.
export function relegWhy(c){
  const r=c?.route;
  if(!r) return c?.story?'Los capítulos no tienen tramos':'Esta misión no tiene tramos';
  if(r.pick) return 'Antes, elige el tramo en las cartas';
  const l=r.legs[r.at];
  if(!l?.kind||l.done) return 'No hay tramo en curso';
  return l.kind==='short'?'La maniobra ya está en marcha':null;
}
// Los tipos a los que puede pasar el tramo en curso, con lo que dejaría cada uno.
export function relegOpts(c){
  if(relegWhy(c)) return [];
  const l=c.route.legs[c.route.at];
  return Object.keys(LEG_KINDS).filter(k=>k!==l.kind).map(k=>({kind:k,...legPlan(l,k)}));
}
// Lo que deja una opción de Recalcular rumbo, para el botón de la tarjeta de Navegación.
export function relegOptionText(c,o){
  if(!o.gain) return `el tramo pasa de ${fmtEf(c.route.legs[c.route.at].len)} a ${fmtEf(o.len)} puntos`;
  const K=LEG_KINDS[o.kind], effect=(!c.shield&&K.calm)||K.desc;
  return `+${fmtEf(o.gain)} de avance · ${effect.charAt(0).toLowerCase()}${effect.slice(1)}`;
}
// Cambia el tipo del tramo en curso. Lo hecho en el tramo se conserva; si el tramo nuevo ya
// está hecho, se completa con lo del tipo nuevo. Devuelve {from, to, i, len, gain} o null.
export function relegLeg(c,kind){
  if(relegWhy(c)||!Object.hasOwn(LEG_KINDS,kind)) return null;
  const r=c.route, i=r.at, l=r.legs[i], from=l.kind;
  if(kind===from) return null;
  setLeg(c,kind);
  return {from,to:kind,i,len:l.len,gain:shortens(kind)?l.gain:0};
}
export const legName=(k)=>LEG_KINDS[k]?.name||'Sin elegir';

