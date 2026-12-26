/* Vista Spaceship › Nave: ilustración, sistemas, misión en curso y tablón. La tripulación
 * a bordo y la cocina están en su pestaña (ui/crew-view.js); el astillero,
 * el mercado y los tripulantes del sistema están en Starport (ui/starport-view.js). */
import { ABILITIES, AGE_BONUS, AREA_COLORS, CARGO_PUSH, CREW_LV, DEAL_PAY, WORK_LEFT_MC, WORK_MAX, WORK_PTS, ROLES, DIFFS, ENGINE_PUSH, hasDeadline, HIT, HULLS, LEG_KINDS, OFFER_PAY, THREATS, TRAITS, VEIN_PTS, WINDOW_MULT, isAway, MISSION_BY_ID, MODS, RES, SELFHEAL, SHIP_LV_MAX, SIZES, WAGE_CUT, XP_BONUS, YARD_CUT } from '../config.js';
import { abilitiesFor, badTraits, cooldownPts } from '../core/abilities.js';
import { chapterPts, isFinale, isGroup, missionTotal, nextChapter, perHead } from '../core/chapters.js';
import { crewUnlocked, overtimeCost } from '../core/crew.js';
import { crewTired } from '../core/fatigue.js';
import { reactorOn } from '../core/reactor.js';
import { on } from '../core/events.js';
import { advanceDebt, advanceQuote, dealOn, hitOf, missionHint, missionsUnlocked, offerAge, offerMc, rushMult, shieldGap, shieldReady, slotsUsed, suppressed, sweepCost, traitOn } from '../core/missions.js';
import { SPEC_PCT, hullArmor, hullManeuver, specFits, specMult } from '../core/hulls.js';
import { nextOverloadAt, overloadOf } from '../core/overload.js';
import { isRefit } from '../core/refit.js';
import { isJump } from '../core/travel.js';
import { WORK_KINDS, workView } from '../core/shipwork.js';
import { answerOf, eventOpts, legCount, legEnd, legLenOf, legName, legPlan, pendingEvent, relegOpts, relegOptionText } from '../core/route.js';
import { beatOpts, pendingBeat } from '../core/beats.js';
import { perk } from '../core/rewards.js';
import { nextStrike } from '../core/strikes.js';
import { baseSignal, berths, berthsUsable, boardCap, cargoMult, eff, here, herePrep, mod, msLeft, repDamaged, rewardText, signalRate } from '../core/ship.js';
import { fmtCost, modCost, repairCost, repairQuote, yardClosed } from '../core/shipyard.js';
import { SHIP_NAME_DEFAULT, areaName, gameView, state } from '../store.js';
import { sysOf, sysPrep } from '../systems.js';
import { abandonContract, acceptOffer, chooseBeat, chooseEvent, chooseLeg, closeAnswer, discardOffer, offerDiscarding, offerSailing, payDebtNow, payOvertimeNow, repairMod, sweep, toggleShield, useCrewAbility } from './actions.js';
import { render } from './commander.js';
import { overtimeBtn, renderRank } from './crew-view.js';
import { paintDockSheet, refitChip, refitStatus, renderRefit } from './dock-view.js';
import { condBar, shipSystems, WRENCH } from './systems-list.js';
import { sceneOf, shipCard } from '../core/card.js';
import { refitArt } from './dock-art.js';
import { JUMP_PERSP, shipArt as shipSvg } from './ship-art.js';
import { renderReactor } from './reactor-view.js';
import { openStarport } from './starport-view.js';
import { setMode, uiMode } from './mode.js';
import { addDays, dayParse, escapeHtml, fDate, fmtEf, fmtN, todayStr } from '../util.js';
import { wireConfirm } from './confirm.js';

/* ---------- render: nave ---------- */
export { condBar, condColor, SYS_ORDER } from './systems-list.js';
export const btnCls=(ok)=>'px-2 py-2 rounded-lg text-sm font-semibold '+(ok?'bg-cyan-800 hover:bg-cyan-700':'bg-slate-800 text-slate-400 cursor-not-allowed');
/* ---------- nave: ilustración y panel de sistemas ---------- */

// Dónde está la nave para el dibujo (core/card.js): en el sistema, en órbita (capítulo
// de la historia de un sistema), en misión, saltando o en el muelle orbital (ui/dock-art.js).
export const shipScene=(c=state.ship.contract)=>sceneOf(c);
// La nave no lleva ni una etiqueta encima: todo el texto vive en el panel de al
// lado. Por eso esta función se puede cambiar por un <img> el día que haya una
// ilustración de verdad, sin tocar nada más.
// Se dibuja a partir de la tarjeta de la nave (core/card.js): sin nada, la tuya, con el
// progreso del muelle en centésimas; con la de otro miembro, la suya (ui/alliance-view.js).
// El muelle orbital tiene su propio dibujo (ui/dock-art.js); el resto, en ui/ship-art.js.
export function shipArt(V=shipCard(Date.now(),0.01)){
  return V.scene==='refit'?refitArt(V):shipSvg(V);
}
// La nave de otro miembro en la misma página que la tuya: sus degradados y recortes llevan
// un sufijo propio, porque con el mismo id un url(#…) podría acabar en el de otra nave.
export function shipArtFor(card,sfx){
  const svg=shipArt(card), ids=[...new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]))];
  return ids.reduce((s,id)=>s.split(`id="${id}"`).join(`id="${id}-${sfx}"`).split(`url(#${id})`).join(`url(#${id}-${sfx})`),svg);
}

// La lista de sistemas empieza plegada en cada carga; abierta, sigue abierta al repintar.
let sysOpen=false;
function paintSystems(){
  const sc=document.getElementById('shipSystems'); sc.innerHTML=shipSystems(state.ship.modules,sysOpen);
  document.getElementById('shipLegend').classList.toggle('hidden',!sysOpen);
  sc.querySelector('[data-sys-toggle]').onclick=()=>{ sysOpen=!sysOpen; paintSystems(); sc.querySelector('[data-sys-toggle]').focus(); };
  sc.querySelectorAll('[data-slot]').forEach(g=>g.onclick=()=>openModSheet(g.dataset.slot));
}

