/* La tarjeta de una misión del tablón (docs/plan-tablon-ligero.md). Plegada, lo que hace
 * falta para compararla con otras; al tocar la cabecera se abre y enseña la amenaza, qué
 * hace cada rasgo, los bonus de la paga y los botones. Solo texto HTML a partir de datos ya
 * calculados (offerData, en ui/ship-view.js): sin DOM ni partida, para poder probarla con
 * node --test (test/offer-card.test.js). */
import { DIFFS, TRAITS } from '../config.js';
import { escapeHtml } from '../util.js';

const CHIP='mono text-[11px] px-1.5 py-0.5 rounded border';
export const diffChip=(d)=>{ const D=DIFFS[d]||DIFFS.normal; return `<span class="${CHIP} ${D.chip}">${D.name.toUpperCase()}</span>`; };
// El ámbar avisa de lo adverso sin competir con el rojo de una amenaza. Igual en la misión en curso.
const TRAIT_TAG={good:'border-emerald-700 text-emerald-300',mid:'border-slate-600 text-slate-300',bad:'border-amber-700 text-amber-300',story:'border-violet-600 text-violet-300'};
export const traitTag=(kind)=>TRAIT_TAG[kind]||TRAIT_TAG.mid;
const traitChip=(k)=>`<span class="${CHIP} ${traitTag(TRAITS[k].kind)}">${TRAITS[k].name}</span>`;

/* `d`: {id, topic, diff, flavor, quota, pay, traits, expiry, today (caduca hoy), length
 * («corta · 3 tramos» o el plazo), threat (la línea de la amenaza, o ''), bonus (líneas de
 * los bonus), debt (con deuda del Anticipo no se zarpa), chapter y title (los capítulos de
 * partidas antiguas: ni caducan ni se descartan)}.
 * `open`: abierta. `drop`: «Descartar» espera el segundo toque. */
export function offerCard(d,{open=false,drop=false}={}){
  const traits=(d.traits||[]).filter(k=>TRAITS[k]);
  const body=!open?'':`<div id="offerBody-${escapeHtml(d.id)}" class="px-3 pb-3">
      <div class="border-t border-slate-800 pt-2 space-y-2">
        <div class="mono text-[11px] text-slate-400">Reúne ${d.quota} puntos de esfuerzo${d.length?` · ${d.length}`:''}</div>
        ${d.threat?`<div class="mono text-[11px] text-slate-400">${d.threat}</div>`:''}
        ${traits.map(k=>`<div>${traitChip(k)}<div class="mono text-[11px] text-slate-400 mt-1">${TRAITS[k].desc}</div></div>`).join('')}
        ${(d.bonus||[]).map(t=>`<div class="mono text-[11px] text-emerald-300">${escapeHtml(t)}</div>`).join('')}
      </div>
      <div class="flex flex-wrap items-center gap-2 mt-3">
        ${d.chapter?'':`<button type="button" data-drop="${escapeHtml(d.id)}" class="px-3 py-2 rounded-lg text-sm border ${drop?'border-red-700 text-red-300':'border-slate-800 text-slate-400 hover:text-red-300'}">${drop?'¿Seguro? Descartar':'Descartar'}</button>`}
        ${d.debt?'<button type="button" disabled class="ml-auto px-3 py-2 rounded-lg text-sm font-semibold bg-slate-800 text-slate-500 cursor-not-allowed">Deuda pendiente</button>'
          :`<button type="button" data-offer="${escapeHtml(d.id)}" class="ml-auto px-3 py-2 rounded-lg text-sm font-semibold bg-cyan-700 hover:bg-cyan-600 text-white">Aceptar y zarpar</button>`}
      </div>
    </div>`;
  return `<div class="rounded-xl border ${d.chapter?'border-violet-700':open?'border-cyan-800':'border-slate-700'} bg-slate-900/70">
    <button type="button" data-offer-head="${escapeHtml(d.id)}" aria-expanded="${open}"${open?` aria-controls="offerBody-${escapeHtml(d.id)}"`:''} class="block w-full text-left p-3 rounded-xl">
      <span class="flex flex-wrap items-center gap-2">
        ${d.chapter?`<span class="${CHIP} border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${d.chapter}</span>`:`<span class="${CHIP} border-slate-600 text-slate-300">${escapeHtml(d.topic.toUpperCase())}</span>`}${diffChip(d.diff)}
        <span class="ml-auto flex items-center gap-2">${d.chapter?'':`<span class="mono text-[11px] ${d.today?'text-amber-300':'text-slate-400'}">${d.expiry}</span>`}<span class="text-slate-400 transition-transform${open?' rotate-90':''}" aria-hidden="true">▸</span></span>
      </span>
      ${d.title?`<span class="block text-sm font-semibold text-violet-100 mt-1.5">${escapeHtml(d.title)}</span>`:''}
      <span class="block text-sm font-medium mt-1.5">${d.flavor}</span>
      ${!open&&traits.length?`<span class="flex flex-wrap gap-1.5 mt-1.5">${traits.map(traitChip).join('')}</span>`:''}
      <span class="flex flex-wrap items-center gap-2 mt-1.5"><span class="mono text-[11px] text-slate-400">${d.quota} puntos</span><span class="mono text-xs text-amber-300 ml-auto">${d.pay}</span></span>
    </button>${body}
  </div>`;
}
