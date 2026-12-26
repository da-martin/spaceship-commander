/* La nave insignia en Spaceship › Alianza (docs/plan-nave-insignia.md, fase 5): una sección
 * debajo de los miembros, con el dibujo (ui/flagship-art.js) en una ventana con scroll, la obra
 * o las salas, el Puente (su escena, en ui/bridge-art.js) y las hojas de encargar, aportar y rebautizar.
 *
 * Qué se ve lo decide core/flagship.js (flagSection): antes del encargo, solo el fundador.
 * Se ve con FLAGSHIP_ON o, para probarla antes, con localStorage
 * 'spaceship-commander:flagship' = '1' (y el servidor con FLAGSHIP_ON = "1"). */
import { FLAGSHIP_BUILD, FLAGSHIP_HULLS, FLAGSHIP_ON, FLAGSHIP_ROOMS, HULLS, LIAISON_NAME_MAX, LIAISON_TONES } from '../config.js';
import { cardHealth, cleanCard, liveCard, shipCard } from '../core/card.js';
import { LIAISON_LINES, liaisonOf, setLiaison } from '../core/liaison.js';
import { FLAG_LV_MAX, FLAG_ROOMS, bridgeFresh, bridgeMap, bridgeWall, canRepick, flagCost, flagJump, flagWaits, flagLvTotal, flagWhereTxt, flagMissing, flagNameOf, flagSection, giveOpts, payGive, roomNext, roomNow, settleGive, storyDone } from '../core/flagship.js';
import { save, state } from '../store.js';
import { HOME, SYSTEMS, sysOf } from '../systems.js';
import { ally, giveFlag, nameFlag, orderFlag, repickFlag } from '../sync/alliance.js';
import { cloud } from '../sync/cloud.js';
import { syncFlag } from '../features/alliance-share.js';
import { escapeHtml, fDate, fmtN, todayStr } from '../util.js';
import { bridgeScene, whereTxt } from './bridge-art.js';
import { FLAG_W, flagStage, flagshipArt, roomAnchor, roomThumb } from './flagship-art.js';
import { render } from './commander.js';
import { toast } from './toast.js';

const PREVIEW='spaceship-commander:flagship', HINTKEY='spaceship-commander:flag-swipe', ASKKEY='spaceship-commander:liaison-asked', BRIDGEKEY='spaceship-commander:bridge-seen';
export const flagshipOn=()=>{ if(FLAGSHIP_ON) return true; try{ return localStorage.getItem(PREVIEW)==='1'; }catch{ return false; } };

const ERR={
  bad_hull:'Ese casco no existe.',
  already_ordered:'La nave insignia ya está encargada.',
  no_repick:'La nave insignia ya no se puede cambiar.',
  no_flagship:'La alianza aún no tiene nave insignia.',
  not_launched:'Las salas se abren al botar la nave.',
  max_level:'Eso ya está al máximo.',
  busy:'Otro aliado estaba aportando a la vez. Inténtalo de nuevo.',
  bad_name:'El nombre no puede pasar de 20 caracteres.',
  not_founder:'Solo el fundador puede hacer eso.',
  not_ready:'La nave insignia aún no está preparada en el servidor.',
  no_alliance:'Ya no estás en esa alianza.',
  bad_request:'No se pudo hacer. Inténtalo de nuevo.',
  network:'No se pudo conectar. Inténtalo de nuevo.',
};
// Una línea de cada casco para elegirlo (docs/plan-nave-insignia.md, «El casco»).
const HULL_LINE={
  cuna:'Una fortaleza con la proa partida en dos y un gran cañón en medio. Las naves salen del hangar al abrigo de las dos proas.',
  lanza:'Un casco fino y continuo, con dos anillos habitables, el hangar en dos góndolas y una proa de raíles.',
  portanaves:'Un portaviones, con su pista en ángulo, sus catapultas y el Puente en una isla a un lado de la cubierta.',
  goleta:'Un casco esbelto con tres pares de velas solares, el Puente a popa y el Hangar en el castillo de proa, detrás de un bauprés.',
  ariete:'Un martillo blindado con su escudo por delante, un cuello de depósitos a la vista y dos motores enormes a popa.',
  ciudadela:'Un acorazado escalonado como un zigurat, con el Puente en lo más alto y cuatro bahías en los costados.',
};
const INTRO_BUILD='Una nave para toda la alianza. Construidla entre todos, etapa a etapa. Cuando esté botada os dejará cambiar de casco donde estéis, formará a la tripulación y acortará vuestros saltos.';
const FOOT='Lo que aportas no se devuelve y nadie ve cuánto has puesto. Las ventajas son para todos los miembros.';

// Lo que solo vive mientras miras la vista: el casco elegido antes de encargar o de cambiarlo, la hoja abierta
// ({kind:'order', hull} | {kind:'repick', hull} | {kind:'give', room, mc} | {kind:'name'} | {kind:'liaison', tone, name}), el scroll de cada ventana y si
// ya se ha centrado en el hangar. `bridge`: el cuadro del Puente está desplegado; `seen`: el último Puente visto.
const ui={ pick:null, sheet:null, busy:false, scroll:{}, bridge:false, seen:undefined };
let hooks={ rerender:()=>{}, reload:async()=>{}, open:()=>{} };

const btn='px-3 h-11 rounded-lg text-sm bg-slate-800 border border-slate-700 text-slate-200 hover:border-cyan-600';
// «1,600»: con coma de miles, también en los de cuatro cifras.
const fmt=(n)=>fmtN(Math.round(n));
const mcTxt=(n)=>`${fmt(n)} ¢`;
const bar=(pot,cost,label)=>{ const p=Math.min(100,Math.round(pot/cost*100));
  return `<div class="flex items-center gap-2">
      <div class="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuenow="${pot}" aria-valuemin="0" aria-valuemax="${cost}"><div class="h-full bg-amber-400 rounded-full" style="width:${p}%"></div></div>
      <span class="mono text-xs text-amber-200 whitespace-nowrap">${fmt(pot)} / ${mcTxt(cost)}</span>
    </div>`; };
