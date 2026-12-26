/* La cantina (Starport) y la cocina de la nave (Spaceship › Tripulación): docs/plan-cantina.md.
 * Las reglas y lo que se cuenta están en core/cantina.js; aquí solo se pinta. */
import { ROLES } from '../config.js';
import { cantinaHere, cantinaOpen, galleyToday, galleyWhere, peopleToday, roundPrice, roundToday, sceneToday, signalAsk, signalSaid } from '../core/cantina.js';
import { askAboutSignal, goToGalley, orderDrink } from './actions.js';
import { btnCls } from './ship-view.js';
import { escapeHtml, fmtN, todayStr } from '../util.js';

// Segundas partes abiertas («¿Y qué pasó?»): solo de la vista, se cierran al cambiar de día.
let opened=new Set(), openedDay=null;

const face=(name)=>`<span class="w-10 h-10 shrink-0 rounded-lg grid place-items-center border border-slate-700 bg-slate-800 text-base font-bold text-slate-300" aria-hidden="true">${escapeHtml([...name][0])}</span>`;
const card=(name,job,body)=>`<li class="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
    <div class="flex items-center gap-3">${face(name)}
      <div class="min-w-0"><div class="font-semibold leading-tight break-words">${escapeHtml(name)}</div>${job?`<div class="mono text-[11px] text-slate-400 mt-0.5">${escapeHtml(job)}</div>`:''}</div>
    </div>${body}</li>`;
const says=(txt)=>`<p class="text-sm text-slate-200 leading-relaxed mt-3">${escapeHtml(txt)}</p>`;
const askBtn=(attr,txt)=>`<button type="button" ${attr} class="block mt-2 py-1.5 text-sm italic text-cyan-300 hover:text-cyan-200 underline underline-offset-2 text-left">${escapeHtml(txt)}</button>`;
const answer=(id,ask,txt)=>`<div data-answer="${id}" tabindex="-1" class="outline-none"><p class="text-sm italic text-slate-400 mt-3">${escapeHtml(ask)}</p>${says(txt)}</div>`;
function moreHtml(t){
  if(!t.more) return '';
  return opened.has(t.id)?answer(t.id,t.more.ask,t.more.text):askBtn(`data-more="${t.id}"`,t.more.ask);
}
// Preguntar por la señal, a uno de los dos y una vez al día (core/cantina.js, signalAsk).
function signalHtml(who,day){
  const said=signalSaid(day), ask=signalAsk(who,day);
  return said?.who===who?answer('signal',said.ask,said.text):ask?askBtn(`data-signal="${who}"`,ask):'';
}

export function renderCantina(){
  const el=document.getElementById('portPane-cantina');
  if(!cantinaOpen()){ el.innerHTML=''; return; }
  const day=todayStr(), c=cantinaHere(), r=roundToday(day);
  if(openedDay!==day){ openedDay=day; opened=new Set(); }
  const scene=`<p class="text-sm text-slate-300 leading-relaxed mb-4">${escapeHtml(sceneToday(day))}</p>`;
  if(!r){
    const {mc,free}=roundPrice();
    el.innerHTML=`${scene}<div class="sys-label mb-2">Hoy están</div>
      <ul class="grid sm:grid-cols-2 gap-3">${peopleToday(day).map(p=>card(p.name,p.job,'')).join('')}</ul>
      <button type="button" data-order class="${btnCls(true)} w-full sm:w-auto sm:px-5 mt-4">${free?'Hoy invita la casa':`Pedir ${escapeHtml(c.drink)} · ${mc?`${fmtN(mc)} ¢`:'gratis'}`}</button>`;
    el.querySelector('[data-order]').onclick=()=>{ orderDrink(); el.querySelector('[data-round]')?.focus(); };
    return;
  }
  el.innerHTML=`${scene}${r.freeTxt?`<p class="text-sm text-slate-300 leading-relaxed mb-4">${escapeHtml(r.freeTxt)}</p>`:''}
    <ul data-round tabindex="-1" aria-label="Lo que cuentan hoy" class="grid sm:grid-cols-2 gap-3 items-start outline-none">${r.told.map(t=>card(t.who.name,t.who.job,says(t.text)+moreHtml(t)+signalHtml(t.who.id,day))).join('')}</ul>`;
  el.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>{
    opened.add(b.dataset.more); renderCantina();
    el.querySelector(`[data-answer="${b.dataset.more}"]`)?.focus();
  });
  el.querySelectorAll('[data-signal]').forEach(b=>b.onclick=()=>{
    askAboutSignal(b.dataset.signal);
    el.querySelector('[data-answer="signal"]')?.focus();
  });
}

export function renderGalley(){
  const panel=document.getElementById('galleyPanel'), el=document.getElementById('galleyBody'), at=galleyWhere();
  panel.classList.toggle('hidden',!at);
  if(!at){ el.innerHTML=''; return; }
  const g=galleyToday();
  if(g){
    el.innerHTML=`<ul data-galley-said tabindex="-1" aria-label="Lo que se cuenta hoy en la cocina" class="outline-none">${card(g.name,g.role?ROLES[g.role].name:g.job,says(g.text))}</ul>`;
    return;
  }
  el.innerHTML=`<p class="text-sm text-slate-300 leading-relaxed">Hay luz en la cocina y se oye hablar a alguien.</p>
    <button type="button" data-galley class="${btnCls(true)} w-full sm:w-auto sm:px-5 mt-3">Pasarse por la cocina</button>`;
  el.querySelector('[data-galley]').onclick=()=>{ goToGalley(); el.querySelector('[data-galley-said]')?.focus(); };
}
