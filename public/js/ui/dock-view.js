/* La pestaña Muelle del Sistema Madre (docs/plan-naves.md, fase 3): los cascos
 * que tienes y los que puedes conseguir, la hoja para montar uno, el panel de
 * la nave en el muelle orbital y la hoja para cancelar el cambio.
 *
 * Se ve con HULLS_ON o, para probarla antes, con localStorage
 * 'spaceship-commander:hulls' = '1'. */
import { HULL_REMOUNT_MC, HULLS, HULLS_ON, REFIT_H, TRAVEL_ON } from '../config.js';
import { crewUnlocked } from '../core/crew.js';
import { hullLock, hullQuote, ownsHull, refitBlock, specTxt, woreHull } from '../core/hulls.js';
import { backHours, hullPrep, isRefit, spanTxt } from '../core/refit.js';
import { yardMult } from '../core/shipyard.js';
import { state } from '../store.js';
import { HOME, sysOf, sysPrep } from '../systems.js';
import { ally } from '../sync/alliance.js';
import { escapeHtml } from '../util.js';
import { cancelHullChange, mountHull } from './actions.js';
import { atTxt, leftTone, missionEndTxt, missionLeftTxt } from './ship-view.js';

const PREVIEW='spaceship-commander:hulls';
export const hullsOn=()=>{ if(HULLS_ON) return true; try{ return localStorage.getItem(PREVIEW)==='1'; }catch{ return false; } };
// La pestaña solo existe en el Sistema Madre.
export const dockOn=()=>hullsOn()&&state.ship.system===HOME;
// Un viaje o un capítulo de la alianza en votación: no se empieza ningún cambio.
export const allianceVoting=()=>TRAVEL_ON&&!!ally.data?.alliance?.trip;

const dur=(h)=>h%24?`${h} h`:h===24?'1 día':`${h/24} días`;
const ORDER=Object.keys(HULLS);

/* ---------- miniaturas ---------- */
// Siluetas sencillas de los bocetos del lienzo «Diseños de nave». Bloqueado: en sombra.
const SIL={
  faro:`<g transform="translate(150 150) scale(1.22) translate(-150 -144)">
    <path d="M104 206 L90 214 L90 246 L104 252 Z M196 206 L210 214 L210 246 L196 252 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M116 110 L83 122 L83 144 L116 138 Z M184 110 L217 122 L217 144 L184 138 Z M117 166 L84 178 L84 200 L117 194 Z M183 166 L216 178 L216 200 L183 194 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 92 L176 92 M116 162 L184 162 M110 214 L190 214" stroke="L" stroke-width="3"/>
    <path d="M138 62 L162 62 L168 88 L132 88 Z" fill="G" fill-opacity=".35"/></g>`,
  halcon:`<path d="M90 252 L90 214 L104 206 L104 262 Z M210 252 L210 214 L196 206 L196 262 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 26 L168 78 L180 146 L268 236 M150 26 L132 78 L120 146 L32 236 M128 70 L172 70 M116 140 L184 140" fill="none" stroke="L" stroke-width="3"/>
    <path d="M138 62 L162 62 L168 88 L132 88 Z" fill="G" fill-opacity=".35"/>`,
  sombra:`<path d="M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 10 L226 228 M150 10 L74 228 M110 112 L190 112 M74 228 L226 228" fill="none" stroke="L" stroke-width="3"/>
    <path d="M150 56 L164 88 L136 88 Z" fill="G" fill-opacity=".35"/>`,
  halo:`<circle cx="150" cy="138" r="70" fill="none" stroke="F" stroke-width="18"/>
    <circle cx="150" cy="138" r="80" fill="none" stroke="S" stroke-width="5"/>
    <circle cx="150" cy="138" r="60" fill="none" stroke="L" stroke-width="3"/>
    <path d="M150 24 L166 64 L168 212 L132 212 L134 64 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 204 L176 204 L202 226 L202 262 L180 274 L120 274 L98 262 L98 226 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M141 50 L159 50 L163 86 L137 86 Z" fill="G" fill-opacity=".35"/>`,
  bastion:`<g transform="translate(15 6) scale(.9)">
    <path d="M122 30 L110 4 L116 2 L134 24 Z M178 30 L190 4 L184 2 L166 24 Z" fill="F" stroke="S" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M88 88 L212 88 M84 150 L216 150 M84 210 L216 210" fill="none" stroke="L" stroke-width="3"/>
    <circle cx="150" cy="66" r="14" fill="G" fill-opacity=".35"/></g>`,
  tridente:`<rect x="70" y="148" width="160" height="24" rx="4" fill="F" stroke="S" stroke-width="4"/>
    <path d="M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 16 L176 64 L186 250 L114 250 L124 64 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 96 L176 96 M117 214 L183 214" fill="none" stroke="L" stroke-width="3"/>
    <path d="M136 56 L164 56 L170 88 L130 88 Z" fill="G" fill-opacity=".35"/>`,
  arca:`<g fill="F" stroke="S" stroke-width="4"><rect x="72" y="100" width="22" height="58" rx="11"/><rect x="206" y="100" width="22" height="58" rx="11"/><rect x="46" y="176" width="22" height="66" rx="11"/><rect x="232" y="176" width="22" height="66" rx="11"/></g>
    <path d="M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M128 90 L172 90 M102 160 L198 160 M76 236 L224 236" fill="none" stroke="L" stroke-width="3"/>
    <path d="M138 50 L162 50 L166 84 L134 84 Z" fill="G" fill-opacity=".35"/>`,
};
const COLORS={on:{F:'#16243b',S:'#4fd0e8',L:'#2a4c68',G:'#9fe7f5'},off:{F:'#0d1424',S:'#334155',L:'#1e293b',G:'#1e293b'}};
export function hullThumb(id,size=64,locked=false){
  const c=COLORS[locked?'off':'on'];
  const art=SIL[id].replace(/"([FSLG])"/g,(_,k)=>`"${c[k]}"`);
  return `<span class="inline-grid place-items-center shrink-0 rounded-[10px] bg-[#0a0f1a] overflow-hidden" style="width:${size}px;height:${size}px"><svg viewBox="0 0 300 300" width="${size}" height="${size}" aria-hidden="true">${art}</svg></span>`;
}
const ARROW=(color)=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const LOCK='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="shrink-0 mt-px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

