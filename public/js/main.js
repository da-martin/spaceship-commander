/* Arranque de Spaceship Commander: carga la partida, engancha cada módulo y
 * pone en marcha los relojes. Los demás módulos solo declaran (como mucho leen
 * alguna preferencia de localStorage) y exportan init() si tienen botones. */
import { RANKS } from './config.js';
import { on } from './core/events.js';
import { logShip } from './core/log.js';
import { docked, checkContractEnd, logBoardNews, tickBoard } from './core/missions.js';
import { scheduleShare, shareEvent, shareSync } from './features/alliance-share.js';
import { onLog, onLogged, openLog } from './features/log.js';
import { dailyTick, needsReview } from './features/review.js';
import { loadCalEvents } from './integrations/calendars.js';
import { thFlush, thTrack } from './integrations/taskhero.js';
import { load, resumeMode, save, setState, startMode, state } from './store.js';
import { syncCrew } from './rpg/roster.js';
import { cloud, CLOUDKEY, hydrate, initCloud, pushState, readLink, schedulePush } from './sync/cloud.js';
import { initPush } from './sync/push.js';
import { allianceBoot, init as initUiAllianceView, refreshAlliance, showAllyTab } from './ui/alliance-view.js';
import { render } from './ui/commander.js';
import { setMode, UIKEY, uiMode } from './ui/mode.js';
import { init as initUiShipView, paintMissionLeft, paintSignal, renderShip } from './ui/ship-view.js';
import { init as initUiDockView } from './ui/dock-view.js';
import { init as initUiStarport } from './ui/starport-view.js';
import { toast } from './ui/toast.js';
import { init as initUiModal } from './ui/modal.js';
import { init as initUiCommander } from './ui/commander.js';
import { init as initFeaturesSaves } from './features/saves.js';
import { init as initFeaturesDev } from './features/dev.js';
import { init as initUiSettings } from './ui/settings.js';
import { init as initIntegrationsTaskheroModal } from './integrations/taskhero-modal.js';
import { init as initIntegrationsTaskhero } from './integrations/taskhero.js';
import { init as initFeaturesReview } from './features/review.js';
import { init as initFeaturesLog } from './features/log.js';
import { init as initFeaturesChronicle } from './features/chronicle.js';
import { init as initFeaturesFocus } from './features/focus.js';
import { init as initUiMode } from './ui/mode.js';
import { init as initUiVR } from './ui/vr-view.js';
import { init as initUiCrew } from './ui/crew-view.js';
import { init as initUiBooks } from './ui/books-view.js';
import { init as initIntegrationsCalendars } from './integrations/calendars.js';
import { init as initSyncAuth } from './sync/auth.js';
import { init as initSyncVersion } from './sync/version.js';

// Si la copia guardada no se puede leer, se conserva aparte y se avisa.
on('loadFailed',()=>{ toast('La partida guardada no se pudo leer: se ha abierto una partida nueva. La copia fallida se guarda aparte.'); });
// La partida se carga antes de enganchar nada, como cuando todo iba en un solo script.
setState(load());
// Lo que hace la vista cuando la lógica avisa (core/events.js).
on('saved',schedulePush);
on('log',onLog);
on('logged',onLogged);
// Un ascenso no es noticia de la nave: es del comandante, y sale donde esté.
// El ascenso sale donde estés y queda en la bitácora; tocar el aviso la abre.
// Llega ya visto (no enciende el punto de Spaceship) pero sin leer.
on('rankUp',i=>{
  const title=`★ Ascenso: ahora eres ${RANKS[i][0]}`;
  logShip({kind:'rank',tone:'win',title,seen:true});
  toast(title,'win',openLog);
});
on('track',thTrack);
// VR Training: cada contratación deja un holoperfil (lo guarda el save() de la contratación).
on('crewJoined',()=>syncCrew(state.rpg,state.ship.crew));
on('crewPromoted',()=>syncCrew(state.rpg,state.ship.crew));
on('crewRenamed',()=>syncCrew(state.rpg,state.ship.crew));
// Lo que comparte tu juego con la alianza: hitos al chat y el porcentaje del día.
on('rankUp',i=>shareEvent({kind:'rank',rank:i}));
on('missionWon',c=>shareEvent({kind:'mission',topic:c.topic}));
on('saved',scheduleShare);
// Cada módulo engancha sus botones, en el mismo orden que antes.
initUiModal();
initUiShipView();
initUiDockView();
initUiStarport();
initUiCommander();
initFeaturesSaves();
initFeaturesDev();
initUiSettings();
initIntegrationsTaskheroModal();
initIntegrationsTaskhero();
initFeaturesReview();
initFeaturesLog();
initFeaturesChronicle();
initFeaturesFocus();
initUiMode();
initUiBooks();
initUiCrew();
initUiAllianceView();
initUiVR();
initIntegrationsCalendars();
initSyncAuth();
initSyncVersion();

