/* Vista Starport (docs/plan-starport.md): el puerto del sistema en el que está la
 * nave. Cuatro pestañas: Astillero (los módulos y, en el Sistema Madre, los cascos),
 * Mercado, Tripulantes y Cantina (donde la haya: core/cantina.js). La nave, el tablón y la misión en curso siguen en Spaceship.
 *
 * Fuera de puerto (en misión o en un salto) y en Aquerón, que no tiene puerto, la
 * vista enseña un aviso. Cambiando de casco el puerto sigue abierto (portOpen):
 * hay mercado y tripulantes, pero el astillero espera a que termine el cambio. */
import { AREA_COLORS, MATS, MODS, RES } from '../config.js';
import { cantinaHere } from '../core/cantina.js';
import { hangarAway } from '../core/flagship.js';
import { inPort, portClosed } from '../core/missions.js';
import { dockTxt, refitting } from '../core/refit.js';
import { herePrep, mod } from '../core/ship.js';
import { buyPrice, canAfford, fmtCost, modCost, onSale, priceHistory, priceOf, priceStats, sellOf, yardClosed } from '../core/shipyard.js';
import { areaName, state } from '../store.js';
import { buildMod, buyMat, sellMat } from './actions.js';
import { renderCantina } from './cantina-view.js';
import { renderCands } from './crew-view.js';
import { dockOn, hullsOn, paintDockSheet, renderDock } from './dock-view.js';
import { setMode, uiMode } from './mode.js';
import { btnCls, condBar, effNow, walletHtml } from './ship-view.js';
import { tabKey } from './tabkeys.js';
import { addDays, escapeHtml, fmtN, todayStr } from '../util.js';

/* ---------- pestañas: se recuerda la última abierta ---------- */
export const PORTKEY='spaceship-commander:porttab';
export const PORT_TABS=['yard','market','crew','cantina'];
// Las de este puerto: sin cantina en el sistema, no sale su pestaña (y si era la abierta, el Astillero).
const tabsHere=()=>PORT_TABS.filter(t=>t!=='cantina'||cantinaHere());
// La pestaña guardada; si no hay, la que se usaba en el panel del Sistema Madre de antes
// (el Muelle ahora vive dentro del Astillero).
export function savedTab(get){
  const t=get(PORTKEY); if(PORT_TABS.includes(t)) return t;
  const old=get('spaceship-commander:home');
  return old==='dock'?'yard':PORT_TABS.includes(old)?old:'yard';
}
let portTab=(()=>{ try{ return savedTab(k=>localStorage.getItem(k)); }catch{ return 'yard'; } })();
function showTab(t){
  portTab=t; try{ localStorage.setItem(PORTKEY,t); }catch{}
  renderStarport();
}
// Abre Starport en una pestaña y, si se pide, lleva a un elemento (la tarjeta de un módulo).
export function openStarport(t='yard',focusId=null){
  if(PORT_TABS.includes(t)){ portTab=t; try{ localStorage.setItem(PORTKEY,t); }catch{} }
  if(uiMode==='starport') renderStarport(); else setMode('starport');
  if(focusId) document.getElementById(focusId)?.scrollIntoView({behavior:'smooth',block:'center'});
}

/* ---------- puerto cerrado (core/missions.js, portClosed) ---------- */
const CLOSED_TXT={
  away:'Estás fuera del puerto. Vuelve a puerto para usar el astillero, el mercado y los tripulantes.',
  noport:'Aquí no hay puerto. Viaja a otro sistema con puerto para usar el astillero, el mercado y los tripulantes.',
  hangar:'Aquí no hay puerto, pero el hangar de la nave insignia está abierto: puedes cambiar de casco. El mercado y los tripulantes siguen cerrados.',
};
// Sin puerto pero con el Hangar de la nave insignia (Aquerón): Starport enseña solo los cascos.
const hangarOnly=()=>portClosed()==='noport'&&hullsOn()&&hangarAway()&&(!state.ship.contract||refitting());

