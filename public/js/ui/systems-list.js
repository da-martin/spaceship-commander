/* Lista de sistemas del esquema de la nave (#shipSystems, la pinta ui/ship-view.js).
 * Empieza plegada: una sola fila, «Sistemas», con la barra del estado medio de los módulos
 * construidos y, si alguno pide reparación, la llave inglesa del color del que está peor. Al tocarla se despliega una fila por módulo, con su nivel y su estado, y
 * cada fila abre la ficha del módulo. Solo texto HTML, sin DOM ni partida, para poder
 * probarla con node --test (test/systems-list.test.js). */
import { MODS } from '../config.js';

export const condColor=(c)=>c>=70?'#10b981':c>=35?'#f59e0b':'#ef4444';
export const condBar=(c)=>c>=70?'bg-emerald-400':c>=35?'bg-amber-400':'bg-red-400';
// Llave inglesa: marca en el esquema los módulos dañados y va en el botón de reparar.
export const WRENCH='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>';
const condTone=(c)=>'border '+(c>=70?'border-emerald-700 bg-emerald-950/40 text-emerald-300':c>=35?'border-amber-600 bg-amber-950/40 text-amber-300':'border-red-700 bg-red-950/40 text-red-300');

export const SYS_ORDER=['bridge','engines','cargo','comms','quarters','spirit','social','craft','health'];

// Estado medio de los módulos construidos, en %, redondeado; null si no hay ninguno.
// Los que no tienen mejoras no cuentan: siempre están al 100 % y no dicen nada.
export function systemsHealth(mods){
  const conds=SYS_ORDER.filter(k=>mods[k]?.lv>0).map(k=>mods[k].cond);
  return conds.length?Math.round(conds.reduce((a,c)=>a+c,0)/conds.length):null;
}

// Los módulos construidos que piden reparación, del peor al mejor estado.
export const hurtSystems=(mods)=>SYS_ORDER.filter(k=>mods[k]?.lv>0&&mods[k].cond<100).sort((a,b)=>mods[a].cond-mods[b].cond);

// La barra de estado: la barra y su número se leen sin depender del color.
const condMeter=(c,w)=>`<span class="flex items-center gap-1.5 ${w} shrink-0" aria-hidden="true">
        <span class="flex-1 h-1.5 rounded-full bg-slate-700 overflow-hidden"><i class="block h-full rounded-full" style="width:${c}%;background:${condColor(c)}"></i></span>
        <span class="mono text-[11px] text-slate-400 w-6 text-right">${c}</span>
      </span>`;

function systemRow(k,x){
  const up=x.lv>0, hurt=up&&x.cond<100;
  const pips=[0,1,2,3,4].map(i=>`<i class="block w-2.5 h-1.5 rounded-sm ${i<x.lv?'bg-cyan-300':'bg-slate-700'}"></i>`).join('');
  const label=(up?`${MODS[k].name}, nivel ${x.lv} de 5, estado ${x.cond} por ciento${hurt?', necesita reparación':''}`:`${MODS[k].name}, sin mejoras`)+'. Abrir ficha';
  return `<button type="button" data-slot="${k}" aria-label="${label}" class="flex items-center gap-2.5 pl-2.5 pr-1.5 py-1.5 min-h-[44px] rounded-lg border border-[#1f2a3d] bg-[#0f1729] hover:border-cyan-700 text-left">
      <span class="flex-1 min-w-0 text-sm truncate ${up?'text-slate-100':'text-slate-400'}">${MODS[k].name}</span>
      <span class="flex gap-0.5 shrink-0" aria-hidden="true">${pips}</span>
      ${up?condMeter(x.cond,'w-[86px]'):`<span class="mono text-[11px] text-slate-400 w-[86px] shrink-0 text-right" aria-hidden="true">sin mejoras</span>`}
      <span class="w-7 h-7 shrink-0 grid place-items-center rounded-md ${hurt?condTone(x.cond):'text-slate-500'}" aria-hidden="true">${hurt?WRENCH:'<span class="mono text-sm">›</span>'}</span>
    </button>`;
}

// `mods`: los módulos de la nave ({lv, cond} por módulo). `open`: si la lista está desplegada.
export function shipSystems(mods,open=false){
  const avg=systemsHealth(mods), hurt=hurtSystems(mods), worst=hurt[0];
  // Plegada, la media puede esconder un módulo muy dañado: la llave inglesa lleva el color
  // del que está peor, y la etiqueta dice cuántos piden reparación y cuál es.
  const fix=worst?(hurt.length===1?`${MODS[worst].name} necesita reparación, al ${mods[worst].cond} por ciento`
    :`${hurt.length} necesitan reparación; el peor, ${MODS[worst].name}, al ${mods[worst].cond} por ciento`)+'. ':'';
  const label=`Sistemas: ${avg===null?'sin mejoras':`estado medio ${avg} por ciento`}. ${fix}${open?'Ocultar':'Ver'} cada sistema`;
  const head=`<button type="button" data-sys-toggle aria-expanded="${open}" aria-controls="shipSysList" aria-label="${label}" class="w-full flex items-center gap-2.5 pl-2.5 pr-1.5 py-1.5 min-h-[44px] rounded-lg border ${open?'border-cyan-800':'border-[#1f2a3d]'} bg-[#0f1729] hover:border-cyan-700 text-left">
      <span class="mono text-[11px] tracking-[.18em] text-slate-300 shrink-0">SISTEMAS</span>
      ${avg===null?'<span class="flex-1 mono text-[11px] text-slate-400 text-right" aria-hidden="true">sin mejoras</span>':condMeter(avg,'flex-1 min-w-0')}
      ${worst?`<span data-sys-worst="${worst}" class="w-7 h-7 shrink-0 grid place-items-center rounded-md ${condTone(mods[worst].cond)}" aria-hidden="true">${WRENCH}</span>`:''}
      <span class="w-7 h-7 shrink-0 grid place-items-center text-slate-400" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="transition-transform ${open?'rotate-180':''}"><path d="M6 9l6 6 6-6"/></svg></span>
    </button>`;
  return head+`<div id="shipSysList" class="flex flex-col gap-1.5 mt-1.5${open?'':' hidden'}">${open?SYS_ORDER.map(k=>systemRow(k,mods[k])).join(''):''}</div>`;
}
