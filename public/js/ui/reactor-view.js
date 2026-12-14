/* Tarjeta del reactor en la pestaña Nave (docs/plan-reactor.md): el nombre del
 * reactor del casco, su estado, «Liberar todo» y la lista de lo pendiente. */
import { AREA_DOT, EFFORT_NAME, hasQuota, HULLS, MISSION_BY_ID } from '../config.js';
import { hasTrait } from '../core/missions.js';
import { entryPts, reactorOn, reactorPts, reactorState } from '../core/reactor.js';
import { areaName, state } from '../store.js';
import { releaseReactor, releaseReactorAll } from './actions.js';
import { wireConfirm } from './confirm.js';
import { addDays, escapeHtml, fmtDate, fmtN, todayStr } from '../util.js';

const num=(v)=>fmtN(+v||0,2);
const ptsTxt=(v)=>`${num(v)} ${v===1?'pt':'pts'}`;
const total=(v)=>{ const r=Math.round(v*10)/10; return `${fmtN(r,2)} ${r===1?'pt':'pts'}`; };   // los totales, con una décima
const KIND_TXT={task:'Tarea',acc:'Acción rápida',habit:'Hábito',free:'Hábito libre'};
const dayTxt=(k,t)=>k===t?'hoy':k===addDays(t,-1)?'ayer':fmtDate(k);
export const reactorName=()=>HULLS[state.ship.hull]?.reactor||'Reactor';

function row(e,t){
  // Solo los puntos que se pagarán, sin hablar del tramo (docs/plan-tramos-material.md).
  const pts=entryPts(e), area=e.areas[0];
  const meta=[dayTxt(e.key,t),KIND_TXT[e.kind]+(e.kind==='free'?` ×${e.n}`:''),EFFORT_NAME[e.diff],
    ...e.areas.map(a=>`<span style="color:${AREA_DOT[a]}">${escapeHtml(areaName(a))}</span>`)].filter(Boolean).join(' · ');
  return `<div class="rx-row">
    <span class="w-2 h-2 rounded-full shrink-0" style="background:${area?AREA_DOT[area]:'#475569'}" aria-hidden="true"></span>
    <div class="flex-1 min-w-0"><div class="text-sm text-slate-100 truncate">${escapeHtml(e.title||'Sin título')}</div><div class="mono text-[11px] text-slate-400 truncate">${meta}</div></div>
    <div class="text-right shrink-0"><div class="mono text-sm text-cyan-200">${ptsTxt(pts)}</div></div>
    <button type="button" class="rx-btn" data-rx="${escapeHtml(e.id)}" aria-label="Liberar ${escapeHtml(e.title||'')}">Liberar</button>
  </div>`;
}

export function renderReactor(){
  const box=document.getElementById('reactorPanel'); if(!box) return;
  const on=reactorOn(); box.classList.toggle('hidden',!on);
  if(!on){ box.innerHTML=''; return; }
  const L=[...state.ship.reactor].sort((a,b)=>a.at-b.at), t=todayStr(), pts=reactorPts(), st=reactorState(pts), c=state.ship.contract;
  box.style.borderColor=st.border; box.style.boxShadow=st.glow?'0 0 18px rgba(234,88,12,.35)':'';
  const n=L.length;
  // en la carrera del final de Aquerón, lo marcado antes de salir no mueve la barra (core/ship.js)
  const race=!!(c?.group&&MISSION_BY_ID[c.mid]?.ending), moves=race?L.filter(e=>e.key>=c.acceptedOn).reduce((a,e)=>a+entryPts(e),0):pts;
  const note=race?'En la carrera, lo marcado antes de salir paga, pero no mueve la barra.'
    :hasTrait(c,'rush')?'Contra reloj: cada cosa cuenta según el día en que la marcaste; lo de antes de aceptar la misión, lo mínimo.'
    :'Cuenta el día en que lo liberas. Mientras está aquí, la misión no avanza.';
  box.innerHTML=`
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="sys-label">Reactor</div>
        <h2 id="reactorName" class="text-lg font-bold mt-1">${escapeHtml(reactorName())}</h2>
        <div class="mono text-[12px] mt-0.5"><span style="color:${st.color}">● ${st.name}</span>${n?` <span class="text-slate-400">· ${n} ${n===1?'cosa':'cosas'} · ${total(pts)}</span>`:''}</div>
      </div>
      ${n?'<button type="button" id="rxAll" class="btn-primary text-sm font-semibold px-3 py-2 rounded-lg whitespace-nowrap min-h-[44px]">Liberar todo</button>':''}
    </div>
    ${n&&hasQuota(c)?`<div class="mono text-[11px] text-slate-400 mt-1">Liberar todo: <span class="text-cyan-300">+${total(moves)} a la misión</span> <span class="text-slate-500">(antes de Motores y rasgos)</span></div>`:''}
    ${n?`<div class="relative mt-2"><div id="rxList" class="rx-list">${L.map(e=>row(e,t)).join('')}</div>${n>3?'<div class="rx-fade" aria-hidden="true"></div>':''}</div>
    <p class="mono text-[11px] text-slate-400 mt-2">${note}</p>`
    :'<p class="text-sm text-slate-400 mt-3">Reactor vacío. Lo que marques en Commander se guarda aquí hasta que lo liberes.</p>'}`;
  // Liberar todo no se deshace y cuándo liberar es la gracia del reactor: pide un segundo toque con el total.
  const all=box.querySelector('#rxAll'); if(all) wireConfirm(all,`¿Liberar ${total(pts)}?`,releaseReactorAll,['ring-2','ring-amber-400'],false,4000);
  box.querySelectorAll('[data-rx]').forEach(b=>b.addEventListener('click',()=>releaseReactor(b.dataset.rx)));
  fitList();
}
// Se ven tres filas enteras y asoma la cuarta; con tres o menos, solo lo que ocupan.
function fitList(){
  const list=document.getElementById('rxList'); if(!list) return;
  const rows=list.children;
  if(rows.length<=3){ list.style.maxHeight=''; return; }
  const top=rows[0].offsetTop, r=rows[3];
  if(!r.offsetHeight) return;   // aún oculta: se calcula al volver a pintar
  list.style.maxHeight=`${r.offsetTop-top+Math.round(r.offsetHeight*0.45)}px`;
}
