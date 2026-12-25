/* Los cascos del Sistema Madre (docs/plan-naves.md, fase 3), en el Astillero de
 * Starport (ui/starport-view.js): los que tienes y los que puedes conseguir, la
 * hoja para montar uno, el panel de la nave en el muelle orbital (en la situación
 * táctica de Spaceship) y la hoja para cancelar el cambio.
 *
 * Se ve con HULLS_ON o, para probarla antes, con localStorage
 * 'spaceship-commander:hulls' = '1'. */
import { HULL_REMOUNT_MC, HULLS, HULLS_ON, REFIT_H, RES, TRAVEL_ON } from '../config.js';
import { crewUnlocked } from '../core/crew.js';
import { hangarCut, hangarHours } from '../core/flagship.js';
import { armorTxt, hullArmor, hullLock, hullManeuver, hullQuote, hullsHere, maneuverTxt, ownsHull, refitBlock, shownHulls, specTxt, woreHull } from '../core/hulls.js';
import { backHours, dockName, dockTxt, hullPrep, inHangar, isRefit, spanTxt } from '../core/refit.js';
import { yardMult } from '../core/shipyard.js';
import { state } from '../store.js';
import { HOME, sysOf, sysPrep } from '../systems.js';
import { ally } from '../sync/alliance.js';
import { escapeHtml, fmtN } from '../util.js';
import { HULL_THUMB } from './hull-art.js';
import { cancelHullChange, mountHull } from './actions.js';
import { atTxt, leftTone, missionEndTxt, missionLeftTxt } from './ship-view.js';

const PREVIEW='spaceship-commander:hulls';
export const hullsOn=()=>{ if(HULLS_ON) return true; try{ return localStorage.getItem(PREVIEW)==='1'; }catch{ return false; } };
// Los cascos se cambian en el Sistema Madre o, con el Hangar de la nave insignia, donde esté la alianza.
export const dockOn=()=>hullsOn()&&hullsHere();
// El Hangar de la nave insignia, cuando cuenta: «Hangar de la nave insignia: −30 % de tiempo».
const hangarTxt=()=>{ const c=hangarCut(); return c>0?`Hangar de la nave insignia: −${Math.round(c*100)} % de tiempo`:''; };
// Un viaje o un capítulo de la alianza en votación: no se empieza ningún cambio.
export const allianceVoting=()=>TRAVEL_ON&&!!ally.data?.alliance?.trip;

const dur=(h)=>h%24?spanTxt(h*36e5):h===24?'1 día':`${h/24} días`;

/* ---------- miniaturas ---------- */
const COLORS={on:{F:'#16243b',S:'#4fd0e8',L:'#2a4c68',G:'#9fe7f5'},off:{F:'#0d1424',S:'#334155',L:'#1e293b',G:'#1e293b'}};
export function hullThumb(id,size=64,locked=false){
  const c=COLORS[locked?'off':'on'];
  const art=HULL_THUMB[id].replace(/"([FSLG])"/g,(_,k)=>`"${c[k]}"`);
  return `<span class="inline-grid place-items-center shrink-0 rounded-[10px] bg-[#0a0f1a] overflow-hidden" style="width:${size}px;height:${size}px"><svg viewBox="0 0 300 300" width="${size}" height="${size}" aria-hidden="true">${art}</svg></span>`;
}
const ARROW=(color)=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const LOCK='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="shrink-0 mt-px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