const pipsTxt=(lv,max)=>`<span class="mono text-[12px] tracking-[.2em] ${lv>=max?'text-emerald-300':'text-cyan-300'}" aria-label="Nivel ${lv} de ${max}">${'●'.repeat(lv)}${'○'.repeat(max-lv)}</span>`;
// Las naves de los miembros, por orden de llegada a la alianza, con su tarjeta (al día con la foto: liveCard).
const escortOf=(a,me)=>a.members.slice().sort((x,y)=>(x.joinedAt||0)-(y.joinedAt||0)).map(m=>({id:m.id,name:m.name,card:m.id===me?shipCard():liveCard(cleanCard(m.ship),m,a)}));

/* ---------- la ventana con scroll ---------- */
// `key`: qué ventana es (el scroll se recuerda entre repintados).
function win(key,svg,{pick=false}={}){
  let hint='';
  try{ if(!localStorage.getItem(HINTKEY)) hint=`<div class="fs-hint" data-fshint aria-hidden="true">Desliza para recorrer la nave</div>`; }catch{}
  return `<div class="relative mt-3">
      <div class="fs-win${pick?' fs-pick':''}" data-fswin="${key}" tabindex="0" role="group" aria-label="Dibujo de la nave insignia. Desliza o usa las flechas para recorrerla.">${svg}</div>
      <div class="fs-edge fs-edge-l" aria-hidden="true"></div><div class="fs-edge fs-edge-r" aria-hidden="true"></div>
      ${hint}
    </div>`;
}
const reduced=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch{ return false; } };
// Lleva la ventana a la x del dibujo `x` (en unidades del lienzo), centrada.
function scrollToX(el,x,smooth=true){
  const svg=el.querySelector('svg'); if(!svg) return;
  const k=svg.getBoundingClientRect().width/FLAG_W;
  el.scrollTo({left:Math.max(0,x*k-el.clientWidth/2),behavior:smooth&&!reduced()?'smooth':'auto'});
}
// Los degradados de los bordes: solo donde queda nave por ver.
function edges(el){
  const box=el.parentElement, max=el.scrollWidth-el.clientWidth;
  box.querySelector('.fs-edge-l')?.classList.toggle('on',el.scrollLeft>4);
  box.querySelector('.fs-edge-r')?.classList.toggle('on',el.scrollLeft<max-4);
}

// Tras pintar la vista: cada ventana vuelve a donde estaba o, la primera vez, se centra en el hangar.
// Con la vista oculta no hay medidas: se deja para el siguiente repintado.
export function paintFlag(){
  const a=ally.data?.alliance, hull=a?.flagship?.hull;
  document.querySelectorAll('[data-fswin]').forEach(el=>{
    if(!el.clientWidth) return;
    const key=el.dataset.fswin;
    if(ui.scroll[key]!=null) el.scrollLeft=ui.scroll[key];
    else if(key==='pick') ui.scroll[key]=el.scrollLeft=0;
    else if(key==='bridge') ui.scroll[key]=el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;   // la mesa y el holograma
    else{ scrollToX(el,roomAnchor(hull,'hangar'),false); ui.scroll[key]=el.scrollLeft; }
    edges(el);
  });
  // El Puente recién mejorado ya se ha visto: sigue desplegado hasta que lo pliegues tú.
  const blv=a?.flagship?.rooms?.bridge?.lv||0;
  if(document.querySelector('[data-fswin="bridge"]')?.clientWidth&&bridgeFresh(bridgeSeen(),a.id,blv)){
    ui.bridge=true; ui.seen={id:a.id,lv:blv};
    try{ localStorage.setItem(BRIDGEKEY,JSON.stringify(ui.seen)); }catch{}
  }
  // La primera vez que ves la nave con la alianza sin haber elegido oficial, la hoja se abre sola.
  const ask=document.querySelector('[data-liaison-ask]');
  if(ask?.clientWidth&&!ui.sheet){
    let asked=true; try{ asked=localStorage.getItem(ASKKEY)==='1'; localStorage.setItem(ASKKEY,'1'); }catch{}
    if(!asked) openLiaison();
  }
}

// Cada minuto (ui/alliance-view.js, tickAlliance): la cuenta atrás de la cabecera baja sin repintar
// la sección. La llegada sí la repinta entera (el túnel se va): eso lo decide allyPhase.
export function paintFlagClock(){
  const el=document.querySelector('[data-flag-where]'), a=ally.data?.alliance;
  if(el&&a?.flagship) el.textContent=flagWhereTxt(a);
}

/* ---------- la sección ---------- */
export function flagPanel(a,me){
  const kind=flagSection(a,me,flagshipOn());
  if(!kind) return '';
  if(kind==='order') return orderPanel();
  return kind==='build'?buildPanel(a,me):(canRepick(a,me)?repickPanel(a):'')+shipPanel(a,me,kind);
}
const founderOf=(a,me)=>a.founderId===me;
function footer(a,me){
  const given=state.cmd.stats.flagGiven||0;
  return `<div class="flex flex-wrap items-center gap-2 mt-4">
      ${given?`<span class="text-sm text-slate-300">Has aportado ${mcTxt(given)} a la nave insignia.</span>`:''}
      ${founderOf(a,me)&&a.flagship?`<button type="button" data-flag="name" class="${btn} ml-auto">Rebautizar</button>`:''}
    </div>
    <p class="text-slate-400 text-xs mt-3">${FOOT}</p>`;
}

