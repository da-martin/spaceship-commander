/* La partida: normalización (también de partidas antiguas), carga y guardado
 * en localStorage. save() avisa con `saved` (la nube programa la subida). */
import { UPDATES, WORK_MAX } from './config.js';
import { ABILITIES, ABILITY_CD, AREAS, BOOKS, CONTRACT_KINDS, CREW_HIRE_MAX, crewName, hasDeadline, CREW_LV, CHRONICLE_MAX, DIFFS, EFFORT, FLAGSHIP_ROOMS, HABIT_TYPES, HULL_START, HULLS, LIAISON_NAME_MAX, LIAISON_TONES, LOG_MAX, MEDIC_EXTRA_DAY, MISSION_BY_ID, MODS, MORALE_PTS, NOTES_MAX, OFFER_TTL, LEG_KINDS, LEG_MAX, PILOT_PROGRESS_DAY, REFIT_BACK_MAX, REFIT_BACK_MIN, ROLES, SHIELD_GAP, SHIELD_GAP_LOCK, SIZES, THREATS, TRAITS, REACTOR_KEEP, RES } from './config.js';
import { emit, on } from './core/events.js';
import { RECENT_MAX } from './core/missions.js';
import { normOrd } from './core/order.js';
import { addDays, clampInt, clampMin, todayStr, uid } from './util.js';
// Id seguro para meter en atributos HTML (data-id, data-rv…): sin comillas ni etiquetas.
const SAFE_ID=/^[A-Za-z0-9_-]+$/;
const normId=(x)=>typeof x==='string'&&SAFE_ID.test(x)?x:uid();
import { normRpg } from './rpg/state.js';
import { ROUTE_EVENT_BY_ID } from './route-events.js';
import { HOME, SYSTEMS } from './systems.js';
import AQUERON from './systems/aqueron.js';