/* ---------- los cascos del Astillero ---------- */
// La especialidad y los stats, debajo del nombre (docs/plan-naves.md y docs/plan-cascos-stats.md).
const spec=(id,dim=false)=>`<span class="mono text-[11px] ${dim?'text-slate-400':'text-slate-300'}">${escapeHtml(specTxt(id))}</span>`;
const statCls=(v,dim=false)=>dim?'text-slate-500':v>0?'text-emerald-300':v<0?'text-amber-300':'text-slate-400';
const stats=(id,dim=false)=>`<span class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mono text-[11px]"><span class="${statCls(hullArmor(id),dim)}">${escapeHtml(armorTxt(id))}</span><span class="${statCls(hullManeuver(id),dim)}">${escapeHtml(maneuverTxt(id))}</span></span>`;
const info=(id,dim=false)=>`<span class="flex flex-wrap items-center gap-x-2 gap-y-0.5">${spec(id,dim)}${stats(id,dim)}</span>`;
const matsTxt=(mats)=>Object.entries(mats||{}).map(([k,n])=>`${fmtN(n)} ${RES[k].sym}`).join(' + ');
const costTxt=(q)=>`${fmtN(q.mc)} ¢${matsTxt(q.mats)?` + ${matsTxt(q.mats)}`:''}`;
const priceTxt=(q)=>`${costTxt(q)} · ${dur(q.hours)}`;
const lockTxt=(l)=>l.kind==='rank'?`Llega a ${l.rank} · te faltan ${l.need} méritos`:`Acaba la historia ${sysPrep(sysOf(l.system),'de')}`;
// El botón de montar, o lo que lo sustituye: «Faltan 580 ¢» o, con una votación abierta, desactivado.
function mountBtn(id,wide){
  const why=refitBlock(id,{voting:allianceVoting()}), q=hullQuote(id);
  if(why==='funds'){
    const cost={mc:q.mc,...q.mats};
    const miss=Object.entries(cost).filter(([k,n])=>state.wallet[k]<n).map(([k,n])=>`${fmtN(n-state.wallet[k])} ${k==='mc'?'¢':RES[k].sym}`).join(' + ');
    return `<span class="mono text-[11px] text-slate-400 text-center ${wide?'py-2':'w-20'}">Faltan ${miss}</span>`;
  }
  return `<button type="button" data-mount="${id}" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-semibold ${wide?'w-full':''}" ${why?'disabled':''} aria-label="Montar ${escapeHtml(HULLS[id].the)}">Montar</button>`;
}
function fleetCard(id){
  const H=HULLS[id], cur=id===state.ship.hull;
  if(cur) return `<li class="rounded-xl border border-emerald-700 bg-slate-900 p-2.5 flex flex-col gap-1.5">
      <span class="flex justify-center">${hullThumb(id,96)}</span>
      <span class="flex items-center gap-1.5"><span class="font-semibold">${H.name}</span><span class="ml-auto mono text-[10px] px-1.5 py-0.5 rounded border border-emerald-700 text-emerald-300">EN USO</span></span>
      <span class="mono text-[11px] text-slate-400">${id==='faro'?'De serie':'El casco que llevas'}</span>
      ${info(id)}
    </li>`;
  const q=hullQuote(id);
  return `<li class="rounded-xl border border-slate-700 bg-slate-900 p-2.5 flex flex-col gap-1.5">
      <span class="flex justify-center">${hullThumb(id,96)}</span>
      <span class="font-semibold">${H.name}</span>
      ${info(id)}
      ${woreHull(id)?'':'<span class="mono text-[11px] text-cyan-200">Sin estrenar</span>'}
      <span class="mono text-xs text-amber-300">${priceTxt(q)}</span>
      <span class="mt-auto flex flex-col">${mountBtn(id,true)}</span>
    </li>`;
}
function getRow(id){
  const H=HULLS[id], l=hullLock(id);
  if(l) return `<li class="flex items-center gap-3 p-2.5 rounded-xl border border-dashed border-slate-700 bg-[#0b1120]">
      ${hullThumb(id,64,true)}
      <span class="flex-1 min-w-0 flex flex-col gap-0.5">
        <span class="font-semibold text-slate-300">${H.name}</span>
        ${info(id,true)}
        <span class="flex gap-1.5 items-start mono text-[11px] leading-snug text-slate-300">${LOCK}<span>${escapeHtml(lockTxt(l))}</span></span>
        <span class="mono text-xs text-slate-400">${priceTxt({mc:H.mc,mats:H.mats||{},hours:hangarHours(REFIT_H.first)})}</span>
      </span>
    </li>`;
  const from=H.unlock.story?` · historia ${sysPrep(sysOf(H.unlock.story),'de')}`:'';
  return `<li class="flex items-center gap-3 p-2.5 rounded-xl border border-slate-700 bg-slate-900">
      ${hullThumb(id,64)}
      <span class="flex-1 min-w-0 flex flex-col gap-0.5">
        <span class="font-semibold">${H.name}</span>
        ${info(id)}
        <span class="mono text-[11px] text-cyan-200">Desbloqueado${escapeHtml(from)}</span>
        <span class="mono text-xs text-amber-300">${priceTxt(hullQuote(id))}</span>
      </span>
      ${mountBtn(id,false)}
    </li>`;
}
export function renderDock(){
  const el=document.getElementById('dockPane'); if(!el) return;
  const ids=shownHulls(), owned=ids.filter(ownsHull), rest=ids.filter(id=>!ownsHull(id));
  const byRank=rest.filter(id=>HULLS[id].unlock.rank), byStory=rest.filter(id=>HULLS[id].unlock.story);
  const group=(t,ids)=>ids.length?`<div class="mono text-xs text-slate-400 mt-3 mb-2">${t}</div><ul class="grid lg:grid-cols-2 gap-2">${ids.map(getRow).join('')}</ul>`:'';
  const away=state.ship.system!==HOME, hang=hangarTxt();
  el.innerHTML=`
    ${away?'<p class="mono text-[11px] tracking-[.15em] uppercase text-cyan-300 mb-2">En el hangar de la nave insignia</p>':''}
    ${hang?`<p class="text-sm text-cyan-200 border border-cyan-800/70 bg-cyan-950/30 rounded-lg p-3 mb-3">${hang}. ${away?'El precio es el del Sistema Madre.':''}</p>`:''}
    <p class="mono text-[13px] text-slate-400 mb-3 leading-relaxed">Cambia el casco de tu nave. Los módulos y la tripulación se quedan como están. El cambio se hace en ${dockTxt()} y tarda 12 h, o 4 h si vuelves a un casco que ya has llevado${hang?', menos con el Hangar':''}.</p>
    ${allianceVoting()?'<p class="text-sm text-amber-200 border border-amber-700/70 bg-amber-950/30 rounded-lg p-3 mb-3">Hay un viaje de la alianza en votación. Podrás cambiar de casco cuando se decida.</p>':''}
    <div class="rounded-xl border border-slate-700 bg-slate-900 p-3 mb-4">
      <div class="flex items-baseline justify-between"><span class="text-sm font-semibold">Colección de cascos</span><span class="mono text-xs text-cyan-200">${owned.length} de ${ids.length}</span></div>
      <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2" role="progressbar" aria-label="Colección de cascos" aria-valuenow="${owned.length}" aria-valuemin="0" aria-valuemax="${ids.length}"><div class="h-full rounded-full bg-cyan-400" style="width:${Math.round(owned.length/ids.length*100)}%"></div></div>
      <div class="mono text-xs text-slate-400 mt-2">Saldo <span class="text-amber-300">¢ ${fmtN(state.wallet.mc)}</span></div>
    </div>
    <div class="sys-label mb-2">Tu flota</div>
    <ul class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">${owned.map(fleetCard).join('')}</ul>
    ${rest.length?`<div class="sys-label mt-5">Por conseguir</div>${group('Por rango',byRank)}${group('Por historia',byStory)}`:''}`;
  el.querySelectorAll('[data-mount]:not([disabled])').forEach(b=>b.onclick=()=>openDockSheet({kind:'mount',id:b.dataset.mount}));
}