/* ---------- ficha del módulo (#modSheet) ---------- */
// La abre cualquier fila del esquema. Aquí se repara (en casa o en misión: reparar
// no depende de dónde esté la nave) y desde aquí se va a mejorar al astillero, en Starport.
let sheetMod=null;
export function openModSheet(k){
  sheetMod=k; paintModSheet();
  document.getElementById('modSheet').classList.remove('hidden');
  document.getElementById('msClose').focus();
}
function closeModSheet(){
  if(!sheetMod) return;
  const k=sheetMod; sheetMod=null;
  document.getElementById('modSheet').classList.add('hidden');
  document.querySelector(`#shipSystems [data-slot="${k}"]`)?.focus();
}
function paintModSheet(){
  const k=sheetMod; if(!k) return;
  const def=MODS[k], m=mod(k), up=m.lv>0, hurt=up&&m.cond<100, c=state.ship.contract, away=isAway(c);
  document.getElementById('msTitle').textContent=def.name;
  document.getElementById('msMeta').innerHTML=`
    <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${def.kind==='area'?AREA_COLORS[def.area]:'border-slate-600 text-slate-300'}">${def.kind==='area'?escapeHtml(areaName(def.area)):'GENERAL'}</span>
    <span class="mono text-[11px] ${m.lv>=5?'text-emerald-300':'text-slate-400'}">${'●'.repeat(m.lv)}${'○'.repeat(5-m.lv)} ${up?`nivel ${m.lv}`:'sin construir'}</span>`;

  let state_='';
  if(!up) state_=`<p class="mono text-[11px] text-slate-400 mt-2">Aún no está construido.</p>`;
  else{
    const q=repairQuote(k), miss=100-m.cond, rc=repairCost(k), ok=q.pts>0, after=m.cond+q.pts;
    state_=`
      <div class="flex items-center gap-2"><span class="sys-label">Estado</span>
        <span class="mono text-sm text-slate-200 ml-auto">${m.cond}%${hurt&&ok?` <span class="text-cyan-300">→ ${after}%</span>`:''}</span></div>
      <div class="flex h-2.5 mt-2 rounded-full bg-slate-800 overflow-hidden" role="progressbar" aria-label="Estado de ${def.name}" aria-valuenow="${m.cond}" aria-valuemin="0" aria-valuemax="100">
        <div class="h-full ${condBar(m.cond)}" style="width:${m.cond}%"></div>${hurt&&ok?`<div class="h-full bg-cyan-300/60" style="width:${q.pts}%"></div>`:''}
      </div>
      ${hurt?`<p class="mono text-[11px] text-slate-400 mt-2.5 leading-relaxed">El desgaste reduce su bonus. Faltan ${miss} puntos: ${fmtN(rc)} ¢ para dejarlo al 100%.${ok&&q.pts<miss?` <span class="text-amber-300">Con tu saldo llegas al ${after}%.</span>`:''}</p>
        <button type="button" data-ms-repair class="${btnCls(ok)} w-full mt-3 min-h-[48px] flex items-center justify-center gap-2" ${ok?'':'disabled'}>${WRENCH}<span>${!ok?`Reparar · ${fmtN(rc)} ¢`:q.pts<miss?`Reparar +${q.pts}% · ${fmtN(q.mc)} ¢`:`Reparar · ${fmtN(q.mc)} ¢`}</span></button>`
      :'<p class="mono text-[11px] text-emerald-300 mt-2.5">En perfecto estado.</p>'}`;
  }

  // Mejorar: solo en el astillero, que no está abierto lejos de casa.
  const closed=yardClosed(k);
  const yard=m.lv>=5?'<p class="mono text-[11px] text-emerald-300 mt-3 text-center">Nivel máximo</p>'
    :away?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">Para ${up?'mejorarlo':'construirlo'}, el astillero vuelve al terminar ${isJump(c)?'el salto':isRefit(c)?'el cambio de casco':'la misión'}.</p>`
    :!here().port?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">${escapeHtml(herePrep('En'))} no hay astillero: para ${up?'mejorarlo':'construirlo'}, hay que volver al Sistema Madre.</p>`
    :closed?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">No se mejora ${escapeHtml(herePrep('en'))}.</p>`
    :`<button type="button" data-ms-yard class="w-full mt-3 min-h-[48px] rounded-lg bg-slate-800 border border-slate-700 hover:border-cyan-600 text-sm font-medium text-slate-100">${up?'Mejorar':'Construir'} en el astillero · ${fmtCost(modCost(k))} ›</button>`;

  const body=document.getElementById('msBody');
  body.innerHTML=`
    ${up?`<p class="mono text-xs text-cyan-200 mt-3">Ahora: ${effNow(k)}</p>`:''}
    <p class="mono text-[11px] text-slate-400 mt-1 leading-relaxed">${def.desc}${def.kind==='area'?' · opcional':''}</p>
    <div class="mt-4 rounded-xl border border-[#1f2a3d] bg-[#0b1322] p-3.5">${state_}</div>
    ${yard}`;
  body.querySelector('[data-ms-repair]:not([disabled])')?.addEventListener('click',()=>repairMod(k));
  body.querySelector('[data-ms-yard]')?.addEventListener('click',()=>{ closeModSheet(); openStarport('yard','mod-'+k); });
}
// Lo que da el módulo ahora mismo, con su nivel y su desgaste (también en el astillero de Starport).
export function effNow(k){
  return {bridge:`${boardCap()} huecos en el tablón`,engines:`+${Math.round(ENGINE_PUSH*eff(k)*100)}% de avance en misión`,cargo:`+${Math.round(CARGO_PUSH*eff(k)*100)}% ¢ en misiones`,comms:`${fmtNum(baseSignal())} misiones/día · +${Math.round(OFFER_PAY*eff(k)*100)}% ¢ en ofertas nuevas`,
    quarters:`${berths()} literas`+(berthsUsable()<berths()?` · ${berths()-berthsUsable()} dañada${berths()-berthsUsable()>1?'s':''}`:''),
    spirit:`+${Math.round(XP_BONUS*eff(k)*100)}% de méritos`,social:`−${Math.round(WAGE_CUT*eff(k)*100)}% en los sueldos`,
    craft:`−${Math.round(YARD_CUT*eff(k)*100)}% en el astillero (salvo sus mejoras)`,health:`+${Math.round(SELFHEAL*eff(k))} de estado al día`}[k];
}
export function init(){
  document.getElementById('msClose').onclick=closeModSheet;
  document.getElementById('modSheet').addEventListener('click',e=>{ if(e.target.id==='modSheet') closeModSheet(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModSheet(); });
}
// Con espacios duros: «quedan 2 h» salta de línea entero, nunca deja la «h» sola abajo.
export function missionLeftTxt(c){
  const ms=Math.max(0,msLeft(c)), h=Math.ceil(ms/36e5), m=Math.max(1,Math.ceil(ms/6e4));
  const t=h>48?`quedan ${Math.round(h/24)} días`:m>=60?`quedan ${h} h`:`quedan ${m} min`;   // 59 min 30 s: «quedan 1 h», no «60 min»
  return t.replaceAll(' ','\u00a0');
}
export const atTxt=(ms)=>{ const d=new Date(ms); return `${fDate(todayStr(d))}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
export const missionEndTxt=(c)=>'hasta '+atTxt(c.endsAt);
// Lo que no es una fecha: el tamaño y si va en grupo («media», «en grupo · media»). Las
// misiones del tablón no llevan plazo, así que no se anuncia nada cuando no hay nada que decir.
const openTag=(o)=>[o.group?'en grupo':'',SIZES[o.size]?SIZES[o.size].name.toLowerCase():''].filter(Boolean).join(' · ');
// Amenaza y escudo (fase B): el próximo impacto se conoce antes, para decidir cuándo usar el escudo.
// Llega a mitad de cada tramo (core/strikes.js): se dice cuántos puntos de barra faltan.
const impTxt=(n)=>`${n} ${n===1?'impacto':'impactos'}`;
// Lo que quitaría de un módulo el próximo impacto, con el blindaje y la rebaja de Ingeniería.
const strikeDmg=(c)=>Math.round(Math.max(1,hitOf(c)-hullArmor())*(1-perk('engineer')));
const strikeTo=(c)=>traitOn(c,'weakspot')?'al módulo más dañado':'a un módulo';   // Punto débil
// En la línea principal: el próximo impacto siempre a la vista y el estado del escudo aparte.
// Armar el escudo no sustituye el aviso del impacto; solo añade «Escudo activo» y «Desactivar».
// El resto de la explicación (impactos, bloqueados, recarga) vive en «Detalles de la misión».
function nextImpactRow(c){
  const T=THREATS[c.threat]; if(!T||!c.shield) return '';
  const sh=c.shield, ready=shieldReady(c), next=nextStrike(c), heavy=!!c.heavy&&!!next, dmg=strikeDmg(c);
  const txt=!next?'Sin impactos pendientes'
    :`Próximo impacto: <b class="font-medium text-amber-300">tramo ${next.k+1}</b> · <b class="font-medium text-amber-300">${fmtEf(next.left)} ${next.left===1?'punto':'puntos'}</b>${c.group?' de la barra':''}${heavy?' · <span class="text-red-300">FUERTE</span>':''} · −${dmg} % ${strikeTo(c)}`;
  const btn=sh.armed
    ?`<span class="ml-auto flex items-center gap-2 shrink-0"><span class="mono text-[11px] text-cyan-300">Escudo activo</span><button data-shield class="text-sm px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:border-slate-500 text-slate-300">Desactivar</button></span>`
    :!next?'':ready
      ?'<button data-shield class="ml-auto shrink-0 text-sm px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:border-slate-500 text-slate-200">Activar escudo</button>'
      :`<button data-shield class="ml-auto shrink-0 text-sm px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed" disabled title="Escudo recargando: listo dentro de ${impTxt(sh.wait)}">Escudo recargando</button>`;
  return `<div class="flex flex-wrap items-center gap-2 mt-3 rounded-lg border ${heavy&&!sh.armed?'border-red-800':'border-slate-700'} bg-[#0b1322] px-2.5 py-2">
      <span class="w-1.5 h-1.5 rounded-full shrink-0 ${sh.armed?'bg-cyan-400':'bg-amber-500'}"></span>
      <span class="mono text-[11px] text-slate-300 min-w-0 flex-1 leading-snug">${txt}</span>${btn}
    </div>`;
}
// La amenaza en «Detalles de la misión»: cuántos impactos, cuándo llega el próximo y cómo va el escudo.
function threatBox(c){
  const T=THREATS[c.threat]; if(!T||!c.shield) return '';
  const sh=c.shield, next=nextStrike(c), heavy=!!c.heavy&&!!next;
  const dmg=strikeDmg(c);
  const stBase=sh.armed?'<span class="text-cyan-300">Escudo activo: bloqueará el próximo impacto</span>'
    :shieldReady(c)?'<span class="text-emerald-300">Escudo listo</span>':`Escudo recargando: listo dentro de ${impTxt(sh.wait)}`;
  const stTxt=stBase+(sh.extra?' · <span class="text-cyan-300">puenteo listo: el próximo impacto costará la mitad</span>':'');
  const nextTxt=!next?'Ya no quedan impactos en esta misión'
    :`Próximo impacto: a mitad del tramo ${next.k+1} de ${next.n}, dentro de ${fmtEf(next.left)} ${next.left===1?'punto':'puntos'}${c.group?' de la barra de la alianza':''} · ${heavy?'<span class="text-red-300">FUERTE</span>':'normal'} · −${dmg} % ${strikeTo(c)}`;
  return `<div class="flex flex-wrap items-center gap-2">
      <span class="font-semibold text-sm text-slate-100">${T.name}</span>
      <span class="mono text-[11px] text-slate-400 ml-auto">${impTxt(c.hits)} · ${c.blocked} ${c.blocked===1?'bloqueado':'bloqueados'}</span>
    </div>
    <div class="mono text-[11px] mt-1.5 ${heavy?'text-red-300':'text-slate-300'}">${nextTxt}</div>
    <div class="text-[12.5px] text-slate-400 mt-1.5">${stTxt}</div>
    <div class="mono text-[11px] text-slate-500 mt-1.5">Un impacto a mitad de cada tramo${c.group?', con lo que avancéis entre todos':''}. El escudo bloquea uno y después deja pasar ${shieldGap(c)} antes de poder usarlo otra vez.</div>`;
}
// Sobrecarga de la nave: avance de misión de hoy, golpes dados y próximo umbral.
function overloadBox(){
  const f=overloadOf(), hits=f.hits.length, next=nextOverloadAt();
  const left=Math.max(0,Math.round((next-f.pts)*100)/100);
  const pct=Math.min(100,Math.round(f.pts/next*100));
  return `<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span class="mono text-[11px] text-slate-200">${fmtEf(f.pts)} pts hoy</span>
      <span class="mono text-[11px] text-slate-400">· ${hits} ${hits===1?'golpe':'golpes'}</span>
      <span class="mono text-[11px] text-slate-400 ml-auto">${fmtEf(next)} pts → golpe</span>
    </div>
    <div class="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-2" role="progressbar" aria-label="Sobrecarga de hoy" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full ${hits?'bg-amber-400':'bg-cyan-400'} rounded-full" style="width:${pct}%"></div></div>
    <div class="mono text-[11px] mt-1.5 ${hits?'text-amber-300':'text-slate-300'}">Próximo golpe de sobrecarga a los ${fmtEf(next)} pts de avance en misión hoy${left>0?` (faltan ${fmtEf(left)})`:''}.</div>`;
}
// Rasgos (fase C): chip con el nombre y lo que hace. En la misión en curso, Ventana de
// lanzamiento avisa si lo próximo de hoy aún cuenta doble.
const TRAIT_CHIP={good:'border-emerald-600 text-emerald-300',mid:'border-slate-600 text-slate-300',bad:'border-red-600 text-red-300',story:'border-violet-600 text-violet-300'};
// Lo que dice un rasgo en la misión en curso: Ventana de lanzamiento, si lo próximo de hoy aún
// cuenta doble; Contra reloj, cuánto cuenta hoy y mañana; Veta rica, cuánto falta para el próximo material.
function liveTrait(c,t){
  if(t==='window') return c.daily?.[todayStr()]>0?' · ya usada hoy':` · <span class="text-emerald-300">lo próximo de hoy cuenta ×${WINDOW_MULT}</span>`;
  if(t==='rush'){ const a=rushMult(c), b=rushMult(c,addDays(todayStr(),1)), x=(v)=>String(v).replace('.',','); return ` · <span class="${a>=1?'text-emerald-300':'text-amber-300'}">hoy cuenta ×${x(a)}</span>${b<a?` · mañana ×${x(b)}`:''}`; }
  if(t==='vein'){ const left=Math.round((((c.vein||0)+1)*VEIN_PTS-(+c.progress||0))*100)/100; return ` · próximo material en ${fmtEf(Math.max(0,left))} ${left===1?'punto':'puntos'}`; }
  return '';
}
function traitList(o,live=false){
  const ts=(o.traits||[]).filter(k=>TRAITS[k]); if(!ts.length) return '';
  return `<div class="flex flex-col gap-1 mt-2">${ts.map(k=>{ const T=TRAITS[k];
    const now=live?liveTrait(o,T.as||k):'';
    const off=live&&suppressed(o,k);   // Moral alta (fase E)
    return `<div class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="mono text-[11px] px-1.5 py-0.5 rounded border ${TRAIT_CHIP[T.kind]}${off?' line-through opacity-60':''}">${T.name.toUpperCase()}</span><span class="mono text-[11px] text-slate-400">${off?`<span class="line-through">${T.desc}</span> · <span class="text-cyan-300">anulado hasta llevar ${fmtEf(o.suppress.until)} puntos</span>`:T.desc+now}</span></div>`; }).join('')}</div>`;
}
// En la misión en curso los rasgos se enseñan en dos sitios según lo que pese su nombre: en la
// línea principal solo los chips (para ver a qué te enfrentas de un vistazo) y en «Detalles» el
// efecto de cada uno. El amarillo avisa de lo adverso sin competir con el rojo de una amenaza.
const TRAIT_TAG={good:'border-emerald-700 text-emerald-300',mid:'border-slate-600 text-slate-300',bad:'border-amber-700 text-amber-300',story:'border-violet-600 text-violet-300'};
function missionTags(c){
  const ts=(c.traits||[]).filter(k=>TRAITS[k]); if(!ts.length) return '';
  return `<div class="flex flex-wrap gap-1.5 mt-3">${ts.map(k=>{ const T=TRAITS[k];
    return `<span class="mono text-[11px] px-1.5 py-0.5 rounded border ${TRAIT_TAG[T.kind]||TRAIT_TAG.mid}" title="${escapeHtml(T.name)}: ${escapeHtml(T.desc)}">${T.name}</span>`; }).join('')}</div>`;
}
function missionTraits(c){
  const ts=(c.traits||[]).filter(k=>TRAITS[k]); if(!ts.length) return '';
  return ts.map(k=>{ const T=TRAITS[k], now=liveTrait(c,T.as||k), off=suppressed(c,k);
    return `<div class="mt-2 first:mt-0"><span class="mono text-[10px] px-1.5 py-0.5 rounded border ${TRAIT_TAG[T.kind]||TRAIT_TAG.mid}${off?' line-through opacity-60':''}">${T.name.toUpperCase()}</span>
      <div class="text-[12.5px] leading-snug text-slate-400 mt-1">${off?`<span class="line-through">${T.desc}</span> · <span class="text-cyan-300">anulado hasta llevar ${fmtEf(c.suppress.until)} puntos</span>`:`${T.desc}${now}`}</div></div>`; }).join('');
}
// Una carta del punto de ruta: cuánto mide el tramo, lo que da o cuesta respecto a Directo (lo
// que acorta suma al avance; lo que alarga es más por hacer) y en cuánto queda la misión, y aparte
// lo que hace al completarse.
function legCard(c,k){
  const L=LEG_KINDS[k], l=c.route.legs[c.route.at];
  const {len,gain}=legPlan(l,k), d=Math.round((len-legLenOf(l,'direct'))*2)/2, total=Math.round((c.quota-l.len+len)*2)/2;
  const diff=gain?` · <span class="text-emerald-300">+${fmtEf(gain)} de avance</span>`:d>0?` · <span class="text-amber-300">${fmtEf(d)} más por hacer</span>`:'';
  return `<button data-leg="${k}" class="text-left rounded-lg border border-slate-700 hover:border-cyan-400 bg-slate-900 p-2">
    <div class="font-semibold text-sm">${L.name}${k==='direct'?' <span class="mono text-[11px] font-normal text-slate-400">· si no eliges</span>':''}</div>
    <div class="mono text-[11px] text-slate-300 mt-0.5">Tramo de ${fmtEf(len)} puntos${diff} · misión de ${fmtEf(total)}</div>
    <div class="text-[13px] text-slate-400 mt-0.5">${!c.shield&&L.calm||L.desc}</div></button>`;
}
// Barra de avance: en las misiones con ruta, un segmento por tramo (de ancho proporcional a lo
// que mide), los hechos en verde y el actual relleno con lo que lleves; sin ruta, la de siempre.
function progressRow(c){
  const total=missionTotal(c), pct=Math.min(100,Math.round(total/c.quota*100)), r=c.route;
  if(r?.legs?.length){
    const parts=r.legs.map((l,i)=>{
      const before=i?legEnd(r,i-1):0;
      const fill=i===r.at&&!l.done?Math.max(0,Math.min(1,(total-before)/l.len)):0;
      const cls=l.done?'bg-emerald-700':i===r.at?'bg-cyan-900 ring-1 ring-inset ring-cyan-600':'bg-slate-800';
      return `<span class="block h-2.5 rounded-[3px] overflow-hidden ${cls}" style="flex:${l.len}">${fill>0?`<i class="block h-full bg-cyan-400" style="width:${Math.round(fill*100)}%"></i>`:''}</span>`;
    }).join('');
    return `<div class="flex items-center gap-2 mt-3">
      <div class="flex gap-[3px] flex-1 min-w-0" role="progressbar" aria-label="Ruta: ${r.legs.length} tramos" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">${parts}</div>
      <span class="mono text-sm text-cyan-200">${fmtEf(total)}/${c.quota}</span>
    </div>`;
  }
  return `<div class="flex items-center gap-2 mt-3">
    <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="${THREATS[c.threat]?.bar||'Progreso de la misión'}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-cyan-400 rounded-full transition-all" style="width:${pct}%"></div></div>
    <span class="mono text-sm text-cyan-200">${fmtEf(total)}/${c.quota}</span>
  </div>`;
}
// El tramo en curso, en una línea debajo de la barra.
function routeNow(c){
  const r=c.route; if(!r) return '';
  const n=r.legs.length, cur=r.legs[r.at];
  const what=r.pick?'<span class="text-amber-300">por elegir ↓</span>':`<span class="text-cyan-300">${cur.kind?legName(cur.kind):'Por decidir'}</span> · ${fmtEf(cur.len)} pts`;
  return `<div class="mono text-[11px] text-slate-400 mt-1.5">Tramo ${r.at+1} de ${n} · ${what}</div>`;
}
// Punto de ruta (fase D): las cartas del siguiente tramo, solo mientras hay que elegir.
function routePick(c){
  const r=c.route; if(!r?.pick) return '';
  const n=r.legs.length;
  return `<div class="rounded-lg border border-amber-600 p-3 mt-3">
      <div class="sys-label">Punto de ruta</div>
      <div class="text-sm text-slate-300 mt-1">Elige cómo será el tramo ${r.at+1} de ${n}. Lo que hagas mientras tanto ya cuenta; si no eliges, irá directo. Toca dos veces para confirmar.</div>
      <div class="mono text-[11px] text-slate-400 mt-1">Los puntos son de esfuerzo, lo que llena la barra: 1 punto = 1 tarea normal (fácil 0,5 · difícil 2).</div>
      <div class="grid sm:grid-cols-3 gap-2 mt-2">${r.pick.map(k=>legCard(c,k)).join('')}</div>
    </div>`;
}
// Evento del punto de ruta (fase D2): el texto y una opción por botón. No se dice qué hace cada
// una; las de rol sin nadie que las haga salen apagadas, y las de suerte, con su probabilidad.
// Al contestar, la misma tarjeta enseña lo que ha pasado hasta que se cierra o llega otra.
const eventBox=(c)=>answerBox(answerOf(c,'event'),'Señal en el punto de ruta')+choiceBox(pendingEvent(c),eventOpts(c),'event','Señal en el punto de ruta','Si el tramo termina sin respuesta, la señal se pierde.');
// Señal del capítulo (core/beats.js): igual, pero sin tramos.
const beatBox=(c)=>answerBox(answerOf(c,'beat'),'Señal en el capítulo')+choiceBox(pendingBeat(c),beatOpts(c),'beat','Señal en el capítulo',`Cada uno elige para su nave. Si el capítulo termina sin respuesta, la señal se pierde.`);
function choiceBox(e,opts,kind,label,note){
  if(!e) return '';
  return `<div class="rounded-lg border border-violet-600 p-3 mt-3">
    <div class="sys-label">${label}</div>
    <div class="font-semibold text-sm mt-1">${e.title}</div>
    <div class="text-sm text-slate-300 mt-1">${e.text}</div>
    <div class="mono text-[11px] text-slate-400 mt-1">${note}</div>
    <div class="flex flex-col gap-2 mt-2">${opts.map(o=>`<button data-${kind}="${o.i}" class="text-left rounded-lg border ${o.ok?'border-slate-700 hover:border-violet-400 text-slate-100':'border-slate-800 text-slate-500 cursor-not-allowed'} bg-slate-900 p-2" ${o.ok?'':'disabled'}>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="text-sm">${o.label}</span>${o.role?`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-slate-600 text-slate-300">${ROLES[o.role].code}</span>`:''}${o.p!=null?`<span class="mono text-[11px] text-slate-400">${Math.round(o.p*100)} %</span>`:''}</div>
      ${o.why?`<div class="mono text-[11px] text-slate-500 mt-0.5">${o.why}</div>`:''}</button>`).join('')}</div>
  </div>`;
}
// El resultado de la señal contestada (core/route.js, keepAnswer): lo elegido, lo que pasa y sus efectos.
function answerBox(a,label){
  if(!a) return '';
  const luck=a.good===true?' · <span class="text-emerald-300">sale bien</span>':a.good===false?' · <span class="text-amber-300">sale mal</span>':'';
  const fx=a.fx.length?`<ul class="mono text-[11px] text-cyan-200 mt-2 space-y-0.5">${a.fx.map(l=>`<li>${escapeHtml(l)}</li>`).join('')}</ul>`:a.txt?'':'<div class="mono text-[11px] text-slate-400 mt-2">Sin consecuencias.</div>';
  return `<div class="rounded-lg border border-violet-600 p-3 mt-3" role="status" data-answer="${a.kind}">
    <div class="sys-label">${label} · resultado</div>
    <div class="font-semibold text-sm mt-1">${escapeHtml(a.title)}</div>
    <div class="mono text-[11px] text-slate-400 mt-1">Elegiste: <span class="text-slate-200">${escapeHtml(a.label)}</span>${luck}</div>
    ${a.txt?`<div class="text-sm text-slate-200 mt-2">${escapeHtml(a.txt)}</div>`:''}${fx}
    <div class="flex mt-2"><button data-answer-ok class="ml-auto text-sm px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:border-violet-400 text-slate-200">Entendido</button></div>
  </div>`;
}
// Recalcular rumbo: el tramo en curso y un botón por cada tipo al que puede pasar, con lo que deja.
const relegTxt=(c)=>{ const r=c.route, l=r.legs[r.at]; return `Tramo ${r.at+1}: ${legName(l.kind)}, ${fmtEf(l.len)} puntos. Cámbialo por:`; };
function relegBtn(c,o){
  const what=relegOptionText(c,o);
  return `<button data-ability="navigator" data-opt="${o.kind}" class="text-left rounded-lg border border-slate-700 hover:border-cyan-400 bg-slate-900 px-2 py-1.5 text-sm">${LEG_KINDS[o.kind].name} <span class="mono text-[11px] text-slate-400">· ${what}</span></button>`;
}
// Anticipo: lo que adelanta y lo que se descontará, antes de usarlo.
const advanceTxt=(c)=>{ const q=advanceQuote(c); return `Te adelantan ${fmtN(q.mc)} ¢ · al cobrar se descuentan ${fmtN(q.due)} ¢`; };
// Habilidades de la tripulación (fase E): una tarjeta por rol a bordo. Las que se pueden usar
// ahora salen en la línea principal; el resto se pliega bajo «Resto de la tripulación» (también
// cuando no hay ninguna lista) para que la sección siga a la vista.
function abilityCard(a,c){
  const A=ABILITIES[a.role], ready=a.state==='ready';
  const st=ready?'<span class="text-emerald-300">Lista</span>':a.state==='cooldown'?`Recargando · faltan ${fmtEf(a.left)} ${a.left===1?'punto':'puntos'} de avance`:a.state==='used'?'Usada en esta misión':escapeHtml(a.why);
  const bad=ready&&a.role==='instructor'?badTraits(c):[], rel=ready&&a.role==='navigator'?relegOpts(c):[];
  const btns=!ready?'':rel.length?'':bad.length>1?bad.map(k=>`<button data-ability="${a.role}" data-opt="${k}" class="${btnCls(true)} px-3">Anular ${TRAITS[k].name}</button>`).join('')
    :`<button data-ability="${a.role}" class="${btnCls(true)} px-3">Usar</button>`;
  return `<div class="rounded-lg border ${ready?'border-cyan-800':a.state==='tired'?'border-amber-700':'border-slate-700'} bg-slate-900/70 p-2.5${a.state==='off'||a.state==='used'||a.state==='tired'?' opacity-60':''}">
      <div class="flex flex-wrap items-center gap-x-2"><span class="mono text-[11px] font-bold text-cyan-300">${ROLES[a.role].code}</span><span class="font-semibold text-sm">${A.name}</span><span class="mono text-[11px] text-slate-400 ml-auto">${A.once?'1 por misión':`recarga ${cooldownPts(a.m)} puntos`}</span></div>
      <div class="mono text-[11px] text-slate-400 mt-0.5">${escapeHtml(a.m.name)} · ${CREW_LV[a.m.lv-1].name}</div>
      <div class="text-sm text-slate-300 mt-1">${a.role==='trader'&&ready?advanceTxt(c):rel.length?relegTxt(c):A.desc}</div>
      <div class="flex flex-wrap items-center gap-2 mt-2"><span class="mono text-[11px] text-slate-400">${st}</span><span class="ml-auto flex flex-wrap gap-1.5">${btns}</span></div>
      ${rel.length?`<div class="flex flex-col gap-1.5 mt-2">${rel.map(o=>relegBtn(c,o)).join('')}</div>`:''}
    </div>`;
}
// Cansada, las habilidades no funcionan, y las horas extra se pagan en la pestaña Tripulación:
// el mismo botón sale también aquí, para no tener que salir de la misión.
const tiredRow=()=>crewTired()&&overtimeCost()>0?`<div data-crew-tired class="rounded-lg border border-amber-600 p-2.5 mb-2"><div class="text-sm text-amber-200">Tripulación cansada: sin bonos ni habilidades hasta mañana.</div>${overtimeBtn()}</div>`:'';
function abilityCards(c){
  const list=abilitiesFor(c); if(!list.length) return '';
  const ready=list.filter(a=>a.state==='ready'), rest=list.filter(a=>a.state!=='ready');
  const grid=(items)=>`<div class="grid sm:grid-cols-2 gap-2">${items.map(a=>abilityCard(a,c)).join('')}</div>`;
  const note='<div class="mono text-[11px] text-slate-500 mt-1.5">El nivel acorta la recarga.</div>';
  const more=rest.length?`<details data-crew-more class="group mt-3 border-t border-[#162033]">
      <summary class="list-none flex items-center gap-2 cursor-pointer select-none py-2.5 text-sm font-semibold text-slate-200 hover:text-white">
        <span class="text-slate-400 transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
        <span>Resto de la tripulación · ${rest.length}</span>
      </summary>
      <div class="pb-1">${grid(rest)}${ready.length?'':note}</div>
    </details>`:'';
  return `${ready.length?grid(ready)+note:''}${more}`;
}
export const shortLeft=(c)=>{ const ms=Math.max(0,msLeft(c)), h=Math.ceil(ms/36e5); return h>48?`${Math.round(h/24)}d`:ms>=36e5?`${h}h`:'<1h'; };
export const leftTone=(c)=>msLeft(c)<864e5?'text-amber-300':'text-slate-400';
// Lo que dice la línea de estado y el chip de la cabecera: el salto no tiene puntos.
export const jumpTxt=(c)=>'Salto '+sysPrep(sysOf(c.to),'a');
// El «·» va pegado a lo de antes: si la línea se parte, queda al final y no abre la siguiente.
export const statusTxt=(c)=>(isJump(c)?`▶ ${jumpTxt(c)} · ${missionLeftTxt(c)}`:isRefit(c)?`▶ ${refitStatus(c)} · ${missionLeftTxt(c)}`:`▶ En misión · ${fmtEf(missionTotal(c))}/${c.quota}${hasDeadline(c)?' · '+missionLeftTxt(c):isGroup(c)?' · en grupo':''}`).replaceAll(' · ','\u00a0· ');
const chipTxt=(c)=>isJump(c)?jumpTxt(c):isRefit(c)?refitChip(c):`${c.topic} ${fmtEf(missionTotal(c))}/${c.quota}`;
// repinta cada minuto el tiempo que queda, sin volver a pintar toda la pantalla
export function paintMissionLeft(){
  const c=state.ship.contract; if(!hasDeadline(c)) return;
  for(const el of document.querySelectorAll('[data-mission-left]')){
    const k=el.dataset.missionLeft;
    el.textContent=k==='chip'?shortLeft(c):k==='status'?statusTxt(c):`${missionLeftTxt(c)} · ${missionEndTxt(c)}`;
    if(k==='panel') el.className=`mono text-[11px] ${leftTone(c)}`;
  }
  // en el muelle orbital, el anillo avanza con el reloj (solo se repinta si ha cambiado)
  if(isRefit(c)&&uiMode==='ship') paintShipArt();
}
function paintShipArt(){
  const art=shipArt();
  if(art!==lastShipArt){ document.getElementById('shipArt').innerHTML=art; lastShipArt=art; }
}
// El salto: sin cuota ni recompensa, con barra de tiempo y sin botón de abandonar.
// Rutina de salto (core/shipwork.js): la barra que llena lo que se paga durante el salto.
export function workBox(c){
  const w=workView(c), pct=Math.round(w.pts/WORK_PTS*100);
  return `<div class="border border-slate-700 rounded-lg p-3 mt-4">
      <div class="flex items-center gap-2">
        <div class="sys-label">Rutina de salto</div>
        <span class="ml-auto mono text-[11px] text-slate-400">${w.got.length}/${WORK_MAX}</span>
      </div>
      <div class="flex items-center gap-2 mt-2">
        <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Rutina de salto" aria-valuenow="${w.pts}" aria-valuemin="0" aria-valuemax="${WORK_PTS}"><div class="h-full bg-emerald-400 rounded-full transition-all" style="width:${pct}%"></div></div>
        <span class="mono text-sm text-emerald-300">${w.done?'✓':`${fmtN(w.pts,2)}/${WORK_PTS}`}</span>
      </div>
      <p class="text-sm text-slate-400 mt-2">${w.done?`Todo en orden a bordo. Cada punto de más dará ${WORK_LEFT_MC} ¢ al llegar.`:`Lo que ${reactorOn()?'liberas del reactor':'marcas'} durante el salto llena la barra. Cada ${WORK_PTS} puntos, un beneficio al azar; al llegar, cada punto sobrante da ${WORK_LEFT_MC} ¢.`}${reactorOn()?' Lo que marques durante el viaje y no liberes se liberará solo al llegar.':''}</p>
      ${w.got.length?`<div class="mono text-[11px] text-emerald-300 mt-1">${w.got.map(k=>'✓ '+WORK_KINDS[k].name).join(' · ')}</div>`:''}
    </div>`;
}
function renderJump(c,el){
  const pct=Math.min(100,Math.max(0,Math.round((Date.now()-c.acceptedAt)/(c.endsAt-c.acceptedAt)*100)));
  el.innerHTML=`
    <div class="sys-label">Situación táctica</div>
    <h2 class="text-lg font-bold mt-1">Salto</h2>
    <div class="flex flex-wrap items-center gap-2 mt-1">
      <h3 class="font-semibold text-violet-200">Rumbo ${escapeHtml(sysPrep(sysOf(c.to),'a'))}</h3>
      <span data-mission-left="panel" class="mono text-[11px] ${leftTone(c)}">${missionLeftTxt(c)} · ${missionEndTxt(c)}</span>
    </div>
    <div class="flex items-center gap-2 mt-3">
      <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Progreso del salto" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-violet-400 rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-sm text-violet-200">${pct}%</span>
    </div>
    ${workBox(c)}
    <p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-4">Durante el salto no hay tablón, mercado ni astillero, y el salto no se puede interrumpir. Las tareas y los hábitos pagan como siempre${crewUnlocked()?', y la tripulación sigue cobrando su sueldo':''}. Para reparar, toca un módulo en el esquema de la nave.</p>`;
}
// «Detalles de la misión» (opción A): lo que no hace falta para el vistazo diario. La recompensa
// va aquí dentro, con la sobrecarga, los rasgos, la amenaza y las reglas.
const detSec=(title,body)=>body?`<div class="border-t border-[#131d2e] py-2.5 first:border-t-0 first:pt-1"><div class="sys-label opacity-80 mb-1">${title}</div>${body}</div>`:'';
function rewardDetail(c){
  const man=hullManeuver();
  const amt=rewardText({mc:Math.floor(c.reward.mc*cargoMult()*specMult(c)+1e-9),mats:c.reward.mats});
  const mods=[c.size&&eff('engines')>0?`+${Math.round(ENGINE_PUSH*eff('engines')*100)} % de avance por Motores`:'',c.size&&man?`${man>0?'+':'−'}${Math.abs(man)} % de avance por Maniobrabilidad`:''].filter(Boolean);
  return `<div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span class="mono text-[13px] text-amber-300">${amt}${c.advance?` · −${fmtN(c.advance.due)} ¢ de anticipo`:''}</span>
      ${specFits(c)?`<span class="mono text-[11px] text-cyan-300">+${SPEC_PCT} % ¢ por ${escapeHtml(HULLS[state.ship.hull].the)}</span>`:''}
    </div>
    ${mods.length?`<div class="flex flex-wrap gap-1.5 mt-1.5">${mods.map(t=>`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-cyan-800 text-cyan-300">${t}</span>`).join('')}</div>`:''}`;
}
const rulesBody=(c)=>`<div class="text-[12.5px] leading-relaxed text-slate-400">${[c.route?.pick?'':'Puntos de esfuerzo: fácil 0,5 · normal 1 · difícil 2.',hasDeadline(c)?'Si expira, cobro parcial.':'Termina al reunir la cuota.'].filter(Boolean).join(' ')}</div>`;
const outsideBody=()=>`<div class="text-[12.5px] leading-relaxed text-slate-400">Estás fuera ${herePrep('de')}: misiones, ${crewUnlocked()?'tripulantes, ':''}mercado y astillero vuelven a estar disponibles al terminar la misión. ${crewUnlocked()?'La tripulación sigue a bordo y cobra su sueldo cada semana, y el':'El'} tablón sigue recibiendo transmisiones. Para reparar, toca un módulo en el esquema de la nave.</div>
      <div class="mono text-[11px] text-slate-300 mt-1.5">${boardLine()}</div>`;
// El desplegable de detalles sobrevive a los repintados de la misión (escudo, habilidades…).
let missionDetOpen=false, crewFoldOpen=false;
export function renderMission(c){
  if(isJump(c)){ renderJump(c,document.getElementById('homeMission')); return; }
  if(isRefit(c)){ renderRefit(c,document.getElementById('homeMission')); return; }
  const ch=c.story&&MISSION_BY_ID[c.mid], el=document.getElementById('homeMission');
  const abil=abilityCards(c);
  el.innerHTML=`
    <div class="sys-label">Situación táctica</div>
    ${ch?`<div class="mt-1"><span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${ch.chapter}${isGroup(c)?' · EN GRUPO':''}</span></div>`:''}
    <div class="flex flex-wrap items-center gap-2 mt-1">
      <h2 class="text-lg font-semibold text-cyan-50">${ch?escapeHtml(ch.title):c.topic}</h2>${diffChip(c.diff)}
      ${hasDeadline(c)?`<span data-mission-left="panel" class="mono text-[11px] ${leftTone(c)}">${missionLeftTxt(c)} · ${missionEndTxt(c)}</span>`:(openTag(c)?`<span class="mono text-[11px] text-slate-400">${openTag(c)}</span>`:'')}
    </div>
    <div class="text-slate-200 mt-1">${c.flavor}</div>
    ${progressRow(c)}
    ${routeNow(c)}
    ${nextImpactRow(c)}
    ${missionTags(c)}
    ${groupBox(c)}
    ${c.boost?'<div class="mono text-[11px] text-cyan-300 mt-2">Doble turno: lo próximo que completes cuenta ×2 para la misión</div>':''}
    ${c.advance?`<div class="mono text-[11px] text-amber-300 mt-2">Anticipo cobrado: al terminar se descuentan ${fmtN(c.advance.due)} ¢</div>`:''}
    ${routePick(c)}${eventBox(c)}${beatBox(c)}${abil?`<div class="mt-4"><div class="sys-label mb-2">Tripulación en misión</div>${tiredRow()}${abil}</div>`:''}
    <details data-mission-det class="group mt-3 border-t border-[#162033]">
      <summary class="list-none flex items-center gap-2 cursor-pointer select-none py-2.5 text-sm font-semibold text-slate-200 hover:text-white">
        <span class="text-slate-400 transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
        <span>Detalles de la misión</span>
      </summary>
      <div class="pb-1">
        ${detSec('Recompensa',rewardDetail(c))}
        ${detSec('Rasgos',missionTraits(c))}
        ${detSec('Amenaza',threatBox(c))}
        ${detSec('Sobrecarga',overloadBox())}
        ${detSec('Reglas',rulesBody(c))}
        ${detSec('Fuera de puerto',outsideBody())}
      </div>
    </details>
    <div class="flex mt-4"><button data-act="abandon" class="ml-auto text-sm px-3 py-2 rounded-lg border border-slate-800 hover:border-red-500 text-slate-400">Abandonar misión</button></div>`;
  const ot=el.querySelector('[data-crew="overtime"]'); if(ot) ot.onclick=payOvertimeNow;
  const shb=el.querySelector('[data-shield]'); if(shb&&!shb.disabled) shb.onclick=toggleShield;
  el.querySelectorAll('[data-leg]').forEach(bt=>wireConfirm(bt,'Toca otra vez para confirmar',()=>chooseLeg(bt.dataset.leg),['ring-2','ring-amber-400'],true));
  el.querySelectorAll('[data-event]').forEach(bt=>{ if(!bt.disabled) wireConfirm(bt,'¿Seguro? Toca otra vez',()=>chooseEvent(+bt.dataset.event),['ring-2','ring-violet-400']); });
  el.querySelectorAll('[data-answer-ok]').forEach(bt=>bt.onclick=closeAnswer);
  el.querySelectorAll('[data-beat]').forEach(bt=>{ if(!bt.disabled) wireConfirm(bt,'¿Seguro? Toca otra vez',()=>chooseBeat(+bt.dataset.beat),['ring-2','ring-violet-400']); });
  el.querySelectorAll('[data-ability]').forEach(bt=>wireConfirm(bt,'¿Usar? Toca otra vez',()=>useCrewAbility(bt.dataset.ability,bt.dataset.opt),['ring-2','ring-amber-400']));
  const adv=c.advance?` · devuelves ${fmtN(c.advance.due)} ¢ del anticipo${state.wallet.mc<c.advance.due?', deuda y mala reputación':''}`:'';
  wireAbandon(el.querySelector('[data-act="abandon"]'),(isGroup(c)?'¿Seguro? Sin pago · lo tuyo sigue contando':'¿Seguro? Sin pago')+adv);
  const det=el.querySelector('[data-mission-det]');
  if(det){ det.open=missionDetOpen; det.addEventListener('toggle',()=>{ missionDetOpen=det.open; }); }
  const more=el.querySelector('[data-crew-more]');
  if(more){ more.open=crewFoldOpen; more.addEventListener('toggle',()=>{ crewFoldOpen=more.open; }); }
}
// Capítulo en grupo: lo que lleva cada uno (de la última foto de la alianza; lo tuyo, de tu partida).
function groupBox(c){
  if(!isGroup(c)) return '';
  const crew=c.crew?.length?c.crew:[{name:'Tú',points:0,left:false,me:true}];
  return `<ul class="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1">${crew.map(m=>`<li class="flex items-center gap-2 mono text-[11px] ${m.left?'text-slate-500':'text-slate-300'}"><span class="truncate">${escapeHtml(m.name)}${m.me?' (tú)':''}</span><span class="ml-auto">${fmtEf(m.me?c.progress:m.points)}${m.left?' · abandonó':''}</span></li>`).join('')}</ul>
    <div class="mono text-[11px] text-slate-400 mt-1">${missionTotal(c)>=c.quota?'Cuota reunida: esperando a que la alianza lo confirme.':`Una sola barra para todos: ${perHead(c)} puntos por cada uno${isFinale(here().id,c.chapter)?' (capítulo final)':''}. Termina para todos a la vez.`}</div>`;
}
// «Abandonar misión», las habilidades de la tripulación, las opciones de un evento y las
// cartas de un punto de ruta piden un segundo toque en 3 s (ui/confirm.js).
const wireAbandon=(ab,sure)=>wireConfirm(ab,sure,abandonContract,['text-red-300','border-red-700']);

export const diffChip=(d)=>{ const D=DIFFS[d]||DIFFS.normal; return `<span class="mono text-[11px] px-1.5 py-0.5 rounded border ${D.chip}">${D.name.toUpperCase()}</span>`; };
export const fmtNum=(v)=>String(Math.round(v*10)/10).replace('.',',');
export const dayDiff=(s)=>Math.round((dayParse(s)-dayParse(todayStr()))/864e5);
export const expiryTxt=(o)=>{ const l=dayDiff(o.expiresOn); return l<=0?'caduca hoy':l===1?'caduca mañana':`caduca en ${l} días`; };
export const repLeftTxt=()=>{ const l=dayDiff(state.ship.board.repUntil)+1; return l<=1?'último día':`${l} días`; };
export function signalEta(){ const h=(1-state.ship.board.signal)/signalRate(todayStr())*24; return h<1?'menos de 1 h':`~${Math.ceil(h)} h`; }
// línea de solo lectura del tablón para la vista de misión
export function boardLine(){
  const b=state.ship.board, hoy=b.offers.filter(o=>o.expiresOn<=todayStr()).length;
  return `Tablón: ${slotsUsed(b)}/${boardCap()}${hoy?` · ${hoy} ${hoy===1?'caduca':'caducan'} hoy`:''} · señal ${Math.floor(b.signal*100)}%${repDamaged()?` · reputación dañada (${repLeftTxt()})`:''}${advanceDebt()?` · deuda de ${fmtN(advanceDebt())} ¢`:''}`;
}
// barra de señal y barrido (se repinta sola cada minuto)
export function paintSignal(){
  const el=document.getElementById('signalBox');
  // No se borra el marcado: esta función también corre sola desde el
  // temporizador de cada minuto, y un id ausente reventaría cada 60 s.
  if(!missionsUnlocked()){ el.innerHTML=`<p class="mono text-[11px] text-slate-400 text-center py-1">${missionHint()}</p>`; return; }
  const b=state.ship.board, cap=boardCap(), full=slotsUsed(b)>=cap, pct=Math.floor(b.signal*100), cost=sweepCost(), ok=!full&&state.wallet.mc>=cost, rep=repDamaged();
  const debt=advanceDebt(), payable=Math.min(debt,state.wallet.mc);
  el.innerHTML=`
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span class="sys-label">Señal</span>
      <span class="mono text-[11px] text-slate-300">Tablón ${slotsUsed(b)}/${cap}</span>
      <span class="mono text-[11px] ${full?'text-amber-300':'text-slate-400'} ml-auto">${full?'Tablón lleno · descarta o acepta una misión':`Próxima transmisión en ${signalEta()}`}</span>
    </div>
    <div class="flex items-center gap-2 mt-2">
      <div class="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Señal hasta la próxima transmisión" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full ${rep?'bg-amber-400':'bg-cyan-400'} rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-[11px] text-slate-300 w-9 text-right">${pct}%</span>
    </div>
    ${rep?`<p class="mono text-[11px] text-amber-300 mt-2">Reputación dañada · ${repLeftTxt()}: la señal llega a la mitad.</p>`:''}
    ${debt?`<div class="flex flex-wrap items-center gap-2 mt-2 rounded-lg border border-red-800 bg-red-950/30 p-2">
      <span class="mono text-[11px] text-red-300 flex-1 min-w-[10rem]">Deuda del anticipo: ${fmtN(debt)} ¢. Hasta saldarla no puedes aceptar misiones.</span>
      <button id="btnDebt" class="${btnCls(payable>0)} px-3" ${payable>0?'':'disabled'}>${payable>=debt?`Saldar · ${fmtN(debt)} ¢`:payable>0?`Pagar ${fmtN(payable)} ¢`:'Sin ¢'}</button></div>`:''}
    <div class="flex flex-wrap items-center gap-2 mt-2.5">
      <span class="mono text-[11px] text-slate-400 flex-1 min-w-[10rem]">${fmtNum(signalRate(todayStr()))} misiones al día · el barrido adelanta la próxima pagando lo que le falta a la barra</span>
      <button id="btnSweep" class="${btnCls(ok)} px-3" ${ok?'':'disabled'}>${full?'Tablón lleno':`⌁ Barrido de señal · ${fmtN(cost)} ¢`}</button>
    </div>`;
  if(ok) document.getElementById('btnSweep').onclick=sweep;
  if(debt&&payable>0) document.getElementById('btnDebt').onclick=payDebtNow;
}

// El monedero: ¢ y cada material con su barra (core/material.js), 5 segmentos de 0,2. También en Starport.
export function walletHtml(){
  const w=state.wallet, f=state.ship.fill||{};
  const bar=(k)=>{ const v=f[k]||0, n=Math.floor(v*5+1e-9); return ` <span class="tracking-tighter" title="Barra de ${RES[k].name}: ${fmtN(v,2)}/1" aria-label="barra ${Math.round(v*100)} %">${'▰'.repeat(n)}<span class="text-slate-600">${'▱'.repeat(5-n)}</span></span>`; };
  return Object.entries(RES).map(([k,r])=>`<span class="mono text-xs px-2 py-1 rounded border ${r.chip}">${r.sym} ${w[k]} <span class="text-slate-400">${r.name}</span>${k==='mc'?'':bar(k)}</span>`).join('');
}

export let lastShipArt='', shipArtRO=null;
export function renderShip(){
  const sh=state.ship, c=sh.contract, w=state.wallet;
  // El saldo y la misión se enseñan en todas las vistas de juego (Spaceship y Starport):
  // en Commander y en el Protocolo Forster, la cabecera queda limpia.
  const chipEl=document.getElementById('shipChip');
  chipEl.style.display=gameView(uiMode)?'':'none';
  chipEl.innerHTML=`¢ ${fmtN(w.mc)}${c?`<span class="hidden sm:inline text-cyan-300"> · ${escapeHtml(chipTxt(c))}${hasDeadline(c)?` · <span data-mission-left="chip">${shortLeft(c)}</span>`:''}</span>`:''}`;
  if(uiMode!=='ship') return;

  document.getElementById('walletBar').innerHTML=walletHtml();
  renderReactor();

  const titleEl=document.getElementById('shipTitle'); titleEl.textContent=sh.name||SHIP_NAME_DEFAULT; titleEl.title=titleEl.textContent;

  renderRank();

  // estado: en el Sistema Madre o en misión
  const ss=document.getElementById('shipStatus');
  const away=isAway(c);
  ss.className='ml-auto mono text-[11px] px-2 py-1 rounded-md border '+(away?'border-cyan-600 text-cyan-200 bg-cyan-950/40 hover:border-cyan-400':'border-emerald-700 text-emerald-300 bg-emerald-950/30 hover:border-emerald-500');
  ss.textContent=away?statusTxt(c):'⌂ '+herePrep('En');
  if(away&&hasDeadline(c)) ss.dataset.missionLeft='status'; else delete ss.dataset.missionLeft;
  ss.onclick=()=>document.getElementById('homePanel').scrollIntoView({behavior:'smooth',block:'start'});

  // Orden de los paneles: el esquema va primero, salvo con «Situación táctica arriba».
  // Se mueve el nodo (no solo el aspecto) para que el lector de pantalla y el tabulador sigan el mismo orden.
  const tac=document.getElementById('homePanel'), sch=document.getElementById('shipPanel');
  const [first,second]=state.settings.tacticalFirst?[tac,sch]:[sch,tac];
  if(first.nextElementSibling!==second) first.after(second);

  // esquema: tocar un módulo abre su ficha (reparar y, en casa, ir a mejorarlo)
  const tot=Object.values(sh.modules).reduce((a,m)=>a+m.lv,0);
  document.getElementById('shipLevel').textContent=`Nv. total ${tot}/${SHIP_LV_MAX}`;
  // Solo se repinta si cambia: rehacerla en cada render reiniciaría las estrellas.
  paintShipArt();
  if(!shipArtRO){
    // En sm+ el recuadro es más alto que ancho y el dibujo (slice) recorta los
    // lados: el planeta se corre lo recortado para seguir asomando igual.
    // La perspectiva del salto (ui/ship-art.js) va con el tamaño del recuadro,
    // para que la inclinación de la nave se vea igual en el panel que en el móvil.
    shipArtRO=new ResizeObserver(([e])=>{ const {width:w,height:h}=e.contentRect;
      e.target.style.setProperty('--planet-x',(h>w&&w>0?(150-150*w/h).toFixed(1):0)+'px');
      e.target.style.setProperty('--jump-persp',(JUMP_PERSP*Math.max(w,h)).toFixed(0)+'px'); });
    shipArtRO.observe(document.getElementById('shipArt'));
  }
  paintSystems();
  paintModSheet();   // la ficha abierta sigue al día: tras reparar, al zarpar o al volver

  // el sistema o la misión en curso
  const sys=here();
  document.getElementById('homeTitle').textContent='En '+sys.name;
  document.querySelectorAll('[data-sys]').forEach(e=>{ e.textContent=sys.art+sys.name; });
  document.getElementById('homeDock').classList.toggle('hidden',away);
  document.getElementById('homeMission').classList.toggle('hidden',!away);
  if(away) renderMission(c);
  paintDockSheet();   // la hoja de cancelar el cambio de casco se abre desde aquí
  // Sin puerto (Aquerón): una nota que lo explica encima del tablón.
  document.getElementById('homeNote').classList.toggle('hidden',sys.port);

  // misiones
  const b=sh.board;
  paintSignal();
  const ol=document.getElementById('offerList'); ol.innerHTML='';
  const offers=missionsUnlocked()?b.offers:[];   // bloqueado: la pista ya está en #signalBox
  const debt=advanceDebt();                       // con deuda del Anticipo no se acepta nada (el aviso, en #signalBox)
  const nc=missionsUnlocked()&&nextChapter();     // la historia ya no llega al tablón: se propone en la alianza
  if(nc){
    const el=document.createElement('div');
    el.className='rounded-xl border border-violet-800 bg-violet-950/20 p-3 sm:col-span-2';
    el.innerHTML=`<div class="flex flex-wrap items-center gap-2"><span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${nc.chapter}</span>${isFinale(here().id,nc.chapter)?'<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-amber-600 text-amber-300">CAPÍTULO FINAL</span>':''}</div>
      <div class="text-sm font-semibold text-violet-100 mt-1.5">${escapeHtml(nc.title)}</div>
      <div class="text-sm mt-1">${nc.flavor}</div>
      <div class="flex flex-wrap items-center gap-2 mt-2"><span class="mono text-[11px] text-slate-400 flex-1 min-w-[12rem]">Los capítulos de la historia son de toda la alianza: se proponen y se votan en la vista de alianza.</span>
        <button data-goally class="py-1.5 px-3 rounded-lg text-sm font-semibold bg-violet-800 hover:bg-violet-700 text-white">Ir a la alianza</button></div>`;
    el.querySelector('[data-goally]').onclick=()=>setMode('alliance');
    ol.appendChild(el);
  }
  if(missionsUnlocked()&&!offers.length) ol.insertAdjacentHTML('beforeend','<div class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 text-center sm:col-span-2">No hay misiones en el tablón. Espera la próxima transmisión o haz un barrido de señal.</div>');
  offers.forEach(o=>{
    const sure=offerSailing===o.id, drop=offerDiscarding===o.id, age=hasDeadline(o)?offerAge(o):0, open=!hasDeadline(o), ch=o.story&&MISSION_BY_ID[o.mid], el=document.createElement('div');
    el.className='rounded-xl border '+(ch?'border-violet-700':'border-slate-700')+' bg-slate-900/70 p-3';
    el.innerHTML=`
      <div class="flex items-center gap-2">
        ${ch?`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${ch.chapter}</span>`:`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-slate-600 text-slate-300">${o.topic.toUpperCase()}</span>`}${diffChip(o.diff)}
        ${open?(openTag(o)?`<span class="mono text-[11px] text-slate-400">${openTag(o)}</span>`:''):`<span class="mono text-[11px] text-slate-400">${o.days} ${o.days===1?'día':'días'}</span>`}
        ${ch?'':`<button data-drop="${o.id}" aria-label="Descartar misión" class="ml-auto mono text-[11px] px-1.5 py-0.5 rounded border ${drop?'border-red-700 text-red-300':'border-transparent text-slate-400 hover:text-red-300'}">${drop?'¿Descartar?':'✕'}</button>`}
      </div>
      ${ch?`<div class="text-sm font-semibold text-violet-100 mt-1.5">${escapeHtml(ch.title)}</div>`:''}
      <div class="text-sm font-medium mt-1.5">${o.flavor}</div>
      <div class="mono text-[11px] text-slate-400 mt-1">${open?`Reúne ${o.quota} puntos de esfuerzo${SIZES[o.size]&&!o.story?` en ${legCount(o.quota)} tramos`:''}`:`Reúne ${o.quota} puntos de esfuerzo en ${o.days===1?'1 día':o.days+' días'}`}</div>
      ${THREATS[o.threat]?`<div class="mono text-[11px] text-slate-400 mt-1">Amenaza: ${THREATS[o.threat].name} · un impacto a mitad de cada tramo, −${HIT[o.diff]||HIT.normal} % a un módulo</div>`:''}
      ${traitList(o)}
      ${ch?'':`<div class="mono text-[11px] mt-1 ${o.expiresOn<=todayStr()?'text-amber-300':'text-slate-400'}">${expiryTxt(o)}${age?` · <span class="text-emerald-300">+${Math.round(AGE_BONUS*age*100)}% por espera</span>`:''}</div>`}
      ${specFits(o)?`<div class="mono text-[11px] text-cyan-300 mt-1">Ideal para tu ${escapeHtml(HULLS[state.ship.hull].name)} · +${SPEC_PCT} % ¢</div>`:''}
      ${dealOn(o)?`<div class="mono text-[11px] text-emerald-300 mt-1">Estudio del destino · +${Math.round(DEAL_PAY*100)} % ¢</div>`:''}
      <div class="flex flex-wrap items-center gap-2 mt-2">
        <span class="mono text-xs text-amber-300">${rewardText({mc:Math.floor(offerMc(o)*cargoMult()*specMult(o)+1e-9),mats:o.reward.mats})}</span>
        ${debt?'<button disabled class="ml-auto py-1.5 px-3 rounded-lg text-sm font-semibold bg-slate-800 text-slate-500 cursor-not-allowed">Deuda pendiente</button>'
          :`<button data-offer="${o.id}" class="ml-auto py-1.5 px-3 rounded-lg text-sm font-semibold ${sure?'bg-cyan-500 text-slate-950 hover:bg-cyan-400':'bg-cyan-700 hover:bg-cyan-600 text-white'}">${sure?'¿Zarpar? Confirmar':'Aceptar y zarpar'}</button>`}
      </div>`;
    const ob=el.querySelector('[data-offer]'); if(ob) ob.onclick=()=>acceptOffer(o.id);
    const dr=el.querySelector('[data-drop]'); if(dr) dr.onclick=()=>discardOffer(o.id);
    ol.appendChild(el);
  });

}
