/* Modal de ajustes. */
import { loadCalEvents, paintCalendars, showCalMsg } from '../integrations/calendars.js';
import { paintTh, thc, thRefreshMap, thsMsg } from '../integrations/taskhero.js';
import { AREA_DOT, AREAS, TRAVEL_ON } from '../config.js';
import { releaseAll, releaseText } from '../core/reactor.js';
import { AREA_NAME_MAX, SHIP_NAME_DEFAULT, areaName, normAreaNames, normShipName, save, state } from '../store.js';
import { cloud } from '../sync/cloud.js';
import { disablePush, enablePush, nativePush, onPush, push, PUSH_RESULT } from '../sync/push.js';
import { escapeHtml } from '../util.js';
import { render } from './commander.js';
import { paintBooksTab, renderBooks } from './books-view.js';
import { paintReactorCount, paintVRTab, setMode, uiMode } from './mode.js';
import { toast } from './toast.js';
import { view } from './view.js';

// Ajustes: cada interruptor escribe en state.settings y se ve al momento
export function paintSettings(){
  document.getElementById('setStartCmd').setAttribute('aria-checked',String(state.settings.startCommander));
  document.getElementById('setTacticalFirst').setAttribute('aria-checked',String(state.settings.tacticalFirst));
  document.getElementById('setStreaks').setAttribute('aria-checked',String(state.settings.showStreaks));
  document.getElementById('setProjects').setAttribute('aria-checked',String(state.settings.showProjects));
  document.getElementById('setEvents').setAttribute('aria-checked',String(state.settings.showEvents));
  document.getElementById('setBadgeEvents').setAttribute('aria-checked',String(state.settings.badgeEvents));
  document.getElementById('setAllyEvents').setAttribute('aria-checked',String(state.settings.allyEvents));
  document.getElementById('setVR').setAttribute('aria-checked',String(state.settings.showVR));
  document.getElementById('setReactor').setAttribute('aria-checked',String(state.settings.reactor));
  paintReactorWarn();
  // El contador solo tiene sentido con el reactor encendido.
  const cRow=document.getElementById('reactorCountRow');
  cRow.classList.toggle('hidden',!state.settings.reactor); cRow.classList.toggle('flex',!!state.settings.reactor);
  document.getElementById('setReactorCount').setAttribute('aria-checked',String(state.settings.reactorCount));
  document.getElementById('setBooks').setAttribute('aria-checked',String(state.settings.showLedger));
  document.getElementById('setAreasSub').textContent=AREAS.map(areaName).join(' · ');
  paintPush();
  paintCalendars(); paintTh();
}

// Reactor: al apagarlo con algo dentro, el primer toque avisa y el segundo lo libera todo.
let reactorOff=0;
function paintReactorWarn(){
  const n=state.ship.reactor.length, w=document.getElementById('setReactorWarn'), on=reactorOff>Date.now()&&n>0;
  w.classList.toggle('hidden',!on);
  w.textContent=on?`Se liberará lo que hay en el reactor (${n===1?'1 cosa':n+' cosas'}). Toca otra vez para apagarlo.`:'';
}
function toggleReactor(){
  const s=state.settings;
  if(s.reactor&&state.ship.reactor.length){
    if(!(reactorOff>Date.now())){ reactorOff=Date.now()+8000; paintReactorWarn(); setTimeout(paintReactorWarn,8100); return; }
    reactorOff=0; const r=releaseAll(); s.reactor=false; save(); paintSettings(); render(); toast(releaseText(r)); return;
  }
  reactorOff=0; s.reactor=!s.reactor; save(); paintSettings(); render();
}
// Avisos push: solo con cuenta y con el servidor preparado. Si no se pueden
// activar aquí, el interruptor se apaga y la línea dice por qué.
const PUSH_WHY={
  denied:'Bloqueados en el navegador: permítelos en los ajustes del sitio',
  'ios-install':'En iPhone, añade Commander a la pantalla de inicio (Compartir › Añadir a pantalla de inicio)',
  unsupported:'Este navegador no admite avisos',
  apk:'Esta versión de la app de Android no los admite: instala la nueva o usa la web instalada desde Chrome',
};
// En el APK van por Firebase Cloud Messaging: el texto no va cifrado de extremo a extremo.
const PUSH_WHY_APK={ denied:'Bloqueados en Android: permítelos en Ajustes › Aplicaciones › Spaceship Commander › Notificaciones' };
function paintPush(){
  const row=document.getElementById('allyPushRow'), sw=document.getElementById('setAllyPush');
  const show=!!cloud.user&&push.status!=='unknown'&&push.status!=='not_ready';
  row.classList.toggle('hidden',!show); row.classList.toggle('flex',show);
  sw.setAttribute('aria-checked',String(push.status==='on'));
  const apk=nativePush(), why=(apk&&PUSH_WHY_APK[push.status])||PUSH_WHY[push.status];
  sw.disabled=!!why;
  const what=TRAVEL_ON?'Mensajes del chat y votaciones de viaje o de capítulo':'Mensajes del chat de tu alianza';
  document.getElementById('allyPushSub').textContent=why||(apk?`${what}. Llegan por Google, que puede leer el texto`:what);
}