// Antes del encargo (solo el fundador): qué es y cuánto cuesta, los cascos en botones y un
// solo visor con el elegido, terminado y con las salas al máximo (así es como quedará). El dibujo
// va recortado a la nave: sin escolta no hace falta su sitio. En el móvil se desliza desde la popa;
// en pantallas anchas se ve entera.
const PICK_BOX={x:8,y:68,w:1552,h:388};
const pickArt=(h)=>{
  const full=Object.fromEntries(FLAG_ROOMS.map(k=>[k,{lv:FLAGSHIP_ROOMS[k].mc.length,pot:0}]));
  return flagshipArt({hull:h,launchedAt:1,arrivesAt:null,rooms:{build:{lv:4,pot:0},...full}},{name:FLAGSHIP_HULLS[h].name,id:'pick'})
    .replace(/viewBox="0 0 \d+ \d+" width="\d+" height="\d+"/,`viewBox="${PICK_BOX.x} ${PICK_BOX.y} ${PICK_BOX.w} ${PICK_BOX.h}" width="${PICK_BOX.w}" height="${PICK_BOX.h}"`);
};
const buildTotal=()=>FLAGSHIP_BUILD.reduce((n,x)=>n+x.mc,0);
const ORDER_INTRO=()=>`Una nave para toda la alianza. La encargas tú, que la fundaste, y la construís entre todos en el astillero del Sistema Madre: cuatro etapas, ${mcTxt(buildTotal())} en total. Botada, abre cuatro salas (el Hangar, la Academia, la Astrometría y el Puente) y cada miembro tiene a bordo su oficial de enlace.`;
// El casco que se está mirando: el que has tocado o, si aún ninguno, `first`.
const picked=(first)=>FLAGSHIP_HULLS[ui.pick]?ui.pick:FLAGSHIP_HULLS[first]?first:Object.keys(FLAGSHIP_HULLS)[0];
// Los cascos en botones, el visor y su línea. `now`: el que ya tiene la nave, si está botada.
function hullPicker(h,now=null){
  const tabs=Object.keys(FLAGSHIP_HULLS).map(k=>`<button type="button" data-flag="pick" data-hull="${k}" aria-pressed="${k===h}" class="${k===h?'btn-primary font-semibold':btn} h-11 rounded-lg text-sm leading-tight">${FLAGSHIP_HULLS[k].name}${k===now?'<span class="block text-[11px] font-normal">la actual</span>':''}</button>`).join('');
  return `<div class="grid grid-cols-3 gap-2 mt-3" role="group" aria-label="El casco">${tabs}</div>
      ${win('pick',pickArt(h),{pick:true})}
      <p class="text-sm text-slate-300 mt-2"><span class="font-semibold text-slate-100">${FLAGSHIP_HULLS[h].name}.</span> ${HULL_LINE[h]}</p>`;
}
function orderPanel(){
  const h=picked(), name=FLAGSHIP_HULLS[h].name;
  return `<section class="panel p-4 sm:p-5" id="flagSection">
      <div class="sys-label">Nave insignia</div>
      <p class="text-sm text-slate-300 mt-2">${ORDER_INTRO()}</p>
      <p class="text-sm text-slate-300 mt-2">Elige su casco: todos dan lo mismo, solo cambia cómo se ve. No se puede cambiar después.</p>
      ${hullPicker(h)}
      <button type="button" data-flag="order" class="btn-primary w-full sm:w-auto min-h-[56px] px-5 py-2 rounded-lg mt-3 flex flex-col items-center justify-center leading-tight">
        <span class="font-semibold">Firmar el contrato de construcción</span><span class="text-[12px] opacity-90 mt-0.5">nave insignia · tipo ${name}</span></button>
      <p class="text-slate-400 text-xs mt-3">Los demás miembros la verán cuando firmes. ${FOOT}</p>
    </section>`;
}
// La selección (solo el fundador, una vez): las naves encargadas cuando solo había tres cascos pueden
// pasar a cualquiera, gratis y al momento, o quedarse con el suyo. Va encima de la nave y desaparece al elegir.
function repickPanel(a){
  const now=a.flagship.hull, h=picked(now), name=FLAGSHIP_HULLS[h].name, same=h===now;
  return `<section class="panel p-4 sm:p-5" id="repickSection">
      <div class="sys-label">Selección de nave insignia</div>
      <p class="text-sm text-slate-300 mt-2">Hay cascos nuevos en el astillero. Como tu alianza ya tiene su nave insignia, puedes cambiarla por cualquiera de estos o quedarte con la actual: es gratis, inmediato y solo se elige una vez.</p>
      <p class="text-sm text-slate-300 mt-2">Todos dan lo mismo, solo cambia cómo se ve. El nombre y las salas, con sus niveles y sus botes, se conservan.</p>
      ${hullPicker(h,now)}
      <button type="button" data-flag="repick" class="btn-primary w-full sm:w-auto min-h-[56px] px-5 py-2 rounded-lg mt-3 flex flex-col items-center justify-center leading-tight">
        <span class="font-semibold">${same?'Quedarnos con':'Cambiar a'} ${name}</span><span class="text-[12px] opacity-90 mt-0.5">${same?'la nave que ya tenéis':'gratis e inmediato'}</span></button>
      <p class="text-slate-400 text-xs mt-3">Esta sección solo la ve el fundador y desaparece cuando elijas.</p>
    </section>`;
}
// En obra: la nave entre andamios, las cuatro etapas y el bote de la que está en curso.
function buildPanel(a,me){
  const f=a.flagship, name=flagNameOf(f,a.name), b=f.rooms.build, st=flagStage(f);
  const stages=FLAGSHIP_BUILD.map((s,i)=>{
    const done=i<b.lv, cur=i===b.lv;
    return `<li class="rounded-lg border px-2.5 py-2 ${done?'border-emerald-800 bg-emerald-950/20':cur?'border-amber-600 bg-amber-950/30':'border-slate-800 bg-slate-900/60'}" ${cur?'aria-current="step"':''}>
        <div class="text-sm font-semibold ${done?'text-emerald-200':cur?'text-amber-100':'text-slate-400'}">${done?'✓ ':''}${s.name}</div>
        <div class="mono text-[11px] ${done?'text-emerald-300':cur?'text-amber-300':'text-slate-500'}">${done?'Hecha':mcTxt(s.mc)}</div>
      </li>`;
  }).join('');
  const cur=FLAGSHIP_BUILD[b.lv], cost=flagCost('build',b.lv);
  return `<section class="panel p-4 sm:p-5" id="flagSection">
      <div class="sys-label">Nave insignia</div>
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-1.5"><h3 class="text-lg font-bold break-words min-w-0">${escapeHtml(name)}</h3><span class="mono text-sm text-amber-300">${st.kind==='project'?'Proyecto':'En construcción'}</span></div>
      ${win('ship',flagshipArt(f,{name,id:'fv',system:HOME}))}
      <p class="text-sm text-slate-300 mt-3">${INTRO_BUILD}</p>
      <ol class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3" aria-label="Las etapas de la obra">${stages}</ol>
      ${cur?`<div class="rounded-xl border border-amber-700/70 bg-amber-950/20 p-3 mt-3 flex flex-col gap-2">
        <div class="text-sm text-amber-100">Etapa en curso: <span class="font-semibold">${cur.name}</span> · en el astillero del Sistema Madre</div>
        ${bar(b.pot,cost,'Bote de la etapa '+cur.name)}
        <button type="button" data-flag="give" data-room="build" class="btn-primary h-11 px-4 rounded-lg text-sm font-medium self-start">Aportar</button>
      </div>`:''}
      ${footer(a,me)}
    </section>`;
}