export const KEY = 'spaceship-commander:v1';
// Copia que falló al normalizarse (la de KEY): se guarda aparte para no pujarla
// con una partida nueva en el siguiente guardado.
export const FAILED_KEY = KEY + ':failed';
export const SHIP_NAME_MAX = 20;
export const SHIP_NAME_DEFAULT = 'Tu nave';
export function normShipName(x){ return typeof x==='string'?x.replace(/\s+/g,' ').trim().slice(0,SHIP_NAME_MAX).trim():''; }
// Antes, quien no cobraba en misión quedaba «sin contrato» (idle sin cancelar):
// ahora eso es sueldo pendiente. idle queda solo para contratos cancelados.
const owedOf=(m)=>m.owed||(m.idle&&!m.cancel)?{owed:true,idle:false}:{owed:false,idle:!!m.idle};
// Libro de cuentas (core/books.js). Sin libro, empieza hoy: lo de antes no se anotó.
const DAY_RE=/^\d{4}-\d{2}-\d{2}$/;
export function normBooks(b){
  const side=(o,cats)=>{ const r={}; for(const k of Object.keys(cats)){ const n=clampInt(o?.[k],0,1e9,0); if(n) r[k]=n; } return r; };
  const days={};
  for(const [d,e] of Object.entries(b?.days&&typeof b.days==='object'?b.days:{})){
    if(!DAY_RE.test(d)) continue;
    const x={in:side(e?.in,BOOKS.in),out:side(e?.out,BOOKS.out)};
    if(Object.keys(x.in).length||Object.keys(x.out).length) days[d]=x;
  }
  return {since:typeof b?.since==='string'&&DAY_RE.test(b.since)?b.since:todayStr(),days};
}
// Cascos (docs/plan-naves.md): el que llevas y los que tienes. Estar en `hulls`
// es haberlo pagado; `worn`, haberlo llevado alguna vez. El Faro y el que llevas
// están siempre, pagados y llevados. Las partidas de antes empiezan con el Faro.
export function normHulls(s){
  const hull=Object.hasOwn(HULLS,s?.hull??'')?s.hull:HULL_START, src=s?.hulls&&typeof s.hulls==='object'?s.hulls:{}, hulls={};
  for(const k of Object.keys(HULLS)) if(Object.hasOwn(src,k)||k===HULL_START||k===hull) hulls[k]={worn:k===HULL_START||k===hull||!!src[k]?.worn};
  return {hull,hulls};
}
// Nave insignia de la alianza (docs/plan-nave-insignia.md): la copia de la foto de la alianza
// que guarda la partida para que sus efectos funcionen sin conexión. `built`: botada;
// `arrivesAt`: de camino, cuándo llega (null: ya está con la alianza); `lv`: el nivel de cada
// sala, dentro de su tope. null sin alianza, sin nave encargada y en las partidas de antes.
export function normFlag(x){
  if(!x||typeof x!=='object') return null;
  const at=+x.arrivesAt, lv={};
  for(const [k,r] of Object.entries(FLAGSHIP_ROOMS)) lv[k]=clampInt(x.lv?.[k],0,r.mc.length,0);
  return {built:x.built===true,arrivesAt:Number.isFinite(at)&&at>0?at:null,lv};
}
// La oficial de enlace (core/liaison.js): {tone, name}; null mientras no la elijas.
export function normLiaison(x){
  if(!x||typeof x!=='object'||!Object.hasOwn(LIAISON_TONES,x.tone??'')) return null;
  const name=String(x.name??'').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim().slice(0,LIAISON_NAME_MAX).trim();
  return {tone:x.tone,name:name||LIAISON_TONES[x.tone].name};
}
// Fatiga de la tripulación (core/fatigue.js): {day, pts, overtime}. Si la fecha no
// es válida se empieza hoy; un día antiguo se conserva y se reinicia al consultarlo.
export function normFatigue(f){
  const day=typeof f?.day==='string'&&DAY_RE.test(f.day)?f.day:todayStr();
  const pts=Number.isFinite(+f?.pts)?Math.max(0,Math.min(1e6,r2(+f.pts))):0;
  return {day,pts,overtime:f?.overtime===true};
}
// La cantina y la cocina (core/cantina.js): lo ya oído, lo de hoy y lo que falta por comentar.
// Las partidas de antes empiezan sin nada oído. Los ids de textos que ya no existan los salta
// quien los lee: así una versión nueva y otra antigua de la app no se borran nada.
export const HEARD_MAX=600;
export function normCantina(x){
  const id=(v)=>typeof v==='string'&&SAFE_ID.test(v), day=(v)=>typeof v==='string'&&DAY_RE.test(v);
  const obj=(v)=>v&&typeof v==='object'?v:{};
  const name=(v)=>typeof v==='string'?v.replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,40):'';
  const rounds={}, galley={};
  for(const [k,r] of Object.entries(obj(x?.rounds))) if(Object.hasOwn(SYSTEMS,k)&&Array.isArray(r?.told))
    rounds[k]={free:r.free===true,told:r.told.filter(t=>id(t?.who)&&id(t.id)).slice(0,10).map(t=>({who:t.who,id:t.id,...(name(t.arg)?{arg:name(t.arg)}:{})})),
      ...(id(r.ask?.who)&&id(r.ask.id)?{ask:{who:r.ask.who,id:r.ask.id}}:{})};
  for(const k of ['mission','jump','aqueron']){
    const g=obj(x?.galley)[k]; if(!id(g?.id)) continue;
    galley[k]={id:g.id,...(crewName(g.name)&&Object.hasOwn(ROLES,g.role??'')?{name:crewName(g.name),role:g.role}:{})};
  }
  // lo que falta por comentar: cada hecho con lo suyo, y lo que no se entiende, fuera
  const fact=(e)=>({
    mission:()=>typeof e.topic==='string'&&{topic:e.topic.slice(0,40)},
    chapter:()=>({who:(Array.isArray(e.who)?e.who:[]).map(name).filter(Boolean).slice(0,10)}),
    arrive:()=>Object.hasOwn(SYSTEMS,e.sys??'')&&{sys:e.sys},
    hull:()=>Object.hasOwn(HULLS,e.hull??'')&&{hull:e.hull},
    flag:()=>({}),
  });
  const events=(Array.isArray(x?.events)?x.events:[]).map(e=>{
    const F=obj(e).k&&day(e.day)?fact(e):null, d=F&&Object.hasOwn(F,e.k)?F[e.k]():null;
    return d?{k:e.k,...d,day:e.day}:null;
  }).filter(Boolean).slice(-10);
  return {heard:[...new Set((Array.isArray(x?.heard)?x.heard:[]).filter(id))].slice(-HEARD_MAX),
    day:day(x?.day)?x.day:null, rounds, galley, events};
}
// Contadores diarios de roles (core/ship.js): {day, pilot, medic}. `pilot` son los
// Progresos pagados por Pilotaje hoy (tope PILOT_PROGRESS_DAY); `medic`, los puntos
// curados por Mantenimiento hoy (tope MEDIC_EXTRA_DAY). Un día antiguo se conserva
// y se reinicia al consultarlo, como la fatiga.
export function normRoleDay(d){
  const day=typeof d?.day==='string'&&DAY_RE.test(d.day)?d.day:todayStr();
  return {day,pilot:clampInt(d?.pilot,0,PILOT_PROGRESS_DAY,0),medic:clampInt(d?.medic,0,MEDIC_EXTRA_DAY,0)};
}
// Sobrecarga de la nave (core/overload.js): {day, pts, hits}. `hits` guarda
// los golpes dados hoy ({k, n} del módulo dañado; `l` y `r` sirven para deshacerlos).
export function normOverload(o){
  const day=typeof o?.day==='string'&&DAY_RE.test(o.day)?o.day:todayStr();
  const pts=Number.isFinite(+o?.pts)?Math.max(0,Math.min(1e6,r2(+o.pts))):0;
  const raw=Array.isArray(o?.hits)?o.hits:Number.isInteger(+o?.hits)&&+o.hits>0?Array(Math.min(1000,+o.hits)).fill(null):[];
  const hits=raw.slice(0,1000).map(h=>{
    if(!h||typeof h!=='object'||!Object.hasOwn(MODS,h.k??'')||MODS[h.k].kind!=='gen') return {k:null,n:0};
    return {k:h.k,n:clampInt(h.n,0,100,0),...(typeof h.l==='string'&&h.l?{l:h.l.slice(0,100)}:{}),...(Number.isInteger(h.r)&&h.r>=0?{r:h.r}:{})};
  });
  return {day,pts,hits};
}
// La numeración de los capítulos. La 2 (diciembre de 2026) es la de Canopo con 10: los tres nuevos
// van antes del final, que pasó del 6 al 9, y del epílogo, del 7 al 10. Las partidas sin `storyV`
// llevan la de antes y se convierten una vez, al cargar; las alianzas, en la migración 0018.
export const STORY_V=2;
const CANOPO_MOVED=[6,7], CANOPO_SHIFT=3;
function renumberStory(s){
  if(!s||typeof s!=='object'||s.storyV===STORY_V) return s;
  const to=(n)=>CANOPO_MOVED.includes(+n)?+n+CANOPO_SHIFT:n, c=s.contract;
  return {...s,
    ...(s.story&&typeof s.story==='object'&&Object.hasOwn(s.story,'canopo')?{story:{...s.story,canopo:to(s.story.canopo)}}:{}),
    ...(Array.isArray(s.chronicle)?{chronicle:s.chronicle.map(e=>e?.sys==='canopo'&&e.n!==undefined?{...e,n:to(e.n)}:e)}:{}),
    ...(c?.story&&MISSION_BY_ID[c.mid]?.system==='canopo'?{contract:{...c,chapter:to(c.chapter)}}:{})};
}
export function normShip(s){
  s=renumberStory(s);
  const modules={};
  for(const k of Object.keys(MODS)){ const m=s?.modules?.[k]; modules[k]={lv:clampInt(m?.lv,0,5,0),cond:clampInt(m?.cond,0,100,100)}; }
  const c=s?.contract, b=s?.board;
  // partidas de antes del tablón acumulativo: la paga traía la Bodega incluida (ahora se aplica al cobrar)
  const cm=1+0.1*modules.cargo.lv*modules.cargo.cond/100, t=todayStr(), exp=new Date(); exp.setDate(exp.getDate()+OFFER_TTL[0]-1);
  // las de antes de las dificultades se generaron como las normales de ahora (+10%)
  const unCargo=(o,on)=>{ o=o.postedOn?o:{...o,reward:{...o.reward,mc:Math.round((+o.reward?.mc||0)/cm)},postedOn:on}; return DIFFS[o.diff]?o:{...o,diff:'normal'}; };
  // contratos de antes del plazo en horas: vencían a medianoche del último día (aquí aún no existe dayParse)
  const at=(s,plus=0)=>{ const [y,m,d]=String(s).split('-').map(Number); return new Date(y,m-1,d+plus).getTime(); };
  const timed=(c)=>Number.isFinite(+c.endsAt)&&+c.endsAt>0?c:{...c,endsAt:at(c.endsOn,1),acceptedAt:at(c.acceptedOn||c.endsOn)};
  // contratos y ofertas de antes de los viajes: todos eran misiones normales
  const kinded=(o)=>CONTRACT_KINDS[o.kind]?o:{...o,kind:'run'};
  // Ya no hay urgentes (docs/plan-sin-urgentes.md): la que esté en curso termina con su plazo,
  // pero sin castigo (cobra la parte hecha, como cualquier misión con plazo).
  const noUrgent=(o)=>{ if(!o) return o; const {urgent,...r}=o; return r; };
  // misiones sin plazo con tamaño (docs/plan-misiones.md): sin un tamaño conocido siguen las reglas de antes
  // la ruta por etapas (fase D): tramos válidos o nada; `quota` pasa a ser su suma.
  // Fase D2: `adj` (puntos de los eventos) y `gain` (lo que sumó al avance una carta que acorta) en cada tramo, el evento pendiente del tramo en curso y los ya salidos.
  const normRoute=(rt)=>{
    if(!rt||!Array.isArray(rt.legs)||rt.legs.length<2||rt.legs.length>LEG_MAX) return null;
    const legs=rt.legs.map(l=>({kind:Object.hasOwn(LEG_KINDS,l?.kind??'')?l.kind:null,base:+l?.base>0?+l.base:0,len:+l?.len>0?+l.len:0,done:!!l?.done,
      ...(Number.isFinite(+l?.adj)&&+l.adj?{adj:Math.max(-60,Math.min(60,+l.adj))}:{}),
      ...(l?.gain!=null&&Number.isFinite(+l.gain)?{gain:Math.max(0,Math.min(60,+l.gain))}:{})}));
    if(legs.some(l=>!l.base||!l.len)||!legs[0].kind) return null;
    const at=clampInt(rt.at,0,legs.length-1,0), pick=Array.isArray(rt.pick)?rt.pick.filter(k=>Object.hasOwn(LEG_KINDS,k)):[];
    const ev=rt.event, seen=[...new Set(Array.isArray(rt.seen)?rt.seen.filter(id=>Object.hasOwn(ROUTE_EVENT_BY_ID,id)):[])];
    const event=ev&&Object.hasOwn(ROUTE_EVENT_BY_ID,ev.id??'')&&+ev.at===at?{id:ev.id,at}:null;
    return {legs,at,pick:pick.length&&!legs[at].kind?pick:null,...(event?{event}:{}),...(seen.length?{seen}:{})};
  };
  // el resultado de la última señal contestada, que su tarjeta enseña hasta cerrarlo (core/route.js,
  // keepAnswer): de un punto de ruta solo con ruta; de un capítulo, solo si le han llegado señales.
  const txtOk=(t,n)=>typeof t==='string'&&t.length<=n;
  const normAnswer=(a,x)=>{
    if(!a||typeof a!=='object'||(a.kind==='event'?!x.route:a.kind==='beat'?!x.beats:true)) return null;
    if(!txtOk(a.title,200)||!a.title||!txtOk(a.label,200)||!a.label||!txtOk(a.txt,2000)||!Array.isArray(a.fx)||a.fx.length>12||!a.fx.every(l=>txtOk(l,300))) return null;
    return {kind:a.kind,title:a.title,label:a.label,txt:a.txt,fx:[...a.fx],good:typeof a.good==='boolean'?a.good:null};
  };
  // su amenaza (fase B): sin una amenaza conocida, sin impactos ni escudo; y sus rasgos (fase C)
  const sized=(o)=>{
    const {size,window:w,bonusAt,threat,shield,heavy,hits,blocked,struck,strikes,traits,daily,route,cd,used,boost,suppress,advance,beats,beat,vein,answer,...r}=o;
    if(!SIZES[size]||hasDeadline(o)) return r;
    // `bonusAt` (la bonificación de rapidez) se descarta: ya no existe. `window` sigue: es el tope de la experiencia de la tripulación.
    const x={...r,size,window:clampInt(w,1,60,SIZES[size].days)};
    const tr=[...new Set(Array.isArray(traits)?traits.filter(k=>Object.hasOwn(TRAITS,k)):[])];
    if(tr.length){
      x.traits=tr;
      if(typeof o.acceptedOn==='string') x.daily=Object.fromEntries(Object.entries(daily&&typeof daily==='object'?daily:{}).filter(([d,n])=>DAY_RE.test(d)&&Number.isFinite(+n)&&+n>0).map(([d,n])=>[d,+n]));
    }
    const rt=typeof o.acceptedOn==='string'&&normRoute(route);
    if(rt){ x.route=rt; x.quota=Math.round(rt.legs.reduce((a,l)=>a+l.len,0)*2)/2; }
    if(typeof o.acceptedOn==='string') Object.assign(x,normAbilities({cd,used,boost,suppress,advance},tr,+o.progress||0));
    // Veta rica: cuántos materiales ha dado ya
    if(typeof o.acceptedOn==='string'&&tr.some(k=>(TRAITS[k].as||k)==='vein')&&Number.isInteger(vein)&&vein>0&&vein<=99) x.vein=vein;
    // las señales de un capítulo (core/beats.js): cuántas han llegado y la pendiente, una de las llegadas
    const evs=o.story&&MISSION_BY_ID[o.mid]?.events;
    if(typeof o.acceptedOn==='string'&&evs?.length&&Number.isInteger(beats)&&beats>=0&&beats<=evs.length){
      x.beats=beats;
      if(Number.isInteger(beat)&&beat>=0&&beat<beats) x.beat=beat;
    }
    const ans=normAnswer(answer,x); if(ans) x.answer=ans;
    if(!THREATS[threat]) return x;
    x.threat=threat;
    if(typeof o.acceptedOn!=='string') return x;   // oferta: solo la amenaza
    // Impactos por tramo (docs/plan-impactos-tramos.md): `wait`, los impactos que el escudo aún deja
    // pasar; el escudo de antes (`readyOn`, una fecha) queda listo. `struck`, los impactos ya llegados:
    // sin él (misión de antes del cambio) se cuentan al subir la barra los que ya quedaron atrás.
    // `strikes`, cuántos tiene una misión sin ruta.
    return {...x,shield:{armed:!!shield?.armed,wait:clampInt(shield?.wait,0,tr.some(k=>(TRAITS[k].as||k)==='shieldlock')?SHIELD_GAP_LOCK:SHIELD_GAP,0),...(shield?.extra===true?{extra:true}:{})},
      heavy:!!heavy,hits:clampInt(hits,0,999,0),blocked:clampInt(blocked,0,999,0),
      ...(Number.isInteger(struck)&&struck>=0&&struck<=99?{struck}:{}),
      ...(!rt&&Number.isInteger(strikes)&&strikes>0&&strikes<=18?{strikes}:{})};   // hasta 18: margen para las reglas de historia que suben los impactos
  };
  // habilidades de la tripulación (fase E): recargas, las de 1 por misión gastadas, el Doble turno
  // y el rasgo anulado por Moral alta. Las recargas y Moral alta acaban al llegar tu avance
  // (`progress`) a un número de puntos (docs/plan-impactos-tramos.md). Lo que queda más lejos que
  // la recarga más larga no puede ser de ahora: es de antes, cuando eran horas, y se descarta.
  const normAbilities=({cd,used,boost,suppress,advance},tr,progress)=>{
    const out={};
    const cds=Object.entries(cd&&typeof cd==='object'?cd:{}).filter(([k,v])=>ABILITIES[k]&&!ABILITIES[k].once&&Number.isFinite(+v)&&+v>progress&&+v<=progress+ABILITY_CD[0])
      .map(([k,v])=>[k,+v]);
    if(cds.length) out.cd=Object.fromEntries(cds);
    const us=[...new Set(Array.isArray(used)?used.filter(k=>ABILITIES[k]?.once):[])];
    if(us.length) out.used=us;
    if(boost===true) out.boost=true;
    // Anticipo (Comercio): lo adelantado y lo que se descuenta al cobrar, enteros con 0 < mc ≤ due
    const am=clampInt(advance?.mc,0,1e7,0), ad=clampInt(advance?.due,0,1e7,0);
    if(am>0&&ad>=am) out.advance={mc:am,due:ad};
    if(suppress&&tr.includes(suppress.trait)&&TRAITS[suppress.trait].kind==='bad'&&Number.isFinite(+suppress.until)&&+suppress.until>progress&&+suppress.until<=progress+MORALE_PTS)
      out.suppress={trait:suppress.trait,until:+suppress.until};
    return out;
  };
  // con plazo hace falta su fin; sin plazo, cuándo se aceptó (la experiencia de la tripulación cuenta desde ahí)
  const normContract=(c)=>!c?null:hasDeadline(c)?(c.endsOn?timed(unCargo(c,c.acceptedOn||t)):null)
    :Number.isFinite(+c.acceptedAt)&&c.acceptedOn?grouped(unCargo(c,c.acceptedOn)):null;
  // capítulo en grupo (fase 6 de los viajes): la propuesta y lo que lleva cada uno de la última foto
  const grouped=(c)=>{
    const {group,crew,...r}=c;
    if(typeof group!=='string'||!group||!r.story) return r;
    return {...r,group,chapter:clampInt(r.chapter,1,999,1),crew:(Array.isArray(crew)?crew:[]).filter(m=>m&&typeof m.name==='string'&&Number.isFinite(+m.points))
      .slice(0,10).map(m=>({name:m.name.slice(0,40),points:Math.max(0,+m.points),left:!!m.left,...(m.me?{me:true}:{})}))};
  };
  // cambio de casco en el muelle orbital (core/refit.js): de tu casco a otro que existe
  const hh=normHulls(s);
  const refitOk=(c)=>Object.hasOwn(HULLS,c.from??'')&&Object.hasOwn(HULLS,c.to??'')&&c.from!==c.to&&c.from===hh.hull&&Number.isFinite(+c.acceptedAt);
  const refit=(c)=>{
    if(c?.kind!=='refit') return c;
    if(!Object.hasOwn(hh.hulls,c.to)) hh.hulls[c.to]={worn:false};   // ya se pagó al empezar
    const back=!!c.back;
    return {...c,hours:clampMin(c.hours,1/60,72,48),paid:clampInt(c.paid,0,1e6,0),first:!!c.first,told:clampInt(c.told,0,9,0),back,
      ...(back?{backAt:Number.isFinite(+c.backAt)?+c.backAt:+c.acceptedAt,backH:clampMin(c.backH,REFIT_BACK_MIN,REFIT_BACK_MAX,1)}:{})};
  };
  // salto por ruta conocida (docs/plan-rutas-conocidas.md): `known` solo si es true
  const jumped=(c)=>{ if(c?.kind!=='jump') return c; const {known,work,...r}=c; return {...r,...(known===true?{known:true}:{}),...(work?{work:normWork(work)}:{})}; };
  const sh={
    modules,
    name:normShipName(s?.name),
    ...hh,
    system:Object.hasOwn(SYSTEMS,s?.system??'')?s.system:HOME,
    // último salto de la alianza ya aplicado (core/travel.js, followJump)
    trip:typeof s?.trip==='string'?s.trip:null,
    // último capítulo en grupo ya aplicado (core/chapters.js, followChapter)
    chapter:typeof s?.chapter==='string'?s.chapter:null,
    // capítulo en grupo que terminó para ti sin acabar (lo abandonaste, se canceló…): no se vuelve a él
    quit:typeof s?.quit==='string'?s.quit:null,
    // el salto no tiene cuota: vale si su destino existe
    contract:noUrgent(refit(jumped(normContract(c&&c.id&&(c.kind==='jump'?Object.hasOwn(SYSTEMS,c.to??''):c.kind==='refit'?refitOk(c):c.quota>0)?sized(kinded(c)):null)))),
    board:{
      offers:(Array.isArray(b?.offers)?b.offers:[]).filter(o=>o&&o.id&&o.quota>0&&o.reward&&!o.story).map(o=>o.postedOn?unCargo(o,t):{...unCargo(o,t),expiresOn:todayStr(exp)}).map(kinded).filter(o=>!hasDeadline(o)).map(sized).map(noUrgent),   // las que tenían plazo eran urgentes: ya no hay
      signal:Math.min(1,Math.max(0,+b?.signal||0)), sigAt:Number.isFinite(+b?.sigAt)&&+b.sigAt>0?+b.sigAt:null,
      repUntil:typeof b?.repUntil==='string'?b.repUntil:null,
      // deuda del Anticipo sin devolver: bloquea el tablón hasta saldarla (core/missions.js)
      debt:clampInt(b?.debt,0,1e7,0),
      news:{got:clampInt(b?.news?.got,0,999,0),lost:clampInt(b?.news?.lost,0,999,0)}
    },
    // capítulos de historia hechos en cada sistema, y la numeración que usan (renumberStory)
    storyV:STORY_V,
    story:Object.fromEntries(Object.entries(s?.story&&typeof s.story==='object'?s.story:{}).filter(([k])=>Object.hasOwn(SYSTEMS,k)).map(([k,n])=>[k,clampInt(n,0,999,0)]).filter(([,n])=>n>0)),
    // las rutas que conoce tu alianza (las copia la foto, core/chapters.js): al fundar otra, te las llevas
    routes:[...new Set(Array.isArray(s?.routes)?s.routes.filter(k=>typeof k==='string'&&k!==HOME&&Object.hasOwn(SYSTEMS,k)):[])],
    // pistas de Aquerón ya anunciadas en la bitácora (core/aqueron.js)
    clues:clampInt(s?.clues,0,99,0),
    // el final de cada historia con varias versiones (Aquerón), el de tu alianza: {aqueron:'sellar'}
    endings:Object.fromEntries(Object.entries(s?.endings&&typeof s.endings==='object'?s.endings:{})
      .filter(([k,e])=>Object.hasOwn(SYSTEMS,k)&&SYSTEMS[k].endings.some(m=>m.ending===e))),
    activity:(s?.activity&&typeof s.activity==='object')?s.activity:{},
    // fatiga de la tripulación (core/fatigue.js): medidor único del día
    fatigue:normFatigue(s?.fatigue),
    // sobrecarga de la nave (core/overload.js): avance de misión y golpes de hoy
    overload:normOverload(s?.overload),
    // contadores diarios de Pilotaje y Mantenimiento (core/ship.js)
    roleDay:normRoleDay(s?.roleDay),
    // barra de cada material, de 0 a 1 (core/material.js); en las partidas de antes, vacía
    fill:normFill(s?.fill),
    // estudio del destino: mejor paga en la primera misión que se acepte (core/shipwork.js)
    deal:s?.deal===true,
    // lo marcado y aún sin liberar (core/reactor.js)
    reactor:normReactor(s?.reactor),
    // lo comprado hoy en el mercado de este sistema (core/shipyard.js); en las partidas de antes, nada
    market:normMarket(s?.market),
    lastTick:typeof s?.lastTick==='string'?s.lastTick:null,
    rot:clampInt(s?.rot,0,1e9,0),
    crew:(Array.isArray(s?.crew)?s.crew:[]).filter(m=>m&&ROLES[m.role]&&typeof m.name==='string'&&typeof m.until==='string')
      .map(m=>{ const lv=clampInt(m.lv,1,CREW_LV.length,1); return {id:normId(m.id),name:crewName(m.name)||'Tripulante',role:m.role,lv,xp:Math.max(CREW_LV[lv-1].xp,clampInt(m.xp,0,1e7,0)),wage:clampInt(m.wage,0,1e6,CREW_LV[0].wage),until:m.until,cancel:!!m.cancel,...owedOf(m)}; }),
    crewBoard:(s?.crewBoard&&typeof s.crewBoard.week==='string'&&Array.isArray(s.crewBoard.cands))
      ?{week:s.crewBoard.week,cands:s.crewBoard.cands.filter(x=>x&&ROLES[x.role]&&typeof x.name==='string').map(x=>({id:normId(x.id),name:x.name,role:x.role,lv:clampInt(x.lv,1,CREW_HIRE_MAX,1)}))}
      :{week:null,cands:[]},
    log:normLog(s?.log),
    books:normBooks(s?.books),
    updates:(Array.isArray(s?.updates)?s.updates:[]).filter(x=>typeof x==='string').slice(-100),
    // la copia de la nave insignia de tu alianza (core/flagship.js); null sin alianza o sin nave
    flag:normFlag(s?.flag),
    // tu oficial de enlace en la nave insignia; se queda contigo aunque cambies de alianza
    liaison:normLiaison(s?.liaison),
    // la cantina y la cocina (core/cantina.js); en las partidas de antes, nada oído
    cantina:normCantina(s?.cantina),
    // reparaciones de aliados ya aplicadas (core/allyrepair.js): sus id, las últimas 50
    allyRepairs:[...new Set(Array.isArray(s?.allyRepairs)?s.allyRepairs.filter(x=>Number.isInteger(x)&&x>0):[])].slice(-50),
    recentMissions:(Array.isArray(s?.recentMissions)?s.recentMissions:[]).filter(id=>typeof id==='string'&&MISSION_BY_ID[id]).slice(-RECENT_MAX)
  };
  sh.chronicle=Array.isArray(s?.chronicle)?normChronicle(s.chronicle):seedChronicle(sh);
  return sh;
}
// Crónica de la historia (core/chronicle.js): lo que has vivido de la historia
// de cada sistema, sin caducidad. Cada entrada es un hecho, sin texto: los
// relatos salen del contenido (systems/*.js) al pintarla.
//   {k:'arrive', sys, at}              llegaste al sistema (su cita, su viaje y su llegada)
//   {k:'go', sys, n, at, crew:[nombres]}  saliste al capítulo n (su relato de entrada)
//   {k:'done', sys, n, at, fast}       terminaste el capítulo n (su final); fast: a tiempo para la bonificación de rapidez, que ya no existe (solo en las de antes)
//   {k:'clue', n, at}                  la señal de Aquerón llegó a la etapa n
//   {k:'end', sys, n, e, at}           el final de la historia con varias versiones: el que ganó tu alianza
// En el final con varias versiones (Aquerón), 'go' y 'done' llevan además `e`, la versión.
// `at` es null en lo que se rellenó de una partida de antes de la crónica.
export const CHRONICLE_KINDS=['arrive','go','done','clue','end'];
export function normChronicle(a){
  const at=(v)=>v!==null&&Number.isFinite(+v)&&+v>0?+v:null;
  const okSys=(id)=>id!==HOME&&Object.hasOwn(SYSTEMS,id??'');
  const okN=(e)=>Number.isInteger(e.n)&&e.n>=1&&e.n<=(e.k==='clue'?AQUERON.signal.length:Math.max(SYSTEMS[e.sys].story.length,SYSTEMS[e.sys].finale));
  const okE=(e)=>typeof e.e==='string'&&SYSTEMS[e.sys]?.endings.some(m=>m.chapter===e.n&&m.ending===e.e);
  return (Array.isArray(a)?a:[]).filter(e=>e&&CHRONICLE_KINDS.includes(e.k)&&(e.k==='clue'||okSys(e.sys))&&(e.k==='arrive'||okN(e))
      &&(e.k!=='end'||okE(e))&&(e.n<=SYSTEMS[e.sys]?.story.length||e.k==='clue'||e.k==='arrive'||okE(e))).map(e=>({
    k:e.k, ...(e.k==='clue'?{}:{sys:e.sys}), ...(e.k==='arrive'?{}:{n:e.n}), at:at(e.at),
    ...(e.k==='go'?{crew:(Array.isArray(e.crew)?e.crew:[]).filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,40))}:{}),
    ...(e.k==='done'&&e.fast?{fast:true}:{}),   // a tiempo para la bonificación de rapidez: solo en los de antes
    ...(okE(e)?{e:e.e}:{})
  })).slice(-CHRONICLE_MAX);
}
// Una partida de antes de la crónica la empieza con lo que ya se sabe: los
// sistemas con historia (y en el que estás), los capítulos hechos y las pistas
// anunciadas. Sin fechas ni compañeros: eso no se guardaba.
export function seedChronicle(sh){
  const C=[], here=sh.system!==HOME&&!sh.story[sh.system];
  for(const [sys,n] of Object.entries(sh.story)){
    if(sys===HOME) continue;
    C.push({k:'arrive',sys,at:null});
    for(let i=1;i<=Math.min(n,SYSTEMS[sys].story.length);i++) C.push({k:'done',sys,n:i,at:null});
  }
  if(here) C.push({k:'arrive',sys:sh.system,at:null});
  for(let i=1;i<=Math.min(sh.clues,AQUERON.signal.length);i++) C.push({k:'clue',n:i,at:null});
  return C;
}
// La bitácora va en la partida —y en la nube— para que lo que pasó mientras
// no mirabas sobreviva a recargar. `seen`: ya se avisó al entrar en la nave;
// `read`: ya se abrió en la bitácora (o se aceptó, si es un informe).
export const LOG_KINDS=['mission','crew','wear','board','books','travel','refit','rank','vr','settings','market','reactor','flagship'], LOG_TONES=['win','warn','bad','info'];
// Novedades retiradas: si ya llegaron a una partida, se borran de su bitácora.
export const WITHDRAWN_UPDATES=['Novedad: capítulos de Aquerón con reglas y señales','Cambio en las habilidades: ya no dan XP'];
// Una línea retirada de una novedad que sigue: también se borra de las ya entregadas.
const WITHDRAWN_LINE=/^(• )?No dan nada a cambio: ni ¢/;
export function normLog(a){
  const num=(v)=>Number.isFinite(+v)?+v:0;
  return (Array.isArray(a)?a:[]).filter(e=>e&&typeof e.title==='string'&&LOG_KINDS.includes(e.kind)&&!(e.upd&&WITHDRAWN_UPDATES.includes(e.title))).map(e=>({
    id:String(e.id||uid()), at:num(e.at), day:typeof e.day==='string'?e.day:todayStr(), kind:e.kind,
    big:!!e.big, tone:LOG_TONES.includes(e.tone)?e.tone:'info', title:e.title,
    // «Simulacro de abordaje» pasó a llamarse «Peligro biológico»: la novedad ya entregada también
    lines:(Array.isArray(e.lines)?e.lines:[]).filter(x=>typeof x==='string'&&!(e.upd&&WITHDRAWN_LINE.test(x))).map(x=>x.replace(/^(• )?Simulacro de abordaje$/,'$1Peligro biológico')),
    story:typeof e.story==='string'&&e.story?e.story.slice(0,900):null,
    quote:typeof e.quote==='string'&&e.quote?e.quote.slice(0,200):null,
    rew:e.rew&&typeof e.rew==='object'?{mc:num(e.rew.mc),xp:num(e.rew.xp),mats:e.rew.mats&&typeof e.rew.mats==='object'?e.rew.mats:{}}:null,
    got:num(e.got), lost:num(e.lost), seen:!!e.seen, read:!!e.read, ...(e.upd?{upd:true}:{})
  })).slice(-LOG_MAX);
}
// Una partida nueva ya empieza con lo que anuncian las novedades: no las recibe.
export function freshState(){ return {tasks:[],habits:[],projects:[],wallet:{mc:0,ecos:0,nexos:0,ale:0,bio:0},ship:{...normShip(null),updates:UPDATES.map(u=>u.id)},focus:normFocus(null),cmd:{xp:0,stats:normStats(null),marked:{}},settings:{...normSettings(null),areaNames:{}},rpg:normRpg(null)}; }
// Protocolo Forster: lista larga persistente (líneas que apuntan a tareas/hábitos o acciones rápidas propias)
export function normFocus(f){
  const lines=(Array.isArray(f?.lines)?f.lines:[]).filter(l=>l&&typeof l.id==='string'&&['task','habit','acc'].includes(l.kind)&&typeof l.ref==='string'&&(l.kind!=='acc'||typeof l.title==='string'))
    .map(l=>({id:l.id,kind:l.kind,ref:l.ref,...(l.kind==='acc'?{title:l.title}:{}),...(l.kind==='acc'&&l.grant&&typeof l.grant==='object'?{grant:l.grant}:{}),...(l.kind==='acc'&&typeof l.doneOn==='string'?{doneOn:l.doneOn}:{}),dotted:!!l.dotted,status:['progress','done'].includes(l.status)?l.status:null,re:clampInt(l.re,0,999,0),added:Number.isFinite(+l.added)?+l.added:Date.now()}));
  const counts=(o)=>({progress:clampInt(o?.progress,0,1e6,0),done:clampInt(o?.done,0,1e6,0),mc:clampInt(o?.mc,0,1e9,0)});
  return {lines,phase:f?.phase==='work'?'work':'prep',day:typeof f?.day==='string'?f.day:null,workStart:Number.isFinite(+f?.workStart)&&f?.workStart!==null?+f.workStart:null,
    session:counts(f?.session),round:counts(f?.round)};
}
// Ajustes: van en la partida para viajar con la cuenta y con los archivos.
// Solo entran claves conocidas y del tipo de su valor por defecto.
// Contabilidad se llamó showBooks y salió encendida; ahora es showLedger y empieza
// apagada: el nombre viejo se descarta, así que se apaga también en las partidas de antes.
// Vista con la que arranca la app: la última guardada, o siempre Commander si el ajuste lo pide.
// La parte del juego: Spaceship (Nave, Alianza, VR Training, Contabilidad) y Starport.
// Solo ahí salen los informes y los avisos de la bitácora; en Commander y en el
// Protocolo Forster no aparece nada de la gamificación (features/log.js).
// 'books' ya no es una vista (es Tripulación › Cuentas), pero puede estar guardada como la última: setMode la lleva allí.
export const GAME_VIEWS = ['ship', 'crew', 'alliance', 'vr', 'books', 'starport'];
export const gameView = (m) => GAME_VIEWS.includes(m);
export const START_VIEWS = ['focus', ...GAME_VIEWS];
export function startMode(saved, settings){ return !settings?.startCommander && START_VIEWS.includes(saved) ? saved : 'commander'; }
// Al volver del segundo plano tras RESUME_MS fuera, el ajuste también manda: de
// cualquier pestaña de Spaceship o de Starport se vuelve a Commander. El Protocolo Forster no
// se toca (salir de él pasa por su aviso) y una visita corta, tampoco.
export const RESUME_MS = 60e3;
export function resumeMode(mode, settings, awayMs){ return settings?.startCommander && awayMs>=RESUME_MS && START_VIEWS.includes(mode) && mode!=='focus' ? 'commander' : null; }
export function normSettings(x){ const d={showStreaks:true,showEvents:true,showProjects:true,badgeEvents:false,allyEvents:true,showVR:false,showLedger:false,startCommander:false,tacticalFirst:false,reactor:true,reactorCount:true}; if(x) for(const k of Object.keys(d)) if(typeof x[k]===typeof d[k]) d[k]=x[k]; return d; }
// Nombres propios de las áreas: la clave interna (Spirit…) no cambia nunca; vacío = el de siempre.
export const AREA_NAME_MAX = 24;
export function normAreaNames(x){ const d={}; for(const a of AREAS){ const v=typeof x?.[a]==='string'?x[a].trim().slice(0,AREA_NAME_MAX):''; if(v&&v!==a) d[a]=v; } return d; }
export function normWallet(w){ const d={mc:0,ecos:0,nexos:0,ale:0,bio:0}; if(w) for(const k of Object.keys(d)) if(Number.isFinite(+w[k])) d[k]=Math.max(0,Math.floor(+w[k])); return d; }
// Proyectos: lista propia con fecha límite opcional. Los hábitos no llevan
// proyecto: un proyecto se termina y un hábito no.
export function normProjects(a){
  const seen=new Set();
  return (Array.isArray(a)?a:[]).filter(p=>p&&typeof p==='object'&&typeof p.name==='string'&&p.name.trim())
    .map(p=>({id:normId(p.id), name:p.name.trim().slice(0,80),
      due:/^\d{4}-\d{2}-\d{2}$/.test(p.due||'')?p.due:null,
      hideTasks:p.hideTasks===true,
      ...(clampInt(p.donePast,0,1e6,0)?{donePast:clampInt(p.donePast,0,1e6,0)}:{}),
      createdAt:Number.isFinite(+p.createdAt)?+p.createdAt:Date.now()}))
    .filter(p=>!seen.has(p.id)&&seen.add(p.id));
}
// normaliza un estado guardado (localStorage o partida importada)
export function normState(s){
  const items=(a)=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&typeof x.title==='string'):[];
  const st={tasks:items(s?.tasks),habits:items(s?.habits)};
  // `normId`: un id inyectado (o que no es cadena) se regenera en uno seguro,
  // porque las vistas lo meten en atributos HTML.
  st.tasks.forEach(x=>{ if(typeof x.id!=='string'||!SAFE_ID.test(x.id)) x.id=uid(); });
  st.habits.forEach(h=>{ if(typeof h.id!=='string'||!SAFE_ID.test(h.id)) h.id=uid(); });
  [...st.tasks,...st.habits].forEach(x=>{ if(typeof x.notes==='string'&&x.notes.trim()) x.notes=x.notes.slice(0,NOTES_MAX); else delete x.notes; });
  st.habits.forEach(h=>{ if(!HABIT_TYPES.includes(h.type)) h.type='daily'; const p=clampInt(h.past,0,1e6,0); if(p) h.past=p; else delete h.past; });
  // Mensuales: días del mes 1–31, sin repetir y en orden. Sin ninguno válido, pasa a diario.
  st.habits.forEach(h=>{
    if(h.type!=='monthly'){ delete h.mdays; return; }
    const m=[...new Set((Array.isArray(h.mdays)?h.mdays:[]).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=31))].sort((a,b)=>a-b);
    if(m.length) h.mdays=m; else { h.type='daily'; delete h.mdays; }
  });
  // Días pospuestos (core/habits.js): cada uno pasa al siguiente o, con '', solo se salta.
  st.habits.forEach(h=>{
    if(h.moved===undefined) return;
    const m=h.type!=='free'&&h.type!=='neg'&&h.moved&&typeof h.moved==='object'?Object.entries(h.moved).filter(([d,to])=>DAY_RE.test(d)&&(to===''||to===addDays(d,1))):[];
    if(m.length) h.moved=Object.fromEntries(m); else delete h.moved;
  });
  // origen de lo importado de otra app ('taskhero:<id>'): evita duplicar al volver a importar
  [...st.tasks,...st.habits].forEach(x=>{ if(typeof x.src!=='string'||!x.src||x.src.length>200) delete x.src; if(x.thOff!==true) delete x.thOff; });
  // orden manual de las listas: entero no negativo opcional; si no, orden automático
  [...st.tasks,...st.habits].forEach(x=>{ const o=normOrd(x.ord); if(o===null) delete x.ord; else x.ord=o; });
  [...st.tasks,...st.habits].forEach(x=>{ if(!EFFORT[x.diff]) x.diff='normal'; if(!Array.isArray(x.areas)) x.areas=[]; x.areas=[...new Set(x.areas.map(a=>a==='Family'?'Social':a==='Work'?'Craft':a).filter(a=>AREAS.includes(a)))]; });
  st.projects=normProjects(s?.projects);
  // una tarea va en un proyecto como mucho; si el proyecto ya no existe, se queda sin él
  const pids=new Set(st.projects.map(p=>p.id));
  st.tasks.forEach(x=>{ x.projectId=(typeof x.projectId==='string'&&pids.has(x.projectId))?x.projectId:null; });
  st.wallet=normWallet(s?.wallet); st.ship=normShip(s?.ship); st.focus=normFocus(s?.focus); st.settings=normSettings(s?.settings); st.settings.areaNames=normAreaNames(s?.settings?.areaNames);
  // partidas sin rango: los méritos se calculan con el historial (tareas hechas y días de hábito cumplidos)
  // VR Training: el minijuego guarda aquí todo lo suyo y no toca nada más.
  st.rpg=normRpg(s?.rpg);
  st.cmd={xp:Number.isFinite(+s?.cmd?.xp)?Math.max(0,Math.floor(+s.cmd.xp)):retroXP(st),stats:normStats(s?.cmd?.stats),marked:normMarked(s?.cmd?.marked)};
  return st;
}
const r2=(v)=>Math.round(v*100)/100;
// Puntos de esfuerzo marcados cada día (core/marked.js).
export function normMarked(x){
  const o={}; if(x&&typeof x==='object') for(const [d,v] of Object.entries(x)) if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(+v)&&+v>0) o[d]=r2(+v);
  return o;
}
// Rutina de salto (core/shipwork.js): los puntos pagados y los beneficios ya dados.
const WORK_IDS=['mats','fix','deal','crew'];
export const normWork=(w)=>({pts:Number.isFinite(+w?.pts)&&+w.pts>0?r2(+w.pts):0,got:(Array.isArray(w?.got)?w.got:[]).filter(k=>WORK_IDS.includes(k)).slice(0,WORK_MAX)});
// Entradas del reactor: bien formadas, sin ids repetidos y como mucho REACTOR_KEEP.
// No se recorta a REACTOR_MAX: lo que pasa de ahí se libera (y se paga) en el cambio de día.
// En un hábito libre, `v` es la lista de lo que vale cada toque y `n` cuántos son.
// Pendientes guardados con los antiguos tramos: se normalizan a valor completo
// (`v = ef`, o un `ef` por toque en los libres); lo ya cobrado no se toca.
const REACTOR_KINDS=['task','acc','habit','free'];
export function normReactor(a){
  const seen=new Set(), num=(v)=>Number.isFinite(+v)&&+v>=0?r2(+v):null;
  return (Array.isArray(a)?a:[]).filter(e=>e&&typeof e.id==='string'&&!seen.has(e.id)&&typeof e.ref==='string'&&REACTOR_KINDS.includes(e.kind)&&DAY_RE.test(e.key)&&num(e.ef)!=null&&seen.add(e.id)).map(e=>{
    const ef=num(e.ef), free=e.kind==='free';
    const taps=free&&Array.isArray(e.v)?e.v.map(num).filter(x=>x!=null).length:0;
    const v=free?Array(taps).fill(ef):ef;
    return {id:e.id,ref:e.ref,kind:e.kind,key:e.key,at:Number.isFinite(+e.at)&&+e.at>0?+e.at:Date.now(),ef,v,
      diff:EFFORT[e.diff]?e.diff:'normal',areas:(Array.isArray(e.areas)?e.areas:[]).filter(x=>AREAS.includes(x)),title:typeof e.title==='string'?e.title.slice(0,200):'',n:free?v.length:1,...(typeof e.jump==='string'&&e.jump?{jump:e.jump}:{})};
  }).filter(e=>e.kind!=='free'||e.n>0).slice(-REACTOR_KEEP);
}
// Movimientos del mercado: el día y, por sistema y material, lo comprado y lo vendido
// ({day, bought:{madre:{bio:4}}, sold:{madre:{ecos:2}}}). Antes solo se guardaba lo
// comprado y el último sistema ({day, sys, bought:{bio:4}}): se pasa al formato nuevo
// sin perder lo de hoy.
export function normMarket(m){
  if(!m||!DAY_RE.test(m.day)) return null;
  const old=typeof m.sys==='string', perBought=old?{[m.sys]:m.bought}:(m.bought&&typeof m.bought==='object'?m.bought:{});
  const perSold=old?{}:(m.sold&&typeof m.sold==='object'?m.sold:{});
  const clean=(per)=>{
    const out={};
    for(const [sys,b] of Object.entries(per)){
      if(!Object.hasOwn(SYSTEMS,sys)) continue;
      const o={}; for(const k of Object.keys(RES)){ const n=clampInt(b?.[k],0,1e6,0); if(n&&k!=='mc') o[k]=n; }
      if(Object.keys(o).length) out[sys]=o;
    }
    return out;
  };
  const bought=clean(perBought), sold=clean(perSold);
  return Object.keys(bought).length||Object.keys(sold).length?{day:m.day,bought,sold}:null;
}
// Barra de cada material: [0, 1) con dos decimales.
export function normFill(x){
  const o={}; for(const k of Object.keys(RES)){ const v=+x?.[k]; if(Number.isFinite(v)&&v>0) o[k]=Math.min(0.99,r2(v)); }
  return o;
}
// contadores de la hoja de servicios que no se pueden deducir del historial (empiezan en 0 en partidas antiguas)
export function normStats(x){ const d={missions:0,rounds:0,hires:0,tasksPast:0,allyRepaired:0,flagGiven:0}; if(x) for(const k of Object.keys(d)) d[k]=clampInt(x[k],0,1e6,0); return d; }
// Usa los valores de antes de las dificultades (tarea 10, hábito 5): solo corre
// una vez, en partidas que aún no tenían méritos.
export function retroXP(st){
  let xp=st.tasks.filter(x=>x.done).length*10;
  for(const h of st.habits) if(h.type!=='neg') xp+=Object.values(h.log||{}).filter(n=>n>=1).length*5;
  return xp;
}
export function load(){
  let raw=null;
  try{ raw=localStorage.getItem(KEY); }catch{}
  if(!raw) return freshState();
  try{ return normState(JSON.parse(raw)); }
  catch(err){
    // La copia que falló se guarda aparte (FAILED_KEY) para no pujarla con una
    // partida nueva en el siguiente guardado, y se avisa.
    try{ localStorage.setItem(FAILED_KEY, raw); }catch{}
    emit('loadFailed',{raw});
    return freshState();
  }
}
// La partida en curso. Otros módulos la importan, así que nunca se reasigna:
// para cambiarla entera se sustituye su contenido con setState().
export const state = {};
export function setState(s){ for(const k of Object.keys(state)) delete state[k]; Object.assign(state,s); }
// `auto`: un guardado automático (cambio de día, señal del tablón), que la nube no
// cuenta como cambio tuyo (lib/sync.js).
export function save({auto=false}={}){ localStorage.setItem(KEY, JSON.stringify(state)); emit('saved',{auto}); }

// Nombre visible de un área.
export const areaName=(a)=>state.settings?.areaNames?.[a]||a;