// Editar áreas: un campo por área, con su color. Vacío = el nombre original.
function openAreas(){
  document.getElementById('areasList').innerHTML=AREAS.map(a=>`<div class="flex items-center gap-3">
    <span class="rounded-full shrink-0" style="width:16px;height:16px;background:${AREA_DOT[a]};box-shadow:0 0 0 3px ${AREA_DOT[a]}33" aria-hidden="true"></span>
    <label for="areaIn-${a}" class="sr-only">Nombre del área ${a}</label>
    <input id="areaIn-${a}" data-area-in="${a}" type="text" maxlength="${AREA_NAME_MAX}" value="${escapeHtml(state.settings.areaNames[a]||'')}" placeholder="${a}" class="flex-1 min-w-0 h-11 px-3 rounded-lg bg-slate-900 border border-slate-700 text-sm outline-none focus:border-cyan-600" style="border-left:3px solid ${AREA_DOT[a]}">
  </div>`).join('');
  document.getElementById('areasModal').classList.remove('hidden');
  document.querySelector('[data-area-in]').focus();
}
function closeAreas(){ document.getElementById('areasModal').classList.add('hidden'); document.getElementById('setAreas').focus(); }
// Nombre de la nave: un campo, con tope de caracteres. Vacío = «Tu nave».
function openShipName(){
  const i=document.getElementById('shipNameIn'); i.value=state.ship.name||''; i.placeholder=SHIP_NAME_DEFAULT;
  document.getElementById('shipNameModal').classList.remove('hidden'); i.focus(); i.select();
}
function closeShipName(){ document.getElementById('shipNameModal').classList.add('hidden'); document.getElementById('shipRename').focus(); }
export function openSettings(){ view.calRemoving=null; thc.removing=false; showCalMsg(''); thsMsg(''); paintSettings(); document.getElementById('settingsModal').classList.remove('hidden'); loadCalEvents(); if(thc.connected) thRefreshMap().then(paintTh); }
export function closeSettings(){ document.getElementById('settingsModal').classList.add('hidden'); }

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  document.getElementById('miSettings').onclick=openSettings;
  document.getElementById('settingsClose').onclick=closeSettings;
  document.getElementById('settingsModal').addEventListener('click',e=>{ if(e.target.id==='settingsModal') closeSettings(); });
  document.getElementById('setStartCmd').onclick=()=>{ state.settings.startCommander=!state.settings.startCommander; save(); paintSettings(); };
  document.getElementById('setTacticalFirst').onclick=()=>{ state.settings.tacticalFirst=!state.settings.tacticalFirst; save(); render(); paintSettings(); };
  document.getElementById('setStreaks').onclick=()=>{ state.settings.showStreaks=!state.settings.showStreaks; save(); render(); paintSettings(); };
  document.getElementById('setProjects').onclick=()=>{ state.settings.showProjects=!state.settings.showProjects; save(); render(); paintSettings(); };
  document.getElementById('setEvents').onclick=()=>{ state.settings.showEvents=!state.settings.showEvents; save(); render(); paintSettings(); };
  document.getElementById('setBadgeEvents').onclick=()=>{ state.settings.badgeEvents=!state.settings.badgeEvents; save(); render(); paintSettings(); };
  document.getElementById('setAreas').onclick=openAreas;
  document.getElementById('areasClose').onclick=closeAreas;
  document.getElementById('areasCancel').onclick=closeAreas;
  document.getElementById('areasModal').addEventListener('click',e=>{ if(e.target.id==='areasModal') closeAreas(); });
  document.getElementById('areasModal').addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); closeAreas(); } });
  document.getElementById('areasForm').addEventListener('submit',e=>{
    e.preventDefault();
    const raw={}; document.querySelectorAll('[data-area-in]').forEach(i=>raw[i.dataset.areaIn]=i.value);
    state.settings.areaNames=normAreaNames(raw); save(); render(); paintSettings(); closeAreas();
  });
  document.getElementById('shipRename').onclick=openShipName;
  document.getElementById('shipNameClose').onclick=closeShipName;
  document.getElementById('shipNameCancel').onclick=closeShipName;
  document.getElementById('shipNameModal').addEventListener('click',e=>{ if(e.target.id==='shipNameModal') closeShipName(); });
  document.getElementById('shipNameModal').addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); closeShipName(); } });
  document.getElementById('shipNameForm').addEventListener('submit',e=>{
    e.preventDefault();
    state.ship.name=normShipName(document.getElementById('shipNameIn').value); save(); render(); closeShipName();
  });
  document.getElementById('setAllyPush').onclick=async()=>{
    if(push.status==='on'){ await disablePush(); toast('Avisos desactivados en este dispositivo'); }
    else{ const r=await enablePush(); toast(PUSH_RESULT[r]||PUSH_RESULT.error); }
    paintPush();
  };
  onPush(()=>{ if(!document.getElementById('settingsModal').classList.contains('hidden')) paintPush(); });
  document.getElementById('setAllyEvents').onclick=()=>{ state.settings.allyEvents=!state.settings.allyEvents; save(); paintSettings(); };
  document.getElementById('setReactor').onclick=toggleReactor;
  document.getElementById('setReactorCount').onclick=()=>{ state.settings.reactorCount=!state.settings.reactorCount; save(); paintSettings(); paintReactorCount(); };
  // VR Training: al apagarlo desaparece la pestaña; lo jugado se queda guardado.
  document.getElementById('setVR').onclick=()=>{
    state.settings.showVR=!state.settings.showVR; save(); paintSettings(); paintVRTab();
    if(!state.settings.showVR&&uiMode==='vr') setMode('ship');
  };
  // Contabilidad: igual. El libro se sigue anotando aunque no se vea.
  document.getElementById('setBooks').onclick=()=>{
    state.settings.showLedger=!state.settings.showLedger; save(); paintSettings(); paintBooksTab(); renderBooks();
    if(!state.settings.showLedger&&uiMode==='books') setMode('ship');
  };
}