// Botada: de camino o con la alianza. La ventana con los botones de las salas, sus tarjetas y el Puente.
function shipPanel(a,me,kind){
  const f=a.flagship, name=flagNameOf(f,a.name), total=flagLvTotal(f), transit=kind==='transit', jump=transit?null:flagJump(a);
  // De camino a la alianza, saltando con ella (el sistema de la alianza ya es el destino desde que zarpa) o allí.
  const where=escapeHtml(flagWhereTxt(a));
  // El sistema del planeta de la esquina: el destino de camino, el de la alianza o, saltando, ninguno.
  const system=jump?null:transit?f.bound:a.system;
  const order=FLAG_ROOMS.slice().sort((x,y)=>roomAnchor(f.hull,x)-roomAnchor(f.hull,y));
  const go=order.map(k=>`<button type="button" data-flag="goto" data-room="${k}" class="${btn}">${FLAGSHIP_ROOMS[k].name}</button>`).join('');
  const cards=order.map(k=>roomCard(f,k,transit)).join('');
  return `<section class="panel p-4 sm:p-5" id="flagSection">
      <div class="sys-label">Nave insignia</div>
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-1.5"><h3 class="text-lg font-bold break-words min-w-0">${escapeHtml(name)}</h3>
        <span class="mono text-sm ${transit||jump?'text-cyan-300':'text-slate-400'}" data-flag-where>${where}</span><span class="mono text-sm text-slate-400">Nv. total ${total}/${FLAG_LV_MAX}</span></div>
      ${win('ship',flagshipArt(f,{name,escort:transit?[]:escortOf(a,me),jump,system,id:'fv'}))}
      <div class="flex flex-wrap gap-2 mt-3" role="group" aria-label="Ir a una sala">${go}</div>
      ${transit?`<p class="text-[13px] text-amber-200 mt-3">Las salas ya se pueden construir, pero sus efectos empiezan cuando ${flagWaits(f)?'la alianza llegue al Sistema Madre':'la nave llegue a la alianza'}.</p>`:''}
      <ul class="grid sm:grid-cols-2 gap-2 mt-3">${cards}</ul>
      ${f.rooms.bridge.lv>0?bridgeBox(a,me,f,transit&&!flagWaits(f)?null:system):''}
      ${transit?'':liaisonRow(name)}
      ${footer(a,me)}
    </section>`;
}
const cap=(s)=>s[0].toUpperCase()+s.slice(1);
function roomCard(f,k,transit){
  const R=FLAGSHIP_ROOMS[k], r=f.rooms[k], max=R.mc.length, next=roomNext(k,r.lv), cost=flagCost(k,r.lv);
  return `<li class="rounded-xl border border-slate-700 bg-slate-900 p-3 flex flex-col gap-2" data-flag="goto" data-room="${k}">
      <div class="flex items-center gap-3">
        <span class="shrink-0 rounded-lg bg-[#060b14] border border-slate-800" aria-hidden="true">${roomThumb(k,r.lv,48)}</span>
        <span class="min-w-0 flex flex-col"><span class="font-semibold">${R.name}</span>${pipsTxt(r.lv,max)}</span>
      </div>
      <p class="text-sm text-slate-300">${roomNow(k,r.lv)}</p>
      ${next?`<p class="mono text-[11px] text-cyan-200">${next}</p>`:''}
      ${transit&&k!=='bridge'?`<p class="mono text-[11px] text-amber-200">Empieza a contar cuando llegue.</p>`:''}
      ${cost==null?`<span class="mono text-xs text-emerald-300 mt-auto">Al máximo</span>`
        :`<div class="mt-auto flex flex-col gap-2">${bar(r.pot,cost,`Bote de ${R.the}, nivel ${r.lv+1}`)}<button type="button" data-flag="give" data-room="${k}" class="btn-primary h-11 px-4 rounded-lg text-sm font-medium self-start">Aportar</button></div>`}
    </li>`;
}