/* ---------- mercado: historial de precios ---------- */
// Días que enseña el gráfico; cada uno lo elige para sí (no va en la partida).
const MRANGEKEY='spaceship-commander:mrange', MRANGES=[7,14,30];
let mRange=14;
try{ const v=+localStorage.getItem(MRANGEKEY); if(MRANGES.includes(v)) mRange=v; }catch{}
const PRICE_TAG={low:['barato hoy','text-emerald-300 bg-emerald-950/60'],mid:['precio normal','text-slate-300 bg-slate-800'],high:['caro hoy','text-orange-300 bg-orange-950/60']};
// Línea de los precios con su área, la media discontinua, mín y máx marcados y hoy, más grande.
function sparkline(h,color){
  const W=300,H=64,P=6, min=Math.min(...h), max=Math.max(...h), avg=h.reduce((a,b)=>a+b,0)/h.length;
  const y=(v)=>(P+(max===min?0.5:(max-v)/(max-min))*(H-2*P)).toFixed(1), x=(i)=>(i*W/(h.length-1)).toFixed(1);
  const pts=h.map((v,i)=>x(i)+','+y(v)).join(' '), iMin=h.lastIndexOf(min), iMax=h.lastIndexOf(max);
  const dot=(i,v)=>`<circle cx="${x(i)}" cy="${y(v)}" r="2.5" fill="#0a0f1a" stroke="#94a3b8" stroke-width="1.25"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" aria-hidden="true" style="display:block;overflow:visible">
    <line x1="0" x2="${W}" y1="${y(avg)}" y2="${y(avg)}" stroke="#334155" stroke-dasharray="3 4"/>
    <polygon points="0,${H} ${pts} ${W},${H}" fill="${color}" fill-opacity="0.12"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>
    ${dot(iMin,min)}${dot(iMax,max)}
    <circle cx="${W}" cy="${y(h[h.length-1])}" r="4" fill="${color}" stroke="#0a0f1a" stroke-width="2"/></svg>`;
}
function paintMarketRange(){
  const g=document.getElementById('marketRange');
  g.innerHTML=MRANGES.map(d=>`<button type="button" data-days="${d}" aria-pressed="${d===mRange}" class="mono h-9 rounded-md text-xs ${d===mRange?'bg-cyan-700 text-white font-semibold':'text-slate-300 hover:text-white'}">${d} días</button>`).join('');
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ mRange=+b.dataset.days; try{ localStorage.setItem(MRANGEKEY,String(mRange)); }catch{} renderStarport(); });
}
// un material que no se compra ni se vende en este sistema
function offSale(k,w){
  const r=RES[k], el=document.createElement('div');
  el.className='rounded-xl border border-dashed border-slate-700 bg-slate-900/70 p-3';
  el.innerHTML=`
    <div class="flex items-center gap-2">
      <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${r.chip}">${r.sym} ${r.name}</span>
      <span class="mono text-[11px] text-slate-400 ml-auto">tienes ${w[k]}</span>
    </div>
    <div class="text-sm text-slate-400 mt-2">No se comercia ${herePrep('en')}</div>`;
  return el;
}
function renderMarket(){
  const w=state.wallet, mk=document.getElementById('marketList'); mk.innerHTML='';
  const y=addDays(todayStr(),-1);
  paintMarketRange();
  for(const k of MATS){
    if(!onSale(k)){ mk.appendChild(offSale(k,w)); continue; }
    const r=RES[k], p0=priceOf(k), p=buyPrice(k), py=priceOf(k,y), sp=sellOf(k), can=w.mc>=p;
    const h=priceHistory(k,mRange+1), st=priceStats(h), [tagTxt,tagCls]=PRICE_TAG[st.tag];
    const el=document.createElement('div');
    el.className='rounded-xl border border-slate-700 bg-slate-900/70 p-3';
    el.innerHTML=`
      <div class="flex items-center gap-2">
        <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${r.chip}">${r.sym} ${r.name}</span>
        <span class="mono text-[11px] text-slate-400 ml-auto">tienes ${w[k]}</span>
      </div>
      <div class="flex items-baseline gap-1.5 mt-1.5"><span class="text-xl font-bold">${fmtN(p)} ¢</span>${p!==p0?`<span class="mono text-xs text-slate-400">base ${fmtN(p0)} ¢</span>`:''}<span class="mono text-xs ${p0>py?'text-red-300':p0<py?'text-emerald-300':'text-slate-400'}">${p0>py?'▲':p0<py?'▼':'='}</span><span class="mono text-[11px] ml-auto px-1.5 py-0.5 rounded-full ${tagCls}">${tagTxt}</span></div>
      <div class="mono text-[11px] text-slate-400">ayer ${fmtN(py)} ¢ · venta ${fmtN(sp)} ¢ · base hoy ${fmtN(p0)} ¢</div>
      <div class="mono text-[11px] text-slate-500">El precio sube al comprar y baja al vender</div>
      <figure class="mt-2.5 rounded-lg border border-slate-800 bg-[#0a0f1a] px-2 pt-2 pb-1.5" role="img" aria-label="${r.name}: ${fmtN(p0)} ¢ hoy; en los últimos ${mRange} días, entre ${st.min} y ${fmtN(st.max)} ¢, media ${fmtN(st.avg)} ¢">
        ${sparkline(h,r.hex)}
        <figcaption class="mono text-[11px] text-slate-400 flex justify-between mt-1" aria-hidden="true"><span>hace ${mRange} días</span><span>hoy</span></figcaption>
      </figure>
      <div class="mono text-[11px] text-slate-300 flex justify-between mt-1.5"><span>mín ${fmtN(st.min)} ¢</span><span>media ${fmtN(st.avg)} ¢</span><span>máx ${fmtN(st.max)} ¢</span></div>
      <div class="grid grid-cols-2 gap-1.5 mt-2">
        <button data-act="b1" class="${btnCls(can)} px-1" ${can?'':'disabled'}>Comprar</button>
        <button data-act="s1" class="px-1 py-2 rounded-lg text-sm font-semibold ${w[k]>=1?'bg-slate-800 border border-slate-600 hover:border-amber-500':'bg-slate-800 text-slate-400 cursor-not-allowed'}" ${w[k]>=1?'':'disabled'}>Vender</button>
      </div>`;
    el.querySelector('[data-act="b1"]').onclick=()=>buyMat(k,1);
    el.querySelector('[data-act="s1"]').onclick=()=>sellMat(k);
    mk.appendChild(el);
  }
}

