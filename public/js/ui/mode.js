/* Cambio de vista. Hay tres modos en la navegación: Commander (que incluye el
 * Protocolo Forster, 'focus'), Spaceship (con sus pestañas Nave, 'ship',
 * Tripulación, 'crew', Alianza, 'alliance', y VR Training, 'vr', si está
 * activada en Ajustes) y Starport, 'starport': el puerto del sistema
 * (astillero, mercado y tripulantes; ui/starport-view.js).
 * uiMode sigue siendo la vista concreta. */
import { pendingSignal } from '../core/beats.js';
import { on } from '../core/events.js';
import { pendingLeg } from '../core/route.js';
import { reactorBadge, reactorBadgeShown } from '../core/reactor.js';
import { paintFocusClock, requestFocusExit } from '../features/focus.js';
import { shipArrive } from '../features/log.js';
import { enterAlliance, renderAlliance } from './alliance-view.js';
import { pickBooksTab } from './crew-view.js';
import { gameView, state } from '../store.js';
import { render } from './commander.js';
import { view } from './view.js';
import { enterVR } from './vr-view.js';
import { applyWeeks, setWeeks } from './weeks.js';

/* ---------- mode toggle ---------- */
export const UIKEY = 'spaceship-commander:ui';
export let uiMode = 'commander';
// Pestaña de Spaceship a la que se vuelve al entrar en el modo.
const STABKEY = 'spaceship-commander:stab';
let shipTab = 'ship';
try{ const t=localStorage.getItem(STABKEY); if(t==='crew'||t==='alliance'||t==='vr'||t==='books') shipTab=t; }catch{}
export const SHIP_TABS = ['ship','crew','alliance','vr'];
const navMode = (m) => m==='starport' ? 'starport' : SHIP_TABS.includes(m) ? 'ship' : 'commander';
// En la parte del juego (store.js, gameView): ahí salen los informes y avisos de la bitácora.
export const inGame = (m=uiMode) => gameView(m);
// Cuántas cosas esperan en el reactor: en el botón de Spaceship (y en el de la barra
// inferior) y en la pestaña Nave, siempre que haya alguna. Con una señal esperando o un
// punto de ruta por elegir no se pinta en ningún sitio: el chip es lo primero. Solo con
// el reactor y su contador encendidos (Ajustes).
export function paintReactorCount(){
  const n=reactorBadge(), sig=!!pendingSignal()||!!pendingLeg();
  document.querySelectorAll('[data-reactor-count]').forEach(b=>{
    b.classList.toggle('hidden',!reactorBadgeShown(n,sig)); b.textContent=n>99?'99+':String(n);
  });
}
// Una señal por contestar (core/beats.js, pendingSignal): «Señal» parpadea en el botón Spaceship
// fuera de Spaceship y en la pestaña Nave desde las otras pestañas, hasta contestarla o perderla.
// Sin señal, un punto de ruta esperando carta (core/route.js, pendingLeg) usa el mismo chip, en
// cian y con el texto «Tramo»: si no eliges, el tramo va directo y no se pierde nada.
export function paintSignalAlert(){
  const sig=!!pendingSignal(), leg=!sig&&!!pendingLeg(), on=sig||leg, inShip=SHIP_TABS.includes(uiMode);
  document.querySelectorAll('[data-sigalert]').forEach(e=>{
    const tab=e.closest('#shipTabs');
    e.classList.toggle('hidden',!on||(tab?uiMode==='ship':inShip));
    e.classList.toggle('tramo',leg);
    const txt=sig?'Señal':'Tramo';
    if(e.textContent!==txt) e.textContent=txt;
    e.title=sig?'Una señal espera respuesta en la misión':'Un punto de ruta espera: elige el tramo';
  });
}
// La pestaña de VR Training solo existe con el ajuste activado.
export function paintVRTab(){ document.getElementById('vrTab').classList.toggle('hidden',!state.settings.showVR); }
export function setMode(m){
  if(m==='vr'&&!state.settings.showVR) m='ship';
  // La Contabilidad fue una pestaña aparte: guardada como última vista, abre Tripulación › Cuentas.
  if(m==='books'){ pickBooksTab(); m='crew'; }
  uiMode=m; const ship=m==='ship', focus=m==='focus', alliance=m==='alliance', vr=m==='vr', crew=m==='crew', port=m==='starport';
  document.getElementById('commander-view').classList.toggle('hidden',ship||focus||alliance||vr||crew||port);
  document.getElementById('starport-view').classList.toggle('hidden',!port);
  document.getElementById('spaceship-view').classList.toggle('hidden',!ship);
  document.getElementById('focus-view').classList.toggle('hidden',!focus);
  document.getElementById('alliance-view').classList.toggle('hidden',!alliance);
  document.getElementById('vr-view').classList.toggle('hidden',!vr);
  document.getElementById('crew-view').classList.toggle('hidden',!crew);
  paintVRTab();
  document.getElementById('navToggle').classList.toggle('nav-off',focus);
  const fn=document.getElementById('focusNav'); fn.classList.toggle('hidden',!focus); fn.classList.toggle('flex',focus);
  const modeBtn=(id,on)=>{ const b=document.getElementById(id);
    b.className='relative px-3 py-2 text-sm rounded-md '+(on?'bg-cyan-700 text-white font-medium':'text-slate-300 hover:text-white');
    b.setAttribute('aria-pressed',String(on)); };
  const nm=navMode(m);
  modeBtn('btnCommander',nm==='commander'); modeBtn('btnSpaceship',nm==='ship'); modeBtn('btnStarport',nm==='starport');
  document.querySelectorAll('#bottomNav .bnav').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===nm)));
  document.getElementById('shipTabs').classList.toggle('hidden',nm!=='ship');
  document.querySelectorAll('#shipTabs [data-stab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stab===m)));
  if(nm==='ship') shipTab=m;
  try{ localStorage.setItem(UIKEY,m); if(nm==='ship') localStorage.setItem(STABKEY,m); }catch{}
  view.weeksScreen=false;   // cambiar de modo sale de la pantalla del teléfono; el panel de escritorio se recuerda
  applyWeeks();
  if(inGame(m)) shipArrive();   // lo que pasó mientras estabas en Commander
  render(); paintFocusClock(); scrollTo(0,0);
  // Al entrar: lo que cambió mientras estabas fuera. Al salir: el punto de aviso vuelve a contar.
  alliance?enterAlliance():renderAlliance();
  if(vr) enterVR();
}

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  // Commander, Spaceship y Starport: en la cabecera (sm+) y en la barra inferior (móvil).
  // Desde el Protocolo Forster, salir pasa por su aviso, que si no se perderían
  // las acciones rápidas. Pulsar el modo en el que ya estás saca de las semanas.
  const goMode=(nm)=>{
    if(nm===navMode(uiMode)){ if(view.weeksScreen) setWeeks(false); return; }
    const m=nm==='ship'?shipTab:nm==='starport'?'starport':'commander';
    uiMode==='focus' ? requestFocusExit(m) : setMode(m);
  };
  document.getElementById('btnCommander').onclick=()=>goMode('commander');
  document.getElementById('btnSpaceship').onclick=()=>goMode('ship');
  document.getElementById('btnStarport').onclick=()=>goMode('starport');
  document.querySelectorAll('#bottomNav .bnav').forEach(b=>b.onclick=()=>goMode(b.dataset.mode));
  document.querySelectorAll('#shipTabs [data-stab]').forEach(b=>b.onclick=()=>{ if(b.dataset.stab!==uiMode){ setMode(b.dataset.stab); } });
  document.querySelectorAll('#cmdTabs [data-ctab]').forEach(b=>b.onclick=()=>{ view.cmdTab=b.dataset.ctab; render(); scrollTo(0,0); });
  document.getElementById('shipChip').onclick=()=>uiMode==='focus'?requestFocusExit('ship'):setMode('ship');
}