/* ---------- la nave en el muelle (sustituye a las pestañas, como el salto) ---------- */
export function renderRefit(c,el){
  const back=!!c.back, F=HULLS[c.from], T=HULLS[c.to], start=back?c.backAt:c.acceptedAt;
  const pct=Math.min(100,Math.max(0,Math.round((Date.now()-start)/(c.endsAt-start)*100)));
  const tone=back?{box:'border-amber-700 bg-amber-950/30',label:'text-amber-300',bar:'bg-amber-400',txt:'text-amber-200'}:{box:'border-cyan-600 bg-cyan-950/40',label:'text-cyan-300',bar:'bg-cyan-400',txt:'text-cyan-200'};
  const [a,b]=back?[c.to,c.from]:[c.from,c.to];
  el.innerHTML=`
    <div class="sys-label">Situación táctica</div>
    <h2 class="text-lg font-bold mt-1">${back?`Volviendo ${escapeHtml(hullPrep(c.from,'a'))}`:`En ${dockTxt()}`}</h2>
    <div class="rounded-xl border ${tone.box} p-3.5 mt-3">
      <div class="mono text-[11px] tracking-[.18em] uppercase ${tone.label}">${back?'Cambio cancelado':'Cambio de casco'}</div>
      <div class="flex items-center gap-2.5 mt-2">
        ${hullThumb(a,56,back)}${ARROW(back?'#fcd34d':'#67e8f9')}${hullThumb(b,56)}
        <span class="min-w-0 flex flex-col gap-0.5 ml-1">
          <span class="font-semibold">${back?`${T.name} → ${F.name}`:`${F.name} → ${T.name}`}</span>
          <span data-mission-left="panel" class="mono text-[11px] ${leftTone(c)}">${missionLeftTxt(c)} · ${missionEndTxt(c)}</span>
        </span>
      </div>
      <div class="flex items-center gap-2 mt-3">
        <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="${back?'Progreso de la vuelta':'Progreso del cambio'}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full ${tone.bar} rounded-full transition-all" style="width:${pct}%"></div></div>
        <span class="mono text-sm ${tone.txt}">${pct}%</span>
      </div>
      ${back?'':`<button type="button" data-refit-cancel class="w-full h-11 mt-3 rounded-lg border border-amber-700 text-amber-300 hover:border-amber-500 text-sm font-semibold">Cancelar el cambio</button>`}
    </div>
    <p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-4">Mientras la nave esté en ${dockTxt()} no hay tablón ni astillero, y no puedes aceptar misiones ni viajar. El mercado${crewUnlocked()?' y los tripulantes siguen abiertos':' sigue abierto'} en Starport. Las tareas y los hábitos pagan como siempre${crewUnlocked()?', y la tripulación sigue cobrando su sueldo':''}.</p>`;
  el.querySelector('[data-refit-cancel]')?.addEventListener('click',()=>openDockSheet({kind:'cancel'}));
}
// La línea de estado y el chip de la cabecera.
export const refitStatus=(c)=>c.back?`Cancelando · vuelta ${hullPrep(c.from,'a')}`:`${inHangar()?'Hangar':'Muelle orbital'} · ${HULLS[c.from].name} → ${HULLS[c.to].name}`;
export const refitChip=(c)=>c.back?`Vuelta ${hullPrep(c.from,'a')}`:inHangar()?'Hangar':'Muelle orbital';

