/* La ventana de la Crónica (core/chronicle.js): la historia de cada sistema tal
 * como la has vivido, sin caducidad. Se abre desde el menú, desde la bitácora y
 * desde el panel de historia de la alianza. Solo lee: no guarda nada. */
import { MISSION_BY_ID } from '../config.js';
import { CLUES_NEEDED } from '../core/aqueron.js';
import { chronicleBook } from '../core/chronicle.js';
import { state } from '../store.js';
import { closeLog } from './log.js';
import { escapeHtml, fmtDate, listY, todayStr } from '../util.js';

const day=(at)=>at?fmtDate(todayStr(new Date(at))):'';
const para=(t,cls='text-slate-300')=>t?`<p class="text-[13px] ${cls} mt-1.5 leading-relaxed">${escapeHtml(t)}</p>`:'';
const quote=(t)=>t?`<p class="text-[13px] italic text-violet-200 mt-1.5 leading-relaxed">«${escapeHtml(t)}»</p>`:'';
const label=(t,cls='text-violet-300')=>`<span class="mono text-[11px] tracking-wider ${cls}">${t}</span>`;

// El capítulo que llevas ahora mismo, para no darlo por abandonado.
const current=(sys,n)=>{ const c=state.ship.contract; return !!c?.story&&c.chapter===n&&MISSION_BY_ID[c.mid]?.system===sys; };

function chapterHtml(sys,c){
  const tag=c.epilogue?'EPÍLOGO':c.finale?'CAPÍTULO FINAL':`CAPÍTULO ${c.n}`;
  const when=c.from&&c.to?`${day(c.from)} → ${day(c.to)}`:day(c.from)||day(c.to);
  const meta=[when,c.crew.length?'con '+listY(c.crew.map(escapeHtml)):'',c.fast?'a tiempo para la bonificación':'',
    c.done?'':current(sys.id,c.n)?'en curso':'sin terminar'].filter(Boolean).join(' · ');
  return `<article class="rounded-lg border ${c.done?'border-violet-800':'border-slate-800'} bg-slate-900/60 px-3 py-2.5 mt-2">
      <div class="flex flex-wrap items-baseline gap-2">${label(tag,c.finale||c.epilogue?'text-amber-300':'text-violet-300')}</div>
      <h4 class="text-sm text-slate-100 font-semibold mt-0.5">${escapeHtml(c.title)}</h4>
      ${meta?`<p class="mono text-[11px] text-slate-400 mt-0.5">${meta}</p>`:''}
      ${para(c.brief)}
      ${c.win?`<div class="border-t border-slate-800 mt-2.5 pt-1">${para(c.win,'text-slate-200')}</div>`:''}
    </article>`;
}

function systemHtml(s,open){
  const travel=s.travel.length?`<details class="mt-2">
        <summary class="cursor-pointer mono text-[11px] text-slate-400 hover:text-slate-200">El viaje (${s.travel.length===1?'1 día':s.travel.length+' días'})</summary>
        ${s.travel.map(t=>para(t,'text-slate-400')).join('')}
      </details>`:'';
  return `<details data-sys="${s.id}" class="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 mt-3"${open?' open':''}>
      <summary class="cursor-pointer flex flex-wrap items-baseline gap-x-2">
        <span class="text-base font-bold text-slate-100">${escapeHtml(s.name)}</span>
        <span class="mono text-[11px] text-slate-400 ml-auto">${s.at?'llegada: '+day(s.at):''}</span>
      </summary>
      ${quote(s.quote)}
      ${para(s.intro)}
      ${travel}
      ${s.chapters.map(c=>chapterHtml(s,c)).join('')}
    </details>`;
}

function signalHtml(sig,open){
  return `<details data-sys="aqueron" class="rounded-xl border border-cyan-900 bg-slate-950/40 px-3 py-2.5 mt-3"${open?' open':''}>
      <summary class="cursor-pointer flex flex-wrap items-baseline gap-x-2">
        <span class="text-base font-bold text-slate-100">La señal</span>
        <span class="mono text-[11px] text-slate-400 ml-auto">${sig.length} de ${CLUES_NEEDED} pistas</span>
      </summary>
      ${sig.map(e=>`<article class="rounded-lg border border-cyan-900 bg-slate-900/60 px-3 py-2.5 mt-2">
          <div class="flex items-baseline gap-2">${label('ETAPA '+e.n,'text-cyan-300')}<span class="mono text-[11px] text-slate-400 ml-auto">${day(e.at)}</span></div>
          <h4 class="text-sm text-slate-100 font-semibold mt-0.5">${escapeHtml(e.title)}</h4>
          ${quote(e.quote)}${para(e.story)}
        </article>`).join('')}
    </details>`;
}

// `sys`: el apartado que se abre (por defecto, el del sistema en el que estás).
export function openChronicle(sys=state.ship.system){
  const {systems,signal}=chronicleBook(), body=document.getElementById('chronicleBody');
  if(!systems.length&&!signal.length) body.innerHTML='<p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-3">Todavía no hay nada. Aquí quedarán la llegada a cada sistema, los capítulos de su historia y lo que descubráis por el camino, para releerlos cuando quieras.</p>';
  else {
    const first=systems.find(s=>s.id===sys), rest=systems.filter(s=>s!==first);
    const open=first?.id||(sys==='aqueron'?null:systems.at(-1)?.id);
    body.innerHTML=[first,...rest].filter(Boolean).map(s=>systemHtml(s,s.id===open)).join('')+(signal.length?signalHtml(signal,sys==='aqueron'):'');
  }
  const m=document.getElementById('chronicleModal');
  m.classList.remove('hidden'); m.scrollTop=0;
}
export const closeChronicle=()=>document.getElementById('chronicleModal').classList.add('hidden');

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  document.getElementById('miChronicle').onclick=()=>openChronicle();
  document.getElementById('chronicleClose').onclick=closeChronicle;
  document.getElementById('logToChronicle').onclick=()=>{ closeLog(); openChronicle(); };
  document.getElementById('chronicleModal').addEventListener('click',e=>{ if(e.target.id==='chronicleModal') closeChronicle(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeChronicle(); });
}