// El último Puente que viste ({id: la alianza, lv}): uno nuevo o recién mejorado sale desplegado.
function bridgeSeen(){
  if(ui.seen===undefined){ ui.seen=null; try{ ui.seen=JSON.parse(localStorage.getItem(BRIDGEKEY)||'null'); }catch{} }
  return ui.seen;
}
// El Puente, plegado salvo al estrenar un nivel: su escena y, debajo, la historia de la alianza, su
// flota y la nave. Solo se mira. `system`: lo que se ve por su ventana (null: viajando).
function bridgeBox(a,me,f,system){
  const lv=f.rooms.bridge.lv, list=escortOf(a,me);
  const scene=bridgeScene({lv,map:bridgeMap(a),fleet:bridgeWall(list,me).map(m=>({...m,me:m.id===me})),flag:f,
    label:`${FLAGSHIP_HULLS[f.hull]?.name||'Nave insignia'} · nivel ${flagLvTotal(f)}/${FLAG_LV_MAX}`,system,id:'bv'});
  const done=Object.values(SYSTEMS).filter(s=>storyDone(a,s));
  const story=done.length?done.map(s=>{ const e=a.endings?.[s.id], ver=e&&s.endings?.find(x=>x.ending===e);
    return `<li>${escapeHtml(cap(s.art+s.name))}: historia completada${ver?` con «${escapeHtml(ver.title)}»`:''}</li>`; }).join('')
    :'<li class="text-slate-400">Aún no habéis terminado la historia de ningún sistema.</li>';
  const routes=(a.routes||[]).filter(id=>SYSTEMS[id]&&id!==HOME).map(id=>sysOf(id).name);
  // desde el nivel 2, con las pantallas: dónde está cada nave y su estado, de todas
  const doing=(c)=>{ if(lv<2||!c) return ''; const h=cardHealth(c); return ` <span class="text-slate-400">· ${escapeHtml(whereTxt(c))}${h?`, ${h.pct}&nbsp;%`:''}</span>`; };
  const fleet=list.map(m=>`<li>${escapeHtml(m.name)}: ${escapeHtml(HULLS[m.card?.hull]?.name||'sin datos')}${doing(m.card)}${m.id===me?' <span class="mono text-[10px] text-cyan-300">TÚ</span>':''}</li>`).join('');
  const rooms=FLAG_ROOMS.map(k=>`${FLAGSHIP_ROOMS[k].name} ${f.rooms[k].lv}`).join(' · ');
  const spent=FLAG_ROOMS.reduce((n,k)=>n+FLAGSHIP_ROOMS[k].mc.slice(0,f.rooms[k].lv).reduce((x,y)=>x+y,0),0);
  const build=FLAGSHIP_BUILD.reduce((n,s)=>n+s.mc,0);
  return `<details class="fs-bridgebox rounded-xl border border-cyan-900/70 bg-[#0b1322] mt-3" data-bridge ${ui.bridge||bridgeFresh(bridgeSeen(),a.id,lv)?'open':''}>
      <summary class="cursor-pointer select-none min-h-[44px] flex items-center px-3 text-sm font-semibold text-cyan-200">El Puente: la historia, la flota y la nave</summary>
      <div class="px-3 pb-3"><div class="relative">
          <div class="fs-win fs-bridge" data-fswin="bridge" tabindex="0" role="group" aria-label="El interior del Puente. Desliza o usa las flechas para recorrerlo.">${scene}</div>
          <div class="fs-edge fs-edge-l" aria-hidden="true"></div><div class="fs-edge fs-edge-r" aria-hidden="true"></div>
        </div>${lv>1?'<p class="sm:hidden text-center text-[13px] text-cyan-200 mt-1.5">Desliza para ver las pantallas</p>':''}</div>
      <div class="px-3 pb-3 grid sm:grid-cols-3 gap-3 text-sm text-slate-300">
        <div><div class="sys-label mb-1">La historia</div><ul class="space-y-1">${story}</ul>
          <p class="mt-2 text-[13px]">${routes.length?`Rutas conocidas: ${escapeHtml(routes.join(', '))}.`:'Aún no conocéis ninguna ruta.'}</p></div>
        <div><div class="sys-label mb-1">La flota</div><ul class="space-y-1">${fleet}</ul></div>
        <div><div class="sys-label mb-1">La nave</div>
          <p>Botada el ${escapeHtml(fDate(todayStr(new Date(f.launchedAt))))}.</p>
          <p class="mt-1">${rooms}.</p>
          <p class="mt-1">Construirla costó ${mcTxt(build)}; en las salas lleváis ${mcTxt(spent)}.</p></div>
      </div>
    </details>`;
}

// Tu oficial de enlace (core/liaison.js): mientras no la elijas, un aviso que invita a hacerlo
// (y la hoja se abre sola una vez); después, quién es y el botón para cambiarla.
function liaisonRow(ship){
  const l=liaisonOf();
  if(!l.chosen) return `<div class="rounded-xl border border-cyan-700 bg-cyan-950/30 p-3 mt-3 flex flex-wrap items-center gap-3" data-liaison-ask>
      <p class="text-sm text-cyan-50 flex-1 min-w-[14rem]">◇ En ${escapeHtml(ship)} tienes una oficial de enlace. Elige su tono y su nombre: te contará en el chat lo que pase a bordo, y solo la verás tú.</p>
      <button type="button" data-flag="liaison" class="btn-primary h-11 px-4 rounded-lg text-sm font-medium">Elegir</button>
    </div>`;
  return `<div class="flex flex-wrap items-center gap-2 mt-3 text-sm text-slate-300">
      <span>◇ Tu oficial de enlace: <span class="text-cyan-200 font-semibold">${escapeHtml(l.name)}</span> <span class="text-slate-400">· ${LIAISON_TONES[l.tone].label.toLowerCase()}</span></span>
      <button type="button" data-flag="liaison" class="${btn}">Cambiar</button>
    </div>`;
}