addEventListener('online',()=>{ if(cloud.pending) pushState(); thFlush(true); shareSync(); });
// Dos pestañas del mismo navegador comparten cuenta: al escribir una, la otra
// adopta su rev para no chocar contra sí misma con un 409 falso.
addEventListener('storage',e=>{
  if(e.key!==CLOUDKEY||!cloud.user) return;
  const l=readLink();
  if(l&&l.user===cloud.user.id&&l.rev>cloud.rev) cloud.rev=l.rev;
});
/* ---------- boot ---------- */
dailyTick();
{ const m=localStorage.getItem(UIKEY); setMode(startMode(m,state.settings)); }
// Al tocar una notificación de la alianza (sw.js): sin la app abierta llega
// como ?vista=alianza; con ella abierta, como mensaje del service worker. Se abre
// en la pestaña Chat: allí está el mensaje, y una votación sale en todas.
if(new URLSearchParams(location.search).get('vista')==='alianza'){
  history.replaceState(null,'',location.pathname+location.hash);
  showAllyTab('chat');
  setMode('alliance');
}
// Tocar la notificación también trae la app al frente: lo que pide manda sobre el
// «Empezar siempre en Commander» de abajo, llegue antes o después.
let askedAt=0;
const openAlliance=()=>{ askedAt=Date.now(); showAllyTab('chat'); if(uiMode!=='alliance') setMode('alliance'); };
navigator.serviceWorker?.addEventListener('message',e=>{ if(e.data?.open==='alliance') openAlliance(); });
// En el APK de Android los avisos llegan por FCM (sync/push.js): tocar uno abre la
// alianza; con la app abierta Android no lo enseña, así que sale como aviso de la app.
initPush({
  onOpen:openAlliance,
  onNote:n=>{ refreshAlliance(); if(n.body&&uiMode!=='alliance') toast(n.body,null,openAlliance); },
});
// «Empezar siempre en Commander» vale también al volver del segundo plano, no solo
// al abrir la app de cero (en Android, salir de la app no suele cerrarla).
let hiddenAt=document.hidden?Date.now():0;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){ hiddenAt=Date.now(); return; }
  const away=hiddenAt?Date.now()-hiddenAt:0; hiddenAt=0;
  const m=resumeMode(uiMode,state.settings,away);
  if(m&&Date.now()-askedAt>5e3) setMode(m);
});
// El panel de semanas se anima a partir de aquí, no al pintar el estado guardado.
requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('weeks-anim')));
addEventListener('focus',async()=>{
  // Al volver, primero la nube y después el cambio de día: si otro dispositivo
  // escribió y aquí no hay nada tuyo sin subir, se adopta sin preguntar; si lo
  // hay, sube o pregunta (lib/sync.js). Antes el cambio de día guardaba primero
  // y la subida chocaba con la nube: salía el selector en cada cambio de dispositivo.
  if(cloud.user&&!cloud.hold) await hydrate();
  dailyTick(); render();
  if(cloud.user){ loadCalEvents(); thFlush(true); refreshAlliance(); }
});
// La alianza se pide al saber quién eres: pinta la vista si estás en ella y el aviso de invitaciones.
initCloud().then(allianceBoot);
// cada minuto avanza la señal: si llega o caduca algo se guarda y se avisa; si no, solo se repinta la barra
setInterval(()=>{
  // Con la ventana abierta, el día pasa aunque no haya foco: el tick solo hace
  // algo el primer día, pero con el intervalo corre al cambiar de día.
  dailyTick();
  // la misión vence a su hora (salvo con el repaso de ayer pendiente: lo marcado allí aún cuenta)
  if(state.ship.contract&&!needsReview()&&checkContractEnd()){ if(docked()) logBoardNews(); save({auto:true}); render(); return; }
  paintMissionLeft();
  const b=state.ship.board, before=b.offers.map(o=>o.id).join();
  tickBoard();
  if(b.offers.map(o=>o.id).join()!==before){
    if(docked()) logBoardNews();
    save({auto:true}); renderShip();
  } else if(uiMode==='ship'&&docked()) paintSignal();
},60000);
