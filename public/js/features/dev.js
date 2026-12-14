/* Modo pruebas: una puerta trasera para probar la app sin jugar días enteros.
 * Solo aparece tras abrir la app con ?dev=1 (se recuerda en este dispositivo;
 * ?dev=0 lo quita). Está en Guardar / cargar partida, y antes del primer cambio
 * guarda una copia: «Deshacer última carga» vuelve a como estaba.
 * Se puede poner los ¢, añadir o vaciar puntos del reactor y terminar un salto.
 * Las reglas están en core/dev.js. */
import { addReactorPts, clearReactor, DEV_MC_MAX, DEV_PTS_MAX, finishJump, setCredits } from '../core/dev.js';
import { reactorOn, reactorPts } from '../core/reactor.js';
import { isJump } from '../core/travel.js';
import { save, state } from '../store.js';
import { render } from '../ui/commander.js';
import { toast } from '../ui/toast.js';
import { durTxt, sysOf, sysPrep } from '../systems.js';
import { fmtN } from '../util.js';
import { BACKUPKEY, closeSaveModal, openSaveModal } from './saves.js';

export const DEVKEY = 'spaceship-commander:dev';

// ?dev=1 lo enciende y ?dev=0 lo apaga; se quita de la dirección para no compartirlo sin querer.
export function devFromUrl(search=location.search){
  const p=new URLSearchParams(search), v=p.get('dev');
  if(v==null) return;
  try{ if(v==='0') localStorage.removeItem(DEVKEY); else localStorage.setItem(DEVKEY,'1'); }catch{}
  p.delete('dev');
  const q=p.toString();
  try{ history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash); }catch{}
}
export const devOn=()=>{ try{ return localStorage.getItem(DEVKEY)==='1'; }catch{ return false; } };

// La copia se guarda una vez por cada vez que se abre la ventana, antes del primer cambio.
let backedUp=false;
function backup(){
  if(backedUp) return;
  try{ localStorage.setItem(BACKUPKEY,JSON.stringify({at:Date.now(),data:state})); }catch{}
  backedUp=true;
}
const $=(id)=>document.getElementById(id);
function msg(text){ const m=$('devMsg'); m.textContent=text||''; m.classList.toggle('hidden',!text); }
function changed(text){ save(); render(); paint(); msg(''); toast(text); }

export function paint(){
  $('devMcNow').textContent=`Ahora: ¢ ${fmtN(state.wallet.mc)}`;
  const on=reactorOn(), n=state.ship.reactor.length;
  const c=state.ship.contract, jump=isJump(c);
  $('devJumpNow').textContent=jump?`Ahora: saltando ${sysPrep(sysOf(c.to),'a')} · llegada en ${durTxt(Math.max(0,c.endsAt-Date.now()))}`:'Ahora: no estás saltando.';
  $('btnDevJump').disabled=!jump;
  $('devRxNow').textContent=on?`Ahora: ${fmtN(reactorPts(),2)} pts · ${n} ${n===1?'cosa':'cosas'}`:'El reactor está apagado en Ajustes: lo que añadas no se verá hasta encenderlo.';
}
export function openDevModal(){
  backedUp=false; msg('');
  $('devMc').value=state.wallet.mc; $('devPts').value='';
  paint(); closeSaveModal(); $('devModal').classList.remove('hidden');
}
export function closeDevModal(){ $('devModal').classList.add('hidden'); }

function applyCredits(){
  const raw=$('devMc').value.trim(), n=raw===''?NaN:Number(raw);
  if(!Number.isInteger(n)||n<0||n>DEV_MC_MAX) return msg(`Los créditos tienen que ser un número entero entre 0 y ${fmtN(DEV_MC_MAX)}.`);
  backup(); setCredits(n); changed(`¢ puestos en ${fmtN(n)}`);
}
function addPts(){
  const raw=$('devPts').value.trim().replace(',','.'), n=raw===''?NaN:Number(raw);
  if(!(n>0&&n<=DEV_PTS_MAX)) return msg(`Los puntos tienen que ser un número mayor que 0 y hasta ${fmtN(DEV_PTS_MAX)}.`);
  backup(); addReactorPts(n); $('devPts').value=''; changed(`+${fmtN(n,2)} pts al reactor`);
}
function emptyReactor(){
  if(!state.ship.reactor.length) return msg('El reactor ya está vacío.');
  backup(); const n=clearReactor(); changed(`Reactor vaciado (${n} ${n===1?'cosa':'cosas'})`);
}

function endJump(){
  if(!isJump(state.ship.contract)) return msg('No estás saltando.');
  backup(); const sys=finishJump();
  if(!sys) return msg('El salto no ha podido terminar.');
  save(); render(); closeDevModal(); toast(`Salto terminado: llegada ${sysPrep(sys,'a')}`);
}

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  devFromUrl();
  if(!devOn()) return;
  $('devRow').classList.remove('hidden');
  $('btnDevOpen').onclick=openDevModal;
  $('devClose').onclick=closeDevModal;
  $('devBack').onclick=()=>{ closeDevModal(); openSaveModal(); };
  $('devModal').addEventListener('click',e=>{ if(e.target.id==='devModal') closeDevModal(); });
  $('btnDevMc').onclick=applyCredits;
  $('btnDevPts').onclick=addPts;
  $('btnDevEmpty').onclick=emptyReactor;
  $('btnDevJump').onclick=endJump;
}
