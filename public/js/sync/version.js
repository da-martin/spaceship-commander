/* Versión nueva desplegada (docs/despliegue.md, «Versiones nuevas en una app abierta»).
 *
 * Una app abierta, o en segundo plano en el móvil, sigue con el código que
 * cargó al abrirse aunque se despliegue otro. Al volver a ella se pregunta al
 * servidor su versión (lib/version.js) y, si ha cambiado, se recarga: sola si
 * vuelves tras un rato fuera y no hay nada a medias, y si no, con un aviso con
 * botón. La partida ya está en el dispositivo (save() escribe al momento); antes
 * de recargar se sube también a la nube lo pendiente. */
import { AWAY_MS, CHECK_MS, decide, fetchVersion, loadedVersion } from '../lib/version.js';
import { cloud, pushState } from './cloud.js';

export const VERKEY='spaceship-commander:version';
const CHECK_EVERY=30*60e3;   // con la app a la vista todo el rato (un ordenador), cada media hora
// mine: la versión del código cargado; at: la última pregunta; input: el último
// toque o tecla; dismissed: la versión cuyo aviso se cerró (no se repite).
const ver={mine:null, at:0, input:0, dismissed:null};

const remember=(v)=>{ ver.mine=v; try{ localStorage.setItem(VERKEY,v); }catch{} };
const stored=()=>{ try{ return localStorage.getItem(VERKEY); }catch{ return null; } };

// Algo a medias: has tocado algo desde `since`, hay una ventana abierta, un
// campo con el cursor o el selector de partidas espera respuesta.
function busy(since){
  if(ver.input>=since||cloud.hold) return true;
  if(document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]')) return true;
  return [...document.querySelectorAll('[role="dialog"]')].some(d=>d.getClientRects().length>0);
}

// Recarga con lo pendiente ya en la nube. Si al subir sale el selector de
// partidas (otro dispositivo escribió), no recarga: primero hay que elegir.
export async function reloadApp(){
  if(cloud.user&&!cloud.hold){
    clearTimeout(cloud.timer);
    for(let i=0;i<30&&cloud.busy;i++) await new Promise(r=>setTimeout(r,100));
    if(cloud.pending) await pushState();
    if(cloud.hold) return;
  }
  location.reload();
}

function showNotice(v){
  if(ver.dismissed===v||document.getElementById('newVersion')) return;
  const el=document.createElement('div');
  el.id='newVersion'; el.setAttribute('role','status');
  el.className='fixed top-[max(0.5rem,env(safe-area-inset-top))] inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[70] flex items-center justify-between gap-3 pl-4 pr-2 py-2 rounded-lg border border-cyan-700 bg-slate-900 text-sm text-slate-100 shadow-lg';
  el.innerHTML=`<span>Hay una versión nueva</span>
    <span class="flex items-center gap-1"><button type="button" data-reload class="py-1.5 px-3 rounded-lg text-sm font-semibold bg-cyan-700 hover:bg-cyan-600 text-white whitespace-nowrap">Recargar</button>
    <button type="button" data-close aria-label="Cerrar el aviso" class="w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">✕</button></span>`;
  const btn=el.querySelector('[data-reload]');
  btn.onclick=async()=>{ btn.disabled=true; await reloadApp(); btn.disabled=false; };
  el.querySelector('[data-close]').onclick=()=>{ ver.dismissed=v; el.remove(); };
  document.body.appendChild(el);
}

// `away`: cuánto tiempo estuvo la app en segundo plano antes de volver (0 si no viene de ahí).
async function check(away=0){
  const now=Date.now();
  if(away<AWAY_MS&&now-ver.at<CHECK_MS) return;
  ver.at=now;
  const srv=await fetchVersion();
  const what=decide({mine:ver.mine,srv,away,busy:busy(now)});
  if(what==='adopt') remember(srv);
  else if(what==='reload') reloadApp();
  else if(what==='notice') showNotice(srv);
}

export function init(){
  ver.at=Date.now();
  fetchVersion().then(v=>{ if(v) remember(v); else ver.mine=ver.mine||loadedVersion(null,stored()); });
  addEventListener('pointerdown',()=>{ ver.input=Date.now(); },true);
  addEventListener('keydown',()=>{ ver.input=Date.now(); },true);
  let hiddenAt=document.hidden?Date.now():0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ hiddenAt=Date.now(); return; }
    const away=hiddenAt?Date.now()-hiddenAt:0; hiddenAt=0;
    check(away);
  });
  setInterval(()=>{ if(!document.hidden) check(); },CHECK_EVERY);
}