/* ---------- la pestaña ---------- */
// La especialidad, debajo del nombre (docs/plan-naves.md, fase 6).
const spec=(id,dim=false)=>`<span class="mono text-[11px] ${dim?'text-slate-400':'text-slate-300'}">${escapeHtml(specTxt(id))}</span>`;
const priceTxt=(q)=>`${q.mc} ¢ · ${dur(q.hours)}`;
const lockTxt=(l)=>l.kind==='rank'?`Llega a ${l.rank} · te faltan ${l.need} méritos`:`Acaba la historia ${sysPrep(sysOf(l.system),'de')}`;
// El botón de montar, o lo que lo sustituye: «Faltan 580 ¢» o, con una votación abierta, desactivado.
function mountBtn(id,wide){
  const why=refitBlock(id,{voting:allianceVoting()}), q=hullQuote(id);
  if(why==='funds') return `<span class="mono text-[11px] text-slate-400 text-center ${wide?'py-2':'w-20'}">Faltan ${q.mc-state.wallet.mc} ¢</span>`;
  return `<button type="button" data-mount="${id}" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-semibold ${wide?'w-full':''}" ${why?'disabled':''} aria-label="Montar ${escapeHtml(HULLS[id].the)}">Montar</button>`;
}
function fleetCard(id){
  const H=HULLS[id], cur=id===state.ship.hull;
  if(cur) return `<li class="rounded-xl border border-emerald-700 bg-slate-900 p-2.5 flex flex-col gap-1.5">
      <span class="flex justify-center">${hullThumb(id,96)}</span>
      <span class="flex items-center gap-1.5"><span class="font-semibold">${H.name}</span><span class="ml-auto mono text-[10px] px-1.5 py-0.5 rounded border border-emerald-700 text-emerald-300">EN USO</span></span>
      <span class="mono text-[11px] text-slate-400">${id==='faro'?'De serie':'El casco que llevas'}</span>
      ${spec(id)}
    </li>`;
  const q=hullQuote(id);
  return `<li class="rounded-xl border border-slate-700 bg-slate-900 p-2.5 flex flex-col gap-1.5">
      <span class="flex justify-center">${hullThumb(id,96)}</span>
      <span class="font-semibold">${H.name}</span>
      ${spec(id)}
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
        ${spec(id,true)}
        <span class="flex gap-1.5 items-start mono text-[11px] leading-snug text-slate-300">${LOCK}<span>${escapeHtml(lockTxt(l))}</span></span>
        <span class="mono text-xs text-slate-400">${H.mc} ¢ · ${dur(REFIT_H.first)}</span>
      </span>
    </li>`;
  const from=H.unlock.story?` · historia ${sysPrep(sysOf(H.unlock.story),'de')}`:'';
  return `<li class="flex items-center gap-3 p-2.5 rounded-xl border border-slate-700 bg-slate-900">
      ${hullThumb(id,64)}
      <span class="flex-1 min-w-0 flex flex-col gap-0.5">
        <span class="font-semibold">${H.name}</span>
        ${spec(id)}
        <span class="mono text-[11px] text-cyan-200">Desbloqueado${escapeHtml(from)}</span>
        <span class="mono text-xs text-amber-300">${priceTxt(hullQuote(id))}</span>
      </span>
      ${mountBtn(id,false)}
    </li>`;
}
export function renderDock(){
  const el=document.getElementById('dockPane'); if(!el) return;
  const owned=ORDER.filter(ownsHull), rest=ORDER.filter(id=>!ownsHull(id));
  const byRank=rest.filter(id=>HULLS[id].unlock.rank), byStory=rest.filter(id=>HULLS[id].unlock.story);
  const group=(t,ids)=>ids.length?`<div class="mono text-xs text-slate-400 mt-3 mb-2">${t}</div><ul class="grid lg:grid-cols-2 gap-2">${ids.map(getRow).join('')}</ul>`:'';
  el.innerHTML=`
    <p class="mono text-[13px] text-slate-400 mb-3 leading-relaxed">Cambia el casco de tu nave. Los módulos y la tripulación se quedan como están. El cambio se hace en el muelle orbital y tarda un día, o medio si vuelves a un casco que ya has llevado.</p>
    ${allianceVoting()?'<p class="text-sm text-amber-200 border border-amber-700/70 bg-amber-950/30 rounded-lg p-3 mb-3">Hay un viaje de la alianza en votación. Podrás cambiar de casco cuando se decida.</p>':''}
    <div class="rounded-xl border border-slate-700 bg-slate-900 p-3 mb-4">
      <div class="flex items-baseline justify-between"><span class="text-sm font-semibold">Colección de cascos</span><span class="mono text-xs text-cyan-200">${owned.length} de ${ORDER.length}</span></div>
      <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2" role="progressbar" aria-label="Colección de cascos" aria-valuenow="${owned.length}" aria-valuemin="0" aria-valuemax="${ORDER.length}"><div class="h-full rounded-full bg-cyan-400" style="width:${Math.round(owned.length/ORDER.length*100)}%"></div></div>
      <div class="mono text-xs text-slate-400 mt-2">Saldo <span class="text-amber-300">¢ ${state.wallet.mc}</span></div>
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
    <h2 class="text-lg font-bold mt-1">${back?`Volviendo ${escapeHtml(hullPrep(c.from,'a'))}`:'En el muelle orbital'}</h2>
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
    <p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-4">Mientras la nave esté en el muelle orbital no hay tablón, mercado ni astillero, y no puedes aceptar misiones ni viajar. Las tareas y los hábitos pagan como siempre${crewUnlocked()?', y la tripulación sigue cobrando su sueldo':''}.</p>`;
  el.querySelector('[data-refit-cancel]')?.addEventListener('click',()=>openDockSheet({kind:'cancel'}));
}
// La línea de estado y el chip de la cabecera.
export const refitStatus=(c)=>c.back?`Cancelando · vuelta ${hullPrep(c.from,'a')}`:`Muelle orbital · ${HULLS[c.from].name} → ${HULLS[c.to].name}`;
export const refitChip=(c)=>c.back?`Vuelta ${hullPrep(c.from,'a')}`:'Muelle orbital';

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
    label.style.color=''; label.textContent='Muelle orbital';
    title.textContent=`Montar ${HULLS[id].the}`;
    html=`
      <div class="flex items-center justify-center gap-3.5 mt-4">${hullThumb(state.ship.hull,96)}${ARROW('#67e8f9')}${hullThumb(id,96)}</div>
      <div class="mono text-[13px] rounded-lg border border-slate-700 bg-slate-900 p-3 mt-4 space-y-2">
        ${row('Coste',`${q.mc} ¢`,'text-amber-300')}${row('Saldo después',`${state.wallet.mc-q.mc} ¢`)}
        ${row('Tiempo',dur(q.hours))}${row('Listo',atTxt(Date.now()+q.hours*36e5))}
      </div>
      <p class="text-sm text-slate-300 leading-relaxed mt-4">Mientras la nave esté en el muelle orbital no podrás aceptar misiones ni viajar. Las tareas y los hábitos siguen dando ¢${crewUnlocked()?' y la tripulación sigue cobrando':''}.</p>
      <button type="button" data-ds-go class="btn-primary w-full min-h-[48px] rounded-lg font-semibold mt-4">Montar · ${q.mc} ¢</button>
      <button type="button" data-ds-no class="w-full min-h-[44px] rounded-lg border border-slate-700 text-slate-300 hover:text-white mt-2">Ahora no</button>`;
  } else {
    if(!isRefit(c)||c.back){ closeDockSheet(); return; }
    const h=backHours(c), F=HULLS[c.from], T=HULLS[c.to], later=Math.round(HULL_REMOUNT_MC*yardMult());
    label.style.color='#fcd34d'; label.textContent='Cancelar el cambio';
    title.textContent=`¿Volver ${hullPrep(c.from,'a')}?`;
    html=`
      <div class="flex items-center justify-center gap-3.5 mt-4">${hullThumb(c.to,96)}${ARROW('#fcd34d')}${hullThumb(c.from,96)}</div>
      <div class="mono text-[13px] rounded-lg border border-slate-700 bg-slate-900 p-3 mt-4 space-y-2">
        ${row('Llevas',spanTxt(Date.now()-c.acceptedAt))}${row(`Vuelta ${hullPrep(c.from,'a')}`,`${h} h`,'text-amber-300')}${row('Se devuelve','0 ¢')}
      </div>
      <p class="text-sm text-slate-300 leading-relaxed mt-4">Tardaremos ${h} h en volver a montar ${escapeHtml(F.the)}. No se devuelven los ¢: ${escapeHtml(T.the)} sigue en tu flota y podrás volver a montar ese casco más adelante por ${later} ¢ (${dur(REFIT_H.first)}).</p>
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