/* ---------- las hojas: encargar, aportar, rebautizar y la oficial (#flagSheet) ---------- */
const sheetEl=()=>document.getElementById('flagSheet');
function openSheet(s){ ui.sheet=s; paintSheet(); sheetEl()?.classList.remove('hidden'); sheetEl()?.querySelector(s.kind==='liaison'?'[data-fg-tone][aria-pressed="true"]':'[data-fg-go],input')?.focus(); }
function closeSheet(){ if(!ui.sheet) return; ui.sheet=null; sheetEl()?.classList.add('hidden'); }
// A qué va lo que aportas: {to: «a la obra» o «al Hangar», step: «Casco» o «nivel 2»}.
const giveWhat=(f,room)=>room==='build'?{to:'a la obra',step:FLAGSHIP_BUILD[f.rooms.build.lv]?.name||''}
  :{to:FLAGSHIP_ROOMS[room].the.replace(/^el /,'al ').replace(/^la /,'a la '),step:`nivel ${f.rooms[room].lv+1}`};
export function paintSheet(){
  const s=ui.sheet; if(!s) return;
  const a=ally.data?.alliance, f=a?.flagship, label=document.getElementById('fgLabel'), title=document.getElementById('fgTitle'), body=document.getElementById('fgBody');
  if(!label||!body) return;
  let html;
  if(s.kind==='order'){
    if(!a||f||!FLAGSHIP_HULLS[s.hull]){ closeSheet(); return; }
    label.textContent='Nave insignia'; title.textContent='Contrato de construcción';
    const me=cloud.user?.id, who=a.members?.find(m=>m.id===me)?.name||cloud.user?.name||'';
    const stages=FLAGSHIP_BUILD.map(x=>x.name.toLowerCase()), list=stages.slice(0,-1).join(', ')+' y '+stages.at(-1);
    const row=(k,v)=>`<p><span class="font-semibold text-slate-100">${k}:</span> ${v}</p>`;
    html=`<div class="rounded-lg border border-slate-700 bg-[#0b1322] p-3 mt-3 text-sm text-slate-300 leading-relaxed space-y-1.5">
        <p class="mono text-[11px] tracking-widest uppercase text-cyan-300">Astillero orbital del Sistema Madre</p>
        ${row('Encarga',`la alianza ${escapeHtml(a.name)}${who?`, representada por ${escapeHtml(who)}, que la fundó`:''}.`)}
        ${row('Objeto',`una nave insignia de tipo ${FLAGSHIP_HULLS[s.hull].name}.`)}
        ${row('Obra',`cuatro etapas (${list}), ${mcTxt(buildTotal())} en total, aportados entre los miembros.`)}
        ${row('Condiciones','el casco no podrá cambiarse una vez firmado. Lo aportado no se devuelve.')}
      </div>
      <button type="button" data-fg-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">Firmar el contrato</button>
      <button type="button" data-fg-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>`;
  } else if(s.kind==='repick'){
    if(!canRepick(a,cloud.user?.id)||!FLAGSHIP_HULLS[s.hull]){ closeSheet(); return; }
    const same=s.hull===f.hull, name=FLAGSHIP_HULLS[s.hull].name;
    label.textContent='Nave insignia'; title.textContent='Selección de nave insignia';
    html=`<p class="text-sm text-slate-300 mt-3">${same?`La nave insignia seguirá siendo de tipo <span class="font-semibold text-slate-100">${name}</span>.`
        :`La nave insignia pasará a ser de tipo <span class="font-semibold text-slate-100">${name}</span> ahora mismo, gratis. Conserva su nombre y sus salas.`}</p>
      <p class="text-sm text-amber-200 mt-2">Solo se elige una vez: después ya no podrás cambiarla.</p>
      <button type="button" data-fg-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">${same?'Quedarnos con':'Cambiar a'} ${name}</button>
      <button type="button" data-fg-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>`;
  } else if(s.kind==='give'){
    const missing=flagMissing(f,s.room), opts=giveOpts(missing);
    if(!opts.length){ closeSheet(); return; }
    if(!opts.some(o=>o.mc===s.mc&&o.ok)) s.mc=opts.find(o=>o.ok)?.mc??null;
    label.textContent='Nave insignia'; title.textContent='Aportar';
    const w=giveWhat(f,s.room);
    html=`<div class="flex items-baseline justify-between gap-3 rounded-lg border border-amber-700/60 bg-amber-950/30 px-3 py-2.5 mt-3">
        <span class="text-sm text-slate-300">Tu saldo</span>
        <span class="mono text-xl font-bold text-amber-300 whitespace-nowrap" data-fg-wallet>${mcTxt(state.wallet.mc)}</span></div>
      <p class="text-xs text-slate-400 mt-1.5">Lo que no haga falta se te devuelve.</p>
      <div class="grid grid-cols-2 gap-2 mt-3" role="group" aria-label="Cuánto aportar">${opts.map(o=>`<button type="button" data-fg-mc="${o.mc}" aria-pressed="${s.mc===o.mc}" ${o.ok?'':'disabled'} class="${s.mc===o.mc?'btn-primary font-semibold':o.ok?btn:btn+' opacity-50 cursor-not-allowed'} h-11 rounded-lg text-sm">${o.all?'Lo que falta · ':''}${mcTxt(o.mc)}</button>`).join('')}</div>
      ${s.mc?`<p class="text-sm text-slate-200 mt-4">Aportar ${mcTxt(s.mc)} ${escapeHtml(w.to)} (${escapeHtml(w.step)}: faltan ${mcTxt(missing)}).</p>`:`<p class="text-sm text-amber-200 mt-4">No te llega para ninguna cantidad.</p>`}
      <button type="button" data-fg-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-3" ${s.mc?'':'disabled'}>Aportar${s.mc?' · '+mcTxt(s.mc):''}</button>
      <button type="button" data-fg-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>
      <p class="text-slate-400 text-xs mt-3">${FOOT}</p>`;
  } else if(s.kind==='liaison'){
    if(!f){ closeSheet(); return; }
    label.textContent='Nave insignia'; title.textContent='Tu oficial de enlace';
    const nm=s.name.trim()||LIAISON_TONES[s.tone].name;
    const sample=(t)=>escapeHtml(LIAISON_LINES[t].join[0].replace('{quien}','Sierra').replace('{nave}',flagNameOf(f,a.name)));
    html=`<form data-fg-form class="mt-3">
        <p class="text-sm text-slate-300">Te habla en el chat de la alianza cuando pasa algo grande: la llegada de la nave, una sala nueva, un miembro nuevo, el final de una historia o un salto. Solo la ves tú.</p>
        <div class="grid gap-2 mt-3" role="group" aria-label="Su tono">${Object.entries(LIAISON_TONES).map(([t,T])=>`<button type="button" data-fg-tone="${t}" aria-pressed="${s.tone===t}" class="text-left rounded-lg border px-3 py-2 ${s.tone===t?'border-cyan-500 bg-cyan-950/50':'border-slate-700 bg-slate-900 hover:border-cyan-700'}">
            <span class="block text-sm font-semibold ${s.tone===t?'text-cyan-100':'text-slate-200'}">${T.label}</span>
            <span class="block text-[13px] text-slate-400 mt-0.5">«${sample(t)}»</span></button>`).join('')}</div>
        <label for="fgName" class="block text-sm text-slate-300 mt-4">Su nombre</label>
        <input id="fgName" type="text" maxlength="${LIAISON_NAME_MAX}" autocomplete="off" value="${escapeHtml(s.name)}" placeholder="${escapeHtml(LIAISON_TONES[s.tone].name)}" class="w-full h-11 px-3 mt-2 rounded-lg bg-slate-900 border border-slate-700 text-sm">
        <button type="submit" data-fg-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">Guardar · ${escapeHtml(nm)}</button>
        <button type="button" data-fg-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>
      </form>`;
  } else {
    if(!f){ closeSheet(); return; }
    label.textContent='Nave insignia'; title.textContent='Rebautizar';
    html=`<form data-fg-form class="mt-3">
        <label for="fgName" class="text-sm text-slate-300">El nombre de la nave insignia. Vacío, vuelve a «${escapeHtml(flagNameOf(null,a.name))}».</label>
        <input id="fgName" type="text" maxlength="20" autocomplete="off" value="${escapeHtml(f.name||'')}" class="w-full h-11 px-3 mt-2 rounded-lg bg-slate-900 border border-slate-700 text-sm">
        <button type="submit" data-fg-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">Guardar</button>
        <button type="button" data-fg-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>
      </form>`;
  }
  body.innerHTML=html;
}