/* ---------- hojas: montar y cancelar (#dockSheet) ---------- */
let sheet=null;   // {kind:'mount', id} | {kind:'cancel'}
function openDockSheet(s){
  sheet=s; paintDockSheet();
  document.getElementById('dockSheet').classList.remove('hidden');
  document.querySelector('#dsBody [data-ds-go]')?.focus();
}
function closeDockSheet(){
  if(!sheet) return;
  sheet=null;
  document.getElementById('dockSheet').classList.add('hidden');
}
const row=(k,v,cls='text-slate-200')=>`<div class="flex justify-between gap-3"><span class="text-slate-400">${k}</span><span class="${cls} text-right">${v}</span></div>`;
// Repinta la hoja abierta (lo llama renderShip): el saldo, la hora y lo que lleva el cambio cambian.
export function paintDockSheet(){
  if(!sheet) return;
  const c=state.ship.contract, label=document.getElementById('dsLabel'), title=document.getElementById('dsTitle'), body=document.getElementById('dsBody');
  let html;
  if(sheet.kind==='mount'){
    const id=sheet.id, q=hullQuote(id), why=refitBlock(id,{voting:allianceVoting()});
    if(!q||why){ closeDockSheet(); return; }
    const matsAfter=matsTxt(Object.fromEntries(Object.entries(q.mats||{}).map(([k,n])=>[k,state.wallet[k]-n])));
    label.style.color=''; label.textContent=dockName();
    title.textContent=`Montar ${HULLS[id].the}`;
    html=`
      <div class="flex items-center justify-center gap-3.5 mt-4">${hullThumb(state.ship.hull,96)}${ARROW('#67e8f9')}${hullThumb(id,96)}</div>
      <div class="mono text-[13px] rounded-lg border border-slate-700 bg-slate-900 p-3 mt-4 space-y-2">
        ${row('Coste',costTxt(q),'text-amber-300')}${row('Saldo después',`${fmtN(state.wallet.mc-q.mc)} ¢${matsAfter?` · ${matsAfter}`:''}`)}
        ${row('Tiempo',dur(q.hours))}${hangarTxt()?row('Hangar',`−${Math.round(hangarCut()*100)} %`,'text-cyan-200'):''}${row('Listo',atTxt(Date.now()+q.hours*36e5))}
      </div>
      <p class="text-sm text-slate-300 leading-relaxed mt-4">Mientras la nave esté en ${dockTxt()} no podrás aceptar misiones, viajar ni mejorar módulos. El mercado${crewUnlocked()?' y los tripulantes siguen abiertos':' sigue abierto'}. Las tareas y los hábitos siguen dando ¢${crewUnlocked()?' y la tripulación sigue cobrando':''}.</p>
      <button type="button" data-ds-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">Montar · ${costTxt(q)}</button>
      <button type="button" data-ds-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>`;
  } else {
    if(!isRefit(c)||c.back){ closeDockSheet(); return; }
    const h=backHours(c), F=HULLS[c.from], T=HULLS[c.to], later=Math.round(HULL_REMOUNT_MC*yardMult());
    label.style.color='#fcd34d'; label.textContent='Cancelar el cambio';
    title.textContent=`¿Volver ${hullPrep(c.from,'a')}?`;
    html=`
      <div class="flex items-center justify-center gap-3.5 mt-4">${hullThumb(c.to,96)}${ARROW('#fcd34d')}${hullThumb(c.from,96)}</div>
      <div class="mono text-[13px] rounded-lg border border-slate-700 bg-slate-900 p-3 mt-4 space-y-2">
        ${row('Llevas',spanTxt(Date.now()-c.acceptedAt))}${row(`Vuelta ${hullPrep(c.from,'a')}`,spanTxt(h*36e5),'text-amber-300')}${row('Se devuelve','0 ¢')}
      </div>
      <p class="text-sm text-slate-300 leading-relaxed mt-4">Tardaremos ${spanTxt(h*36e5)} en volver a montar ${escapeHtml(F.the)}. No se devuelven los ¢: ${escapeHtml(T.the)} sigue en tu flota y podrás volver a montar ese casco más adelante por ${fmtN(later)} ¢ (${dur(hangarHours(REFIT_H.first))}).</p>
      <button type="button" data-ds-go class="w-full min-h-[48px] rounded-lg font-semibold mt-4 bg-amber-800 hover:bg-amber-700 text-white">Cancelar el cambio</button>
      <button type="button" data-ds-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Seguir con ${escapeHtml(T.the)}</button>`;
  }
  body.innerHTML=html;
  const s=sheet;
  body.querySelector('[data-ds-no]').onclick=closeDockSheet;
  body.querySelector('[data-ds-go]').onclick=()=>{ closeDockSheet(); if(s.kind==='mount') mountHull(s.id,allianceVoting()); else cancelHullChange(); };
}
export function init(){
  document.getElementById('dsClose').onclick=closeDockSheet;
  document.getElementById('dockSheet').addEventListener('click',e=>{ if(e.target.id==='dockSheet') closeDockSheet(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeDockSheet(); });
}