/* ---------- astillero: módulos y cascos ---------- */
function renderYard(){
  const only=hangarOnly(), refit=refitting(), open=inPort()||(only&&!state.ship.contract);   // cambiando de casco el astillero espera
  document.getElementById('yardMods').classList.toggle('hidden',only);
  document.getElementById('yardRefit').classList.toggle('hidden',!refit);
  if(refit) document.getElementById('yardRefitTxt').textContent=`La nave está en ${dockTxt()} cambiando de casco. Los módulos y los cascos vuelven cuando termine. El mercado y los tripulantes siguen abiertos.`;
  const ml=document.getElementById('modList'); ml.innerHTML='';
  for(const [k,def] of Object.entries(MODS)){
    const m=mod(k), up=m.lv>0, closed=yardClosed(k), cost=modCost(k), ok=open&&!closed&&cost&&canAfford(cost), effTxt=effNow(k);
    const el=document.createElement('div'); el.id='mod-'+k;
    el.className='rounded-xl border p-3 bg-slate-900/70 '+(!up?'border-slate-700':m.cond>=70?'border-emerald-800':m.cond>=35?'border-amber-700':'border-red-800');
    el.innerHTML=`
      <div class="flex items-center gap-2">
        <span class="font-semibold text-sm">${def.name}</span>
        <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${def.kind==='area'?AREA_COLORS[def.area]:'border-slate-600 text-slate-300'}">${def.kind==='area'?escapeHtml(areaName(def.area)):'GENERAL'}</span>
        <span class="mono text-[11px] ${m.lv>=5?'text-emerald-300':'text-slate-400'} ml-auto">${'●'.repeat(m.lv)}${'○'.repeat(5-m.lv)}</span>
      </div>
      <div class="mono text-[11px] text-slate-400 mt-1.5">${def.desc}${def.kind==='area'?' · opcional':''}</div>
      ${up?`<div class="flex items-center gap-2 mt-2">
        <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden"><div class="h-full ${condBar(m.cond)} rounded-full" style="width:${m.cond}%"></div></div>
        <span class="mono text-[11px] text-slate-300">${m.cond}%</span>
      </div>
      <div class="mono text-[11px] text-cyan-200 mt-1">Ahora: ${effTxt}</div>`:''}
      <div class="flex flex-col gap-1.5 mt-2.5">
        ${m.lv<5&&closed?`<button data-act="build" class="${btnCls(false)}" disabled>No se mejora ${herePrep('en')}</button>`
          :m.lv<5&&!open?`<button data-act="build" class="${btnCls(false)}" disabled>Al terminar el cambio de casco</button>`
          :`<button data-act="build" class="${m.lv>=5?'px-2 py-2 rounded-lg text-sm font-semibold bg-emerald-900/40 text-emerald-300 cursor-default':btnCls(ok)}" ${m.lv>=5||!ok?'disabled':''}>${m.lv>=5?'MAX':`Mejorar · ${fmtCost(cost)}`}</button>`}
      </div>`;
    if(m.lv<5&&ok) el.querySelector('[data-act="build"]').onclick=()=>buildMod(k);
    ml.appendChild(el);
  }
  // Los cascos: en el Sistema Madre o con el Hangar de la nave insignia, con los cascos encendidos y la nave fuera del muelle.
  const hulls=dockOn()&&open;
  document.getElementById('hullsBox').classList.toggle('hidden',!hulls);
  if(hulls) renderDock();
}