async function doOrder(hull){
  if(ui.busy) return;
  ui.busy=true; closeSheet();
  const r=await orderFlag(hull);
  ui.busy=false;
  if(r.ok){ ui.pick=null; toast('Contrato firmado ✓'); }
  else { toast(ERR[r.error]||ERR.network); if(r.error!=='network') await hooks.reload(); }
  syncFlag(); hooks.rerender();
}
async function doRepick(hull){
  if(ui.busy) return;
  const same=hull===ally.data?.alliance?.flagship?.hull, name=FLAGSHIP_HULLS[hull].name;
  ui.busy=true; closeSheet();
  const r=await repickFlag(hull);
  ui.busy=false;
  // cada casco tiene su hangar en un sitio: la ventana se vuelve a centrar en él
  if(r.ok){ ui.pick=null; delete ui.scroll.pick; delete ui.scroll.ship; toast(same?`Os quedáis con ${name} ✓`:`La nave insignia ya es de tipo ${name} ✓`); }
  else { toast(ERR[r.error]||ERR.network); if(r.error!=='network') await hooks.reload(); }
  syncFlag(); hooks.rerender();
}
// Pagas en tu partida, el servidor acepta como mucho lo que falta y se devuelve el resto (core/flagship.js).
async function doGive(room,mc){
  if(ui.busy) return;
  const f=ally.data?.alliance?.flagship, to=f?giveWhat(f,room).to:'a la nave insignia';
  if(payGive(mc)==null){ toast('No te llega el dinero'); return paintSheet(); }
  save(); closeSheet();
  ui.busy=true;
  const r=await giveFlag(room,mc);
  ui.busy=false;
  const got=settleGive(mc,r.ok?r.res?.given:0);
  save(); render();
  if(got) toast(`Has aportado ${mcTxt(got)} ${to}${got<mc?` · se te devuelven ${mcTxt(mc-got)}`:''}`,'win');
  else { toast(`${ERR[r.error]||ERR.network} No se te cobra nada.`); if(r.error!=='network') await hooks.reload(); }
  syncFlag(); hooks.rerender();
}
function doLiaison(tone,name){
  closeSheet();
  if(!setLiaison(tone,name)) return;
  save();
  toast(`${liaisonOf().name} es tu oficial de enlace ✓`);
  hooks.rerender();
}
// Con otro tono, el nombre que se propone cambia con él, salvo que ya hayas escrito uno tuyo.
function pickTone(s,tone){
  const typed=document.getElementById('fgName')?.value??s.name;
  const mine=typed.trim()&&typed.trim()!==LIAISON_TONES[s.tone].name;
  s.name=mine?typed:LIAISON_TONES[tone].name; s.tone=tone;
  paintSheet();
}
const openLiaison=()=>{ const l=liaisonOf(); openSheet({kind:'liaison',tone:l.tone,name:l.name}); };
async function doName(name){
  if(ui.busy) return;
  ui.busy=true; closeSheet();
  const r=await nameFlag(name.trim()||null);
  ui.busy=false;
  if(r.ok) toast('Nave insignia rebautizada ✓');
  else { toast(ERR[r.error]||ERR.network); if(r.error!=='network') await hooks.reload(); }
  hooks.rerender();
}

