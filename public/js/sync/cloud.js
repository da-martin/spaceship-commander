/* Nube: sincronización de la partida con el Worker (rev optimista). */
import { dailyTick } from '../features/review.js';
import { BACKUPKEY, buildSave } from '../features/saves.js';
import { loadCalEvents, paintCalendars, resetIcal } from '../integrations/calendars.js';
import { paintTh, thc, thInit } from '../integrations/taskhero.js';
import { KEY, normState, setState, state } from '../store.js';
import { resetAlly } from './alliance.js';
import { disablePush } from './push.js';
import { closeAuthModal, openAuthModal, paintAccount } from './auth.js';
import { conflictPlan, parseLink, syncPlan } from '../lib/sync.js';
import { refreshAlliance } from '../ui/alliance-view.js';
import { render } from '../ui/commander.js';
import { toast } from '../ui/toast.js';

// Estado de la sesión en la nube. Se declara aquí porque save() lo consulta a
// través de schedulePush() y save() se llama desde todas partes.
// `hold`: hay un selector de partidas esperando respuesta. Mientras esté puesto
// no se sube nada, porque el estado local todavía no es una decisión.
// `pending`: hay algo que subir (tuyo o automático). Si hay cambios tuyos sin
// subir lo dice el enlace guardado (`dirty`, lib/sync.js), que sobrevive a
// cerrar la app; `edits` los cuenta en memoria para saber si llegó alguno
// mientras se subía.
export const cloud = {user:null, rev:0, timer:null, pending:false, busy:false, hold:false, status:'local', edits:0};
/* ---------- nube: cuenta y sincronización ---------- */
/* El servidor solo almacena. localStorage sigue siendo la fuente inmediata, así
   que sin cuenta o sin conexión la app se comporta exactamente como antes. */

export const CLOUDKEY='spaceship-commander:cloud';
export const api=(p,o={})=>fetch(p,{credentials:'same-origin',...o});
export const readLink=()=>{ try{ return parseLink(localStorage.getItem(CLOUDKEY)); }catch{ return null; } };
const putLink=(l)=>{ try{ localStorage.setItem(CLOUDKEY,JSON.stringify(l)); }catch{} };
// `dirty`: si quedan cambios tuyos sin subir sobre esta versión.
export const writeLink=(dirty=false)=>putLink({user:cloud.user.id,rev:cloud.rev,dirty});
// Cambios tuyos sin subir sobre la versión del enlace (también de antes de cerrar la app).
export const isDirty=()=>!!readLink()?.dirty;
// Un cambio tuyo: queda apuntado en el enlace, también sin conexión o antes de
// saber si hay sesión. Sin enlace (sin cuenta en este dispositivo), nada.
function markDirty(){
  cloud.edits++;
  const l=readLink(); if(l&&!l.dirty) putLink({...l,dirty:true});
}
export const stateEmpty=(st)=>!st.tasks.length&&!st.habits.length&&!st.wallet.mc&&!st.cmd.xp;
export const SYNCTEXT={local:'solo en este dispositivo',pending:'guardando…',saving:'guardando…',synced:'guardado en la nube',offline:'sin conexión — se reintenta solo'};

export function setSync(s){ cloud.status=s; paintAccount(); }

// save() nunca espera a la red: marca sucio y agrupa los envíos. `auto`: un
// guardado automático (cambio de día, señal del tablón), que no cuenta como
// cambio tuyo.
export function schedulePush({auto=false}={}){
  if(!auto) markDirty();
  if(!cloud.user) return;
  cloud.pending=true; setSync('pending');
  if(cloud.hold) return;               // se sube en cuanto se resuelva el selector
  later();
}
const later=()=>{ clearTimeout(cloud.timer); cloud.timer=setTimeout(pushState,1500); };

export async function pushState(){
  if(!cloud.user||!cloud.pending||cloud.busy||cloud.hold) return;
  cloud.busy=true; cloud.pending=false; setSync('saving');
  const edits=cloud.edits; let ok=false;
  try{
    const r=await api('/api/state',{method:'PUT',headers:{'content-type':'application/json'},
      body:JSON.stringify({rev:cloud.rev,data:buildSave()})});
    if(r.status===401){ cloud.user=null; setSync('local'); return; }
    // Ni aquí se adopta el rev del servidor: eso es lo que convertía el estado
    // local sin elegir en sucesor legítimo de la partida de la nube. Lo fija
    // adoptCloud() o keepLocal(), es decir, solo una elección.
    // Sin cambios tuyos, lo que chocó era automático: se adopta la nube sin preguntar.
    if(r.status===409){ const srv=await r.json(); if(!cloud.hold) (conflictPlan({dirty:isDirty()})==='adopt'?adoptCloud(srv):askChoice(srv)); return; }
    if(!r.ok) throw new Error('push '+r.status);
    // lo que cambiaste mientras se subía sigue sin subir
    cloud.rev=(await r.json()).rev; writeLink(cloud.edits!==edits); ok=true;
    setSync(cloud.pending?'pending':'synced');
  }catch{
    cloud.pending=true; setSync('offline');   // se reintenta al volver la red o el foco
  }finally{
    cloud.busy=false;
    // lo guardado durante la subida no encontró hueco: se sube ahora
    if(ok&&cloud.pending&&cloud.user&&!cloud.hold) later();
  }
}