/* ---------- render ---------- */
export function renderStarport(){
  if(uiMode!=='starport') return;
  document.getElementById('portWallet').innerHTML=walletHtml();
  document.getElementById('portTitle').textContent='Puerto '+herePrep('de');
  const only=hangarOnly(), why=only?null:portClosed();
  document.getElementById('portShut').classList.toggle('hidden',!why&&!only);
  document.getElementById('portBody').classList.toggle('hidden',!!why);
  document.getElementById('portTabs').classList.toggle('hidden',only);
  paintDockSheet();   // la hoja de montar un casco se abre desde aquí
  if(only){
    document.getElementById('portTitle').textContent=herePrep('En');
    document.getElementById('portShutText').textContent=CLOSED_TXT.hangar;
    document.getElementById('portToShip').classList.add('hidden');
    document.querySelectorAll('#portBody [data-portpane]').forEach(p=>p.classList.toggle('hidden',p.dataset.portpane!=='yard'));
    renderYard();
    return;
  }
  document.getElementById('portToShip').classList.remove('hidden');
  if(why){
    document.getElementById('portTitle').textContent=why==='noport'?herePrep('En'):'Fuera del puerto';
    document.getElementById('portShutText').textContent=CLOSED_TXT[why];
    return;
  }
  const tabs=tabsHere(), tab=tabs.includes(portTab)?portTab:'yard', box=document.getElementById('portTabs');
  box.classList.toggle('grid-cols-2',tabs.length===4); box.classList.toggle('grid-cols-3',tabs.length===3);
  document.getElementById('portTab-cantina').classList.toggle('hidden',!tabs.includes('cantina'));
  document.querySelectorAll('#portTabs [data-porttab]').forEach(t=>{ const on=t.dataset.porttab===tab; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1; t.onclick=()=>showTab(t.dataset.porttab); });
  document.querySelectorAll('#portBody [data-portpane]').forEach(p=>p.classList.toggle('hidden',p.dataset.portpane!==tab));
  renderYard();
  renderMarket();
  renderCands();
  renderCantina();
}

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  // Las pestañas con el teclado (ui/tabkeys.js): solo la abierta se alcanza con el
  // tabulador; desde ella, las flechas, Inicio y Fin abren otra y le llevan el foco.
  const tabs=document.getElementById('portTabs');
  tabs.addEventListener('keydown',e=>{
    const t=e.target instanceof Element&&e.target.closest('[data-porttab]'); if(!t) return;
    const next=tabKey(t.dataset.porttab,e.key,tabsHere()); if(!next) return;
    e.preventDefault(); showTab(next);
    tabs.querySelector(`[data-porttab="${next}"]`)?.focus();
  });
  document.getElementById('portToShip').onclick=()=>setMode('ship');
  document.getElementById('yardRefitGo').onclick=()=>{ setMode('ship'); document.getElementById('homePanel')?.scrollIntoView({behavior:'smooth',block:'start'}); };
}