// «Ver el Puente», en el aviso del chat (ui/alliance-chat.js): abre la pestaña con su cuadro desplegado.
function showBridge(body){
  ui.bridge=true; hooks.open();
  const box=body.querySelector('[data-bridge]'); if(!box) return;
  box.scrollIntoView({block:'start',behavior:reduced()?'auto':'smooth'});
  box.querySelector('summary').focus({preventScroll:true});
}

/* ---------- wiring: lo llama ui/alliance-view.js al arrancar ---------- */
// `rerender`: repintar la vista de alianza; `reload`: volver a pedir la foto; `open`: abrir la pestaña Insignia.
export function initFlag(body,h){
  hooks={...hooks,...h};
  body.addEventListener('click',e=>{
    const b=e.target.closest('[data-flag]'); if(!b) return;
    const k=b.dataset.flag, room=b.dataset.room;
    if(k==='pick'){ ui.pick=b.dataset.hull; delete ui.scroll.pick; return hooks.rerender(); }
    if(k==='order') return openSheet({kind:'order',hull:picked()});
    if(k==='repick') return openSheet({kind:'repick',hull:picked(ally.data?.alliance?.flagship?.hull)});
    if(k==='give') return openSheet({kind:'give',room,mc:null});
    if(k==='name') return openSheet({kind:'name'});
    if(k==='liaison') return openLiaison();
    if(k==='bridge') return showBridge(body);
    if(k==='goto'){ const el=body.querySelector('[data-fswin="ship"]'), hull=ally.data?.alliance?.flagship?.hull; if(el&&hull){ scrollToX(el,roomAnchor(hull,room)); el.focus({preventScroll:true}); } }
  });
  // Plegado, el Puente no tiene medidas: al desplegarlo se centra. (`toggle` no burbujea.)
  body.addEventListener('toggle',e=>{ if(!(e.target instanceof Element)||!e.target.matches('[data-bridge]')) return; ui.bridge=e.target.open; if(ui.bridge) paintFlag(); },true);
  // El scroll de cada ventana se recuerda para el siguiente repintado; el primero quita el aviso.
  body.addEventListener('scroll',e=>{
    const el=e.target; if(!(el instanceof Element)||!el.dataset.fswin) return;
    ui.scroll[el.dataset.fswin]=el.scrollLeft; edges(el);
    const hint=el.parentElement.querySelector('[data-fshint]');
    if(hint){ hint.remove(); try{ localStorage.setItem(HINTKEY,'1'); }catch{} }
  },true);
  // Teclado: con la ventana enfocada, las flechas la mueven.
  body.addEventListener('keydown',e=>{
    const el=e.target; if(!(el instanceof Element)||!el.dataset.fswin) return;
    const d={ArrowLeft:-1,ArrowRight:1}[e.key]; if(!d) return;
    e.preventDefault();
    el.scrollBy({left:d*Math.max(80,el.clientWidth/3),behavior:reduced()?'auto':'smooth'});
  });
  const sh=sheetEl(); if(!sh) return;
  document.getElementById('fgClose').onclick=closeSheet;
  sh.addEventListener('click',e=>{
    if(e.target.id==='flagSheet') return closeSheet();
    const s=ui.sheet; if(!s) return;
    const mc=e.target.closest('[data-fg-mc]');
    if(mc&&!mc.disabled){ s.mc=+mc.dataset.fgMc; return paintSheet(); }
    const tone=e.target.closest('[data-fg-tone]');
    if(tone&&s.kind==='liaison') return pickTone(s,tone.dataset.fgTone);
    if(e.target.closest('[data-fg-no]')) return closeSheet();
    const go=e.target.closest('[data-fg-go]'); if(!go||go.type==='submit') return;
    if(s.kind==='order') doOrder(s.hull);
    else if(s.kind==='repick') doRepick(s.hull);
    else if(s.kind==='give'&&s.mc) doGive(s.room,s.mc);
  });
  sh.addEventListener('submit',e=>{ e.preventDefault(); const v=document.getElementById('fgName').value;
    if(ui.sheet?.kind==='name') doName(v); else if(ui.sheet?.kind==='liaison') doLiaison(ui.sheet.tone,v); });
  // Mientras escribes su nombre, el botón lo dice.
  sh.addEventListener('input',e=>{ if(e.target.id!=='fgName'||ui.sheet?.kind!=='liaison') return; ui.sheet.name=e.target.value;
    const go=sh.querySelector('[data-fg-go]'); if(go) go.textContent=`Guardar · ${e.target.value.trim()||LIAISON_TONES[ui.sheet.tone].name}`; });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeSheet(); });
}