export async function initCloud(){
  let me;
  try{ const r=await api('/api/me'); if(!r.ok) return; me=await r.json(); }
  catch{ return; }                       // abierto como archivo suelto: modo local
  cloud.user=me.user||null;
  cloud.online=true;                     // hay servidor detrás: se puede entrar
  paintAccount();
  if(cloud.user){ await hydrate(); loadCalEvents(); thInit(); }
}

export async function hydrate(){
  if(cloud.hold||cloud.busy) return;     // un selector esperando respuesta, o una subida en marcha
  const before=readLink()?.rev;
  let srv;
  try{ const r=await api('/api/state'); if(!r.ok){ setSync('offline'); return; } srv=await r.json(); }
  catch{ setSync('offline'); return; }
  // Si mientras tanto se subió algo, lo que ha llegado ya es viejo: no se compara.
  if(cloud.hold||cloud.busy||readLink()?.rev!==before) return;

  const link=readLink(), linked=!!link&&link.user===cloud.user.id;
  const plan=syncPlan({srvRev:srv.rev,linked,linkRev:link?.rev,dirty:linked&&link.dirty,empty:stateEmpty(state)});
  if(plan==='push'){ cloud.rev=srv.rev; cloud.pending=true; await pushState(); return; }   // cuenta nueva, o cambios tuyos sobre la misma versión
  if(plan==='same'){                     // al día: solo sube lo automático, si lo hay
    cloud.rev=srv.rev;
    setSync(cloud.pending?'pending':'synced');
    if(cloud.pending) pushState();
    return;
  }
  if(plan==='adopt') return adoptCloud(srv);   // otro dispositivo escribió después, y aquí no hay nada tuyo sin subir
  askChoice(srv);                        // los dos tienen cambios: elige quien juega
}

// Mientras el selector espera respuesta, este dispositivo no sube nada y no
// toca cloud.rev. Adoptar el rev del servidor antes de elegir era el fallo:
// convertía la partida local sin elegir en sucesora legítima de la de la nube,
// y el primer save() de fondo —dailyTick() hace uno en cada focus— la
// sobrescribía sin que nadie hubiera decidido nada.
export function askChoice(srv){ cloud.hold=true; openAuthModal('choose',srv); }
// Toda elección levanta la retención y sube ya, sin esperar al rebote de save().
export function resolveChoice(){ cloud.hold=false; clearTimeout(cloud.timer); if(cloud.pending) pushState(); }

export function adoptCloud(srv){
  try{ localStorage.setItem(BACKUPKEY,JSON.stringify({at:Date.now(),data:state})); }catch{}
  setState(normState(srv.data.data));
  cloud.rev=srv.rev; writeLink(false); cloud.pending=false;
  localStorage.setItem(KEY,JSON.stringify(state));
  cloud.hold=false;
  dailyTick(); render();                 // el tick va después de hidratar, no antes
  closeAuthModal(); cloud.pending?resolveChoice():setSync('synced');
}

export function keepLocal(srv){
  // La partida de la cuenta también se guarda antes de pisarla. El selector
  // promete poder deshacer la elección y hasta ahora solo cumplía en un
  // sentido: al quedarte con la local, la de la cuenta se sobrescribía en el
  // servidor sin dejar copia en ninguna parte.
  try{ localStorage.setItem(BACKUPKEY,JSON.stringify({at:Date.now(),data:srv.data.data})); }catch{}
  cloud.rev=srv.rev; cloud.pending=true; closeAuthModal(); resolveChoice();
}

export async function logout(){
  // Antes de salir: la desuscripción va con la sesión que se cierra. Si falla, el
  // servidor ya corta los avisos de esta sesión al cerrarla.
  await disablePush();
  try{ await api('/api/auth/logout',{method:'POST'}); }catch{}
  localStorage.removeItem(CLOUDKEY);
  cloud.user=null; cloud.rev=0; cloud.pending=false; cloud.hold=false;
  resetIcal(); resetAlly();
  // la cola de TaskHero se queda en este dispositivo y sale al volver a entrar con la misma cuenta
  thc.connected=false; clearTimeout(thc.timer);
  closeAuthModal(); setSync('local'); render(); paintCalendars(); paintTh(); refreshAlliance(); toast('Sesión cerrada');
}
