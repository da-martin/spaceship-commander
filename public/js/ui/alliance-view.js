/* Vista Alliance: tu alianza, su chat, sus miembros y las invitaciones.
 * No cuelga de render(): se pinta sola cuando cambia lo suyo, para no borrar
 * lo que se está escribiendo en el buscador cada vez que el juego repinta. */
import { CREW_LV, FLAGSHIP_ROOMS, HULLS, MATS, MODS, RES, TRAITS, TRAVEL_ON } from '../config.js';
import { CLUES_NEEDED, signalFrom } from '../core/aqueron.js';
import { allyRepairOpts, cardMissing, payAllyRepair, settleAllyRepair } from '../core/allyrepair.js';
import { cardHealth, cleanCard, liveCard, shipCard } from '../core/card.js';
import { chapterOf, chapterPts, followChapter, isFinale, isGroup, leftAlliance, pointsToSend } from '../core/chapters.js';
import { hasChronicle } from '../core/chronicle.js';
import { FLAG_DISBAND_TXT, FLAG_LEAVE_TXT, canRepick, flagSection, navFlagLv } from '../core/flagship.js';
import { checkContractEnd } from '../core/missions.js';
import { dockTxt, refitting } from '../core/refit.js';
import { allianceTarget, allyPhase, followJump, joinAlliance, jumpSavedMs, jumping, navCut, navSavedMs, proposedByMe, savedTxt } from '../core/travel.js';
import { save, state } from '../store.js';
import { destinations, durTxt, jumpRoute, marketMult, routeOf, routeText, sysOf, sysPrep } from '../systems.js';
import { ally, allyAct, loadAlly, searchPlayers } from '../sync/alliance.js';
import { openAuthModal } from '../sync/auth.js';
import { cloud } from '../sync/cloud.js';
import { askPush, dismissPushAsk, enablePush, onPush, push, PUSH_RESULT, refreshPush } from '../sync/push.js';
import { onShareSync, shareSync, syncFlag } from '../features/alliance-share.js';
import { openChronicle } from '../features/chronicle.js';
import { escapeHtml, fDate, fmtN, plural, todayStr } from '../util.js';
import { chatPanel, initChat, keepChatScroll, syncChat } from './alliance-chat.js';
import { canManage, membersHead, showKick } from './alliance-manage.js';
import { ALLYTABKEY, allianceLayout, savedAllyTab } from './alliance-tabs.js';
import { flagPanel, flagshipOn, initFlag, paintFlag, paintFlagClock, paintSheet } from './flagship-view.js';
import { holoOf, holoScene } from './holo-art.js';
import { tabKey } from './tabkeys.js';
import { condBar, shipArtFor } from './ship-view.js';
import { render } from './commander.js';
import { uiMode } from './mode.js';
import { toast } from './toast.js';

const ERR={
  bad_name:'El nombre debe tener entre 3 y 30 caracteres.',
  already_in_alliance:'Ese jugador ya está en una alianza.',
  full:'La alianza está completa.',
  too_many_invites:'Hay demasiadas invitaciones pendientes. Retira alguna.',
  no_invite:'Esa invitación ya no existe.',
  no_user:'Ese jugador ya no existe.',
  not_founder:'Solo el fundador puede hacer eso.',
  not_member:'Ese jugador ya no está en la alianza.',
  no_alliance:'Ya no estás en esa alianza.',
  throttled:'Demasiados intentos. Espera unos minutos.',
  network:'No se pudo conectar. Inténtalo de nuevo.',
  jumping:'La alianza está saltando: podréis proponer otro viaje al llegar.',
  trip_open:'Ya hay un viaje en votación.',
  bad_destination:'Desde aquí no hay ruta a ese sistema.',
  no_clues:'Todavía faltan pistas: el salto no está calculado.',
  bad_ending:'Elige cómo quieres que acabe.',
  no_trip:'Esa votación ya se ha cerrado.',
  not_proposer:'Solo quien propuso el viaje puede retirarlo.',
  not_ready:'Los viajes aún no están preparados en el servidor.',
  chapter_on:'La alianza está en pleno capítulo: esperad a que termine.',
  no_chapter:'Ese capítulo ya no está en curso.',
  not_crew:'Ya no vas en ese capítulo.',
  nothing_to_repair:'Su nave ya no necesita esa reparación.',
};
const REPAIR_ERR={ not_ready:'Las reparaciones entre aliados aún no están preparadas en el servidor.' };

// Lo que solo vive mientras miras la vista: la confirmación pendiente
// ('leave' | 'disband' | 'kick:<id>'), el buscador y sus resultados.
// `known`: ya se sabe si hay sesión (al arrancar aún no).
// `tab`: la pestaña abierta (ui/alliance-tabs.js), la última que se eligió. `manage`: el
// fundador está gestionando los miembros (ui/alliance-manage.js): sale «Expulsar».
const ui={ known:false, confirm:null, repairFor:null, busy:false, q:'', results:null, searchErr:null, searchTimer:null, searchSeq:0, phase:'', manage:false,
  tab:savedAllyTab(k=>localStorage.getItem(k)) };
const BG_POLL_MS=30000;
const resetSearch=()=>{ clearTimeout(ui.searchTimer); ui.q=''; ui.results=null; ui.searchErr=null; ui.searchSeq++; };

const btn='px-3 h-11 rounded-lg text-sm bg-slate-800 border border-slate-700 text-slate-200 hover:border-cyan-600';
const btnDanger='px-3 h-11 rounded-lg text-sm bg-slate-800 border border-red-900 text-red-300 hover:border-red-600';
const row='flex flex-wrap items-center gap-2 min-h-[52px] px-3 py-2 rounded-lg border border-[#1f2a3d] bg-[#0d1526]';
const tag=(txt,cls)=>`<span class="mono text-[10px] px-1.5 py-0.5 rounded border ${cls}">${txt}</span>`;
const note=(txt)=>`<section class="panel corner p-5"><div class="sys-label">Alianza</div><p class="text-slate-300 text-sm mt-2">${txt}</p></section>`;
// Dos pasos para lo que no tiene vuelta atrás, como al quitar un calendario.
// `safe`: lo que no es peligroso (proponer un viaje) va en el color de siempre.
const confirmBtns=(key,label,ask,safe=false)=>ui.confirm===key
  ? `<span class="flex flex-wrap items-center justify-end gap-2 ml-auto"><span class="text-sm ${safe?'text-cyan-200':'text-red-300'}">${ask}</span><span class="flex gap-2 shrink-0"><button type="button" data-ally="yes" class="${safe?'btn-primary h-11 px-3.5 rounded-lg text-sm font-medium':btnDanger}">Sí</button><button type="button" data-ally="no" class="${btn}">No</button></span></span>`
  : `<button type="button" data-ally="ask" data-key="${key}" class="${safe?btn:btnDanger}">${label}</button>`;

// Tu voto en un viaje o un capítulo: Sí y No. Si lo propusiste tú, ya vas: no votas, solo puedes
// retirar la propuesta (core/travel.js, proposedByMe).
function voteRow(t,me,yes,going){
  const mine=t.votes[me], withdraw=t.proposedBy===me?`<span class="ml-auto">${confirmBtns('withdraw','Retirar propuesta','¿Retirar la propuesta?')}</span>`:'';
  if(proposedByMe(t,me)) return `<div class="flex flex-wrap items-center gap-2 mt-4"><span class="text-sm text-emerald-300">Lo has propuesto tú: ${going}.</span>${withdraw}</div>`;
  const vb=(v,label)=>`<button type="button" data-ally="vote" data-vote="${v}" data-id="${t.id}" aria-pressed="${mine===v}" class="${mine===v?'btn-primary font-medium':btn} h-11 px-4 rounded-lg text-sm">${label}</button>`;
  return `<div class="flex flex-wrap items-center gap-2 mt-4">${vb('yes',yes)}${vb('no','No')}
        ${withdraw}</div>`;
}
// La primera frase de las reglas: el fundador decide. Si propuso él, su sí ya está dado.
const founderRule=(a,t,me,what)=>a.founderId!==me?`Sin el sí del fundador no hay ${what}. `:proposedByMe(t,me)?'':`Tienes la última palabra: si votas que no, no hay ${what}. `;

// El punto avisa de invitaciones o de mensajes sin leer. Dentro de la vista
// sobra: lo estás viendo. Si no estás en la pestaña Chat, el aviso va en ella.
function paintDots(){
  const d=ally.data, n=!d?0:d.alliance?(uiMode==='alliance'?0:d.alliance.unread):d.invites.length;
  document.querySelectorAll('[data-allydot]').forEach(e=>e.classList.toggle('hidden',!n));
  const unread=!!d?.alliance?.unread;
  document.querySelectorAll('[data-allytabdot]').forEach(e=>e.classList.toggle('hidden',!unread||e.closest('[data-allytab]')?.getAttribute('aria-selected')==='true'));
}

// Salir del modo de gestionar miembros, con la confirmación de expulsar que hubiera a medias.
function endManage(){ ui.manage=false; if(ui.confirm?.startsWith('kick:')) ui.confirm=null; }

// Abrir una pestaña: se recuerda para la próxima vez. `focus`: el foco va a la pestaña
// (al elegirla con el teclado o tocándola, para no perderlo al repintar).
export function showAllyTab(t,focus=false){
  ui.tab=t; try{ localStorage.setItem(ALLYTABKEY,t); }catch{}
  endManage();   // al volver a Miembros, las filas están limpias
  if(uiMode!=='alliance') return;
  renderAlliance();
  if(focus) document.querySelector(`[data-allytab="${t}"]`)?.focus();
}

export function renderAlliance(){
  paintDots();
  if(uiMode!=='alliance'){ syncChat(); return; }   // sin vista solo se entera de si sigue habiendo alianza
  // Repintar no debe sacarte del campo en el que estás escribiendo, ni de la pestaña.
  const act=document.activeElement, focus=act&&['chatInput','allySearch'].includes(act.id)?act.id:null, tab=act?.dataset?.allytab;
  keepChatScroll();
  paintBody();
  syncChat();   // monta el chat si hay alianza y su pestaña a la vista; si no, lo para
  paintDots();  // el chat acaba de marcar como leído lo que se ve
  const f=focus&&document.getElementById(focus);
  if(f){ f.focus(); f.setSelectionRange(f.value.length,f.value.length); }
  if(tab) document.querySelector(`[data-allytab="${tab}"]`)?.focus();
}
function paintBody(){
  const body=document.getElementById('allianceBody');
  if(!cloud.user&&!ui.known){ body.innerHTML=note('Cargando…'); return; }
  if(!cloud.user){
    body.innerHTML=cloud.online
      ? `<section class="panel corner p-5">
          <div class="sys-label">Alianza</div>
          <h2 class="text-2xl font-bold mt-1.5">Vuela acompañado</h2>
          <p class="text-slate-300 text-sm mt-2">Una alianza es un grupo de hasta 5 comandantes que se dan apoyo. Tu juego sigue siendo tuyo: nadie ve tus tareas ni tus hábitos.</p>
          <p class="text-slate-400 text-sm mt-2">Para crear una alianza o unirte a una necesitas una cuenta.</p>
          <button type="button" data-ally="login" class="btn-primary h-11 px-4 rounded-lg text-sm font-medium mt-4">Entrar o crear cuenta</button>
        </section>`
      : note('Las alianzas necesitan conexión con el servidor. El resto del juego sigue funcionando igual.');
    return;
  }
  if(ally.status==='error'){
    body.innerHTML=`<section class="panel corner p-5"><div class="sys-label">Alianza</div><p class="text-slate-300 text-sm mt-2">No se pudo conectar. El resto del juego sigue funcionando igual.</p><button type="button" data-ally="retry" class="${btn} mt-4">Reintentar</button></section>`;
    return;
  }
  if(ally.status!=='ready'){ body.innerHTML=note('Cargando…'); return; }
  body.innerHTML=ally.data.alliance?alliancePanel(ally.data.alliance):lobby(ally.data.invites);
  ui.phase=allyPhase(ally.data.alliance);   // lo que dependía de la hora al pintar (tickAlliance)
  paintFlag();    // la ventana de la nave insignia vuelve a donde estaba
  paintSheet();   // y su hoja abierta, con la foto nueva
  const q=document.getElementById('allySearch');
  if(q){ q.value=ui.q; paintResults(); }
}

function lobby(invites){
  const inv=invites.length?`<section class="panel p-4 sm:p-5">
      <div class="sys-label">Invitaciones</div>
      <ul class="mt-3 space-y-2">${invites.map(i=>`<li class="${row}">
        <span class="min-w-0 flex-1 basis-40"><span class="block text-sm text-slate-100 break-words">${escapeHtml(i.name)}</span><span class="mono text-[11px] text-slate-400">te invita ${escapeHtml(i.invitedBy)} · ${plural(i.members,'miembro','miembros')}${TRAVEL_ON?' · '+escapeHtml(whereTxt(i)):''}</span>${TRAVEL_ON?inviteRoute(i):''}</span>
        ${acceptBtn(i)}
        <button type="button" data-ally="decline" data-id="${i.allianceId}" class="${btn}">Rechazar</button>
      </li>`).join('')}</ul>
    </section>`:'';
  return `<section class="panel corner p-5">
      <div class="sys-label">Alianza</div>
      <h2 class="text-2xl font-bold mt-1.5">Vuela acompañado</h2>
      <p class="text-slate-300 text-sm mt-2">Una alianza es un grupo de hasta 5 comandantes que se dan apoyo. Tu juego sigue siendo tuyo: nadie ve tus tareas ni tus hábitos.</p>
    </section>
    ${inv}
    <section class="panel p-4 sm:p-5">
      <div class="sys-label">Fundar una alianza</div>
      <form id="allyCreate" class="flex gap-2 mt-3">
        <input id="allyName" type="text" maxlength="30" placeholder="Nombre de la alianza" autocomplete="off" class="min-w-0 flex-1 h-11 px-3 rounded-lg bg-slate-900 border border-slate-700 text-sm">
        <button type="submit" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-medium shrink-0">Fundar</button>
      </form>
      <p class="text-slate-400 text-xs mt-2">Serás el fundador y podrás invitar a otros comandantes por su nombre.</p>
    </section>`;
}

function alliancePanel(a){
  const me=cloud.user.id, founder=a.founderId===me, full=a.members.length>=a.max, flag=!!a.flagship;
  if(!canManage(a,me)) ui.manage=false;   // ya no eres el fundador, o no queda nadie más
  // La nave de cada uno (core/card.js): la tuya, de tu partida; la de los demás, de lo que publicaron,
  // al día con la foto (liveCard: el salto o el capítulo que ya terminó con su app cerrada).
  const members=a.members.map(m=>{ const card=m.id===me?shipCard():liveCard(cleanCard(m.ship),m,a), fix=canRepair(m,card,me);
    return `<li class="${row}">
      ${card?shipThumb(card,m.id):''}
      <span class="min-w-0 flex-1 basis-24 flex flex-col gap-1">
        <span class="flex flex-wrap items-center gap-2"><span class="text-sm text-slate-100 break-words">${escapeHtml(m.name)}</span>${m.id===a.founderId?tag('FUNDADOR','border-amber-700 text-amber-300'):''}${m.id===me?tag('TÚ','border-cyan-800 text-cyan-300'):''}</span>
        ${card?shipLines(card)+healthHtml(card,m,fix):''}
      </span>
      ${showKick(a,me,m.id,ui.manage)?confirmBtns('kick:'+m.id,'Expulsar','¿Expulsar?'):''}
      ${fix?repairHtml(m,card):''}
    </li>`; }).join('');
  const pending=a.invites.length?`<div class="sys-label mt-5">Invitaciones pendientes</div>
    <ul class="mt-3 space-y-2">${a.invites.map(i=>`<li class="${row}">
      <span class="min-w-0 flex-1 basis-40"><span class="block text-sm text-slate-100 break-words">${escapeHtml(i.name)}</span><span class="mono text-[11px] text-slate-400">invitación de ${escapeHtml(i.invitedBy)}</span></span>
      <button type="button" data-ally="cancel" data-id="${i.userId}" class="${btn}">Retirar</button>
    </li>`).join('')}</ul>`:'';
  const invite=full
    ? `<p class="text-slate-400 text-sm mt-3">La alianza está completa.</p>`
    : `<input id="allySearch" type="search" maxlength="24" placeholder="Nombre del comandante (mínimo 3 letras)" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Buscar comandantes por nombre" class="w-full h-11 px-3 mt-3 rounded-lg bg-slate-900 border border-slate-700 text-sm">
       <div id="allyResults" class="mt-2" aria-live="polite"></div>`;
  // Encima de las pestañas (ui/alliance-tabs.js): la cabecera y lo que pide tu voto o está
  // en marcha, el viaje y el capítulo, para que no se quede en una pestaña que no miras.
  const top=`<section class="panel corner p-4 sm:p-5">
      <div class="sys-label">Alianza</div>
      <div class="flex flex-wrap items-end gap-x-3 gap-y-1 mt-1.5">
        <h2 class="text-2xl sm:text-3xl font-bold leading-none break-words min-w-0">${escapeHtml(a.name)}</h2>
        <span class="mono text-sm text-slate-400">${plural(a.members.length,'miembro','miembros')} de ${a.max}${TRAVEL_ON?' · '+escapeHtml(whereTxt(a)):''}</span>
      </div>
    </section>
    ${TRAVEL_ON&&(sailing(a)||a.trip)?tripPanel(a):''}
    ${TRAVEL_ON&&a.chapter?chapterPanel(a):''}`;
  const panes={
    chat:()=>chatPanel()+pushCard(),
    members:()=>`<section class="panel p-4 sm:p-5">
      ${membersHead(a,me,ui.manage)}
      <ul class="mt-3 space-y-2">${members}</ul>
      ${pending}
    </section>
    <section class="panel p-4 sm:p-5">
      <div class="sys-label">Invitar</div>
      ${invite}
    </section>`,
    // Sin nave insignia que ver (aún sin encargar y no eres el fundador), la pestaña no sale.
    flag:flagSection(a,me,flagshipOn())?()=>flagPanel(a,me):null,
    route:TRAVEL_ON?()=>routePane(a):null,
  };
  const foot=`<section class="flex flex-wrap items-center justify-end gap-2">
      ${confirmBtns('leave','Salir de la alianza',a.members.length===1?`Eres el último: la alianza desaparecerá.${flag?' '+FLAG_DISBAND_TXT:''} ¿Salir?`:`${flag?FLAG_LEAVE_TXT+' ':''}${founder?'El cargo de fundador pasará al más antiguo. ¿Salir?':'¿Salir de la alianza?'}`)}
      ${founder&&a.members.length>1?confirmBtns('disband','Disolver',`Se disolverá para todos.${flag?' '+FLAG_DISBAND_TXT:''} ¿Seguro?`):''}
    </section>`;
  return allianceLayout({top,panes,foot,tab:ui.tab,unread:!!a.unread,choose:flagshipOn()&&canRepick(a,me)});
}

// La pestaña Rumbo: la historia del sistema y los viajes. Con un salto o una votación en
// curso no se puede proponer nada, y lo que hay está encima de las pestañas: lo dice.
function routePane(a){
  const say=(txt)=>`<section class="panel p-4 sm:p-5"><div class="sys-label">Rumbo</div><p class="text-slate-400 text-sm mt-2">${txt}</p></section>`;
  const j=sailing(a);
  if(j) return say(`La alianza está saltando ${escapeHtml(sysPrep(sysOf(j.to),'a'))}. Al llegar podréis proponer capítulos y viajes.`);
  if(a.trip) return say('Hay una votación abierta, arriba. Cuando se cierre podréis proponer otro capítulo o viaje.');
  return (a.chapter?'':storyPanel(a))+tripPanel(a)||say('Desde aquí no hay ningún viaje que proponer.');
}

/* ---------- notificaciones push (docs/plan-notificaciones.md) ---------- */

// Bajo el chat, una vez por dispositivo: activar los avisos o explicar por qué aún no se puede.
function pushCard(){
  if(!askPush()) return '';
  const what=TRAVEL_ON?'cuando escriban en la alianza o haya una votación':'cuando escriban en la alianza';
  const box=(txt,btns)=>`<section class="panel p-4 sm:p-5"><div class="flex flex-wrap items-center gap-3"><p class="text-sm text-slate-300 flex-1 basis-56">${txt}</p><span class="flex gap-2 shrink-0">${btns}</span></div></section>`;
  if(push.status==='ios-install') return box(`Para recibir avisos ${what} en el iPhone, añade Commander a la pantalla de inicio: Compartir › Añadir a pantalla de inicio.`,
    `<button type="button" data-ally="push-later" class="${btn}">Entendido</button>`);
  return box(`¿Te aviso en este dispositivo ${what}?`,
    `<button type="button" data-ally="push-on" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-medium">Activar</button><button type="button" data-ally="push-later" class="${btn}">Ahora no</button>`);
}

/* ---------- viajes (docs/plan-viajes.md, fase 4; solo con TRAVEL_ON) ---------- */

const sailing=(a)=>a.jump&&a.jump.arrivesAt>Date.now()?a.jump:null;
// Dónde está una alianza (la tuya o la de una invitación): «en Canopo», «saltando a Zeta Reticuli».
function whereTxt(a){
  const to=a.jump?sailing(a)?.to:a.bound;
  return to?'saltando '+sysPrep(sysOf(to),'a'):sysPrep(sysOf(a.system),'en');
}
// Lo que pasa en tu partida si aceptas: el salto hasta ella (con las rutas que ella conoce) y
// la misión que se cancela.
function joinWarn(target,routes=[]){
  const from=state.ship.system;
  if(target===from) return '';
  const c=state.ship.contract;
  return [routeText(from,target,routes||[]),c?`Tu misión ${c.topic} se cancelará al zarpar: cobras la parte hecha.`:''].filter(Boolean).join(' ');
}
function inviteRoute(i){
  const w=joinWarn(allianceTarget(i),i.routes);
  return w?`<span class="block text-[12px] text-amber-200 mt-1">${escapeHtml(w)}</span>`:'';
}
function acceptBtn(i){
  if(TRAVEL_ON&&jumping()) return `<span class="mono text-[11px] text-slate-400">Estás saltando: podrás unirte al llegar</span>`;
  if(TRAVEL_ON&&refitting()) return `<span class="mono text-[11px] text-slate-400">Tu nave está en ${dockTxt()}: podrás unirte cuando salga</span>`;
  const label=TRAVEL_ON&&joinWarn(allianceTarget(i),i.routes)?'Unirme y zarpar':'Unirme';
  return `<button type="button" data-ally="accept" data-id="${i.allianceId}" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-medium">${label}</button>`;
}

const hoursLeft=(t)=>{ const h=Math.max(0,Math.ceil((t-Date.now())/36e5)); return h>=48?`${Math.round(h/24)} días`:h===1?'1 hora':`${h} horas`; };
const dayOf=(t)=>fDate(todayStr(new Date(t)));
// Rutas conocidas (docs/plan-rutas-conocidas.md): lo que dura un salto en las tarjetas,
// «salto de 4 días» o «ruta conocida · 9 h 36 min».
const lenLabel=(from,to,routes)=>{ const r=jumpRoute(from,to,routes||[]); return !r?'':r.known?'ruta conocida · '+durTxt(r.ms):'salto de '+plural(r.days,'día','días'); };
// La llegada de un salto corto, con la hora: «hoy a las 18:40», «mañana a las 9:05».
function arrivalTxt(t){
  const d=todayStr(new Date(t)), hm=new Date(t).toLocaleTimeString('es-ES',{hour:'numeric',minute:'2-digit'});
  const now=new Date(), tom=new Date(now); tom.setDate(tom.getDate()+1);
  return (d===todayStr(now)?'hoy':d===todayStr(tom)?'mañana':'el '+dayOf(t))+' a las '+hm;
}
const voteTag={yes:tag('SÍ','border-emerald-700 text-emerald-300'),no:tag('NO','border-red-800 text-red-300')};

// Navegación (docs/plan-navegacion.md, fase 3): lo que acortarían el salto los navegantes de la
// alianza si zarpan todos, con quién lo aporta. Vacío si no hay ninguno.
// Con la Astrometría de la nave insignia (ya con la alianza), su recorte se suma.
function navLine(a,t){
  const me=cloud.user.id, navs=a.members.map(m=>({m,nav:(m.id===me?shipCard():cleanCard(m.ship))?.nav||0})).filter(x=>x.nav), room=navFlagLv();
  const saved=navSavedMs(jumpRoute(t.from,t.to,a.routes||[])?.ms||0,navCut(navs.map(x=>x.nav),room));
  if(!saved) return '';
  const list=navs.map(x=>`${escapeHtml(x.m.name)} (${CREW_LV[x.nav-1].name})`), who=list.length>1?list.slice(0,-1).join(', ')+' y '+list.at(-1):list[0];
  const flag=room?`la Astrometría de la nave insignia (−${Math.round(FLAGSHIP_ROOMS.nav.jump[room-1]*100)} %)`:'';
  const by=[who&&`los navegantes de ${who}`,flag].filter(Boolean).join(' y ');
  return `<p class="text-[12px] text-cyan-300 mt-2">Navegación: si zarpáis todos, llegaréis ${savedTxt(saved)} antes, con ${by}.${who?' Solo cuentan las naves que zarpan.':''}</p>`;
}

function tripPanel(a){
  const me=cloud.user.id, j=sailing(a), t=a.trip;
  const saved=j?jumpSavedMs(jumpRoute(j.from,j.to,j.known?[routeOf(j.from,j.to)]:[])?.ms||0,j.departedAt,j.arrivesAt):0;
  if(j) return `<section class="panel p-4 sm:p-5 border-violet-800">
      <div class="sys-label">Viaje</div>
      <p class="text-sm text-violet-200 mt-2">La alianza salta ${escapeHtml(sysPrep(sysOf(j.to),'a'))}${j.known?' por ruta conocida':''}. Llegada ${j.known?arrivalTxt(j.arrivesAt):'el '+dayOf(j.arrivesAt)}${saved>=6e4?`, ${savedTxt(saved)} antes por Navegación`:''}.</p>
      <p class="text-slate-400 text-xs mt-1">Podréis proponer otro viaje al llegar.</p>
    </section>`;
  if(t&&t.kind==='chapter') return chapterVote(a,t);
  if(t){
    const mine=t.votes[me], by=a.members.find(m=>m.id===t.proposedBy), c=state.ship.contract;
    return `<section class="panel p-4 sm:p-5">
      <div class="sys-label">Viaje en votación</div>
      <h3 class="text-lg font-bold mt-1.5">Viaje ${escapeHtml(sysPrep(sysOf(t.to),'a'))}</h3>
      <p class="mono text-[11px] text-slate-400 mt-0.5">propuesto por ${escapeHtml(by?.name||'alguien que ya no está')} · ${lenLabel(t.from,t.to,a.routes)} · se cierra en ${hoursLeft(t.closesAt)}</p>
      ${sysOf(t.to).desc?`<p class="text-sm text-slate-300 mt-2">${escapeHtml(sysOf(t.to).desc)}</p>`:''}
      ${navLine(a,t)}
      <ul class="mt-3 space-y-1.5">${a.members.map(m=>`<li class="flex items-center gap-2 text-sm"><span class="text-slate-100 break-words min-w-0">${escapeHtml(m.name)}</span>${m.id===a.founderId?tag('FUNDADOR','border-amber-700 text-amber-300'):''}${t.votes[m.id]?voteTag[t.votes[m.id]]:'<span class="mono text-[11px] text-slate-500">sin votar</span>'}</li>`).join('')}</ul>
      ${voteRow(t,me,'Sí, viajo','viajas')}
      ${mine==='yes'&&c?`<p class="text-[12px] text-amber-200 mt-3">Tu misión ${escapeHtml(c.topic)} se cancelará al zarpar: cobras la parte hecha.</p>`:''}
      <p class="text-slate-400 text-xs mt-3">${founderRule(a,t,me,'viaje')}Si todos dicen que sí, zarpáis en ese momento; si más de la mitad dice que no, se cancela. Al cerrarse, si el fundador ha dicho que sí, zarpan los del sí: quien diga que no o no vote se queda ${escapeHtml(sysPrep(sysOf(t.from),'en'))} y sale de la alianza.</p>
    </section>`;
  }
  // Orden de las tarjetas de destino en la pantalla de viajes de la alianza.
  const TRIP_ORDER=['umbral','canopo','betelgeuse','zeta'];
  const rank=(id)=>{ const i=TRIP_ORDER.indexOf(id); return i<0?TRIP_ORDER.length:i; };
  const dest=destinations(a.system).slice().sort((x,y)=>rank(x.id)-rank(y.id));
  if(!dest.length) return '';
  if(a.chapter) return `<section class="panel p-4 sm:p-5"><div class="sys-label">Viajar</div><p class="text-slate-400 text-xs mt-2">Podréis proponer viajes cuando termine el capítulo en curso.</p></section>`;
  const solo=a.members.length===1;
  const cards=dest.map(d=>{
    const h=holoOf(d.id), name=d.art+d.name;
    return `<li class="holo" style="--c:${h.c}">${holoScene(d.id)}
      <div class="relative flex flex-col gap-3 p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0 flex-1 basis-48">
            <div class="mono text-[11px] tracking-[.15em] uppercase" style="color:var(--c)">${h.code?h.code+' · ':''}${lenLabel(a.system,d.id,a.routes)}</div>
            <div class="text-lg font-semibold tracking-wide uppercase text-slate-100 mt-0.5">${escapeHtml(name[0].toUpperCase()+name.slice(1))}</div>
          </div>
          <div class="holo-read">${yardLines(d)}</div>
        </div>
        ${d.desc?`<p class="holo-desc">${escapeHtml(d.desc)}</p>`:''}
        <div class="flex flex-wrap items-end gap-2">
          <div class="holo-read">${marketLines(d)}</div>
          ${jumping()||refitting()?'':`<span class="ml-auto">${confirmBtns('trip:'+d.id,'Proponer',solo?'Vas solo: zarpas al momento. ¿Seguro?':'¿Proponer este viaje?',true)}</span>`}
        </div>
      </div>
    </li>`;}).join('')+signalCard(signalFrom(a.system,a.story||state.ship.story,a.endings?.aqueron),a.system,solo,a.routes);
  return `<section class="panel p-4 sm:p-5">
      <div class="sys-label">Viajar</div>
      <p class="text-slate-400 text-xs mt-2">${jumping()?'Podrás proponer viajes cuando llegues.':refitting()?`Podrás proponer viajes cuando tu nave salga ${fromDock()}.`:`Cualquier miembro propone un viaje y la alianza vota durante 3 días; sin el sí del fundador no se viaja. Viajar es mudarse: ${a.system==='madre'?'para volver hará falta otro viaje.':'desde aquí solo se vuelve al Sistema Madre.'} La primera ida y la primera vuelta de cada ruta duran el salto entero; después, la ruta es conocida y el salto dura una décima parte.`}</p>
      <ul class="mt-3 space-y-2">${cards}</ul>
    </section>`;
}

// La nota de la tarjeta de la señal fuera del Sistema Madre.
const SIGNAL_AWAY='Desde aquí el escáner la capta, pero el salto solo sale del Sistema Madre.';
// La señal de Aquerón (core/aqueron.js): una tarjeta más en la lista de destinos,
// que se descubre con las pistas; el dibujo también (ui/holo-art.js). Las
// lecturas del escáner van siempre debajo del nombre, en el mismo sitio en todas
// las etapas. Con las cuatro pistas ya dice cuánto dura el salto y se puede proponer.
// Fuera del Sistema Madre (`away`) se ve igual, con una nota y sin botón: el salto sale de allí.
function signalCard(s,from,solo,routes=[]){
  if(!s) return '';
  const id=s.n<CLUES_NEEDED?'aqueron-'+s.n:'aqueron', h=holoOf(id);
  const salto=s.jump&&!s.away?lenLabel(from,s.id,routes):'salto '+s.salto;
  return `<li class="holo" style="--c:${h.c}">${holoScene(id)}
      <div class="relative flex flex-col gap-3 p-4">
        <div>
          <div class="mono text-[11px] tracking-[.15em] uppercase" style="color:var(--c)">${escapeHtml(s.code)} · ${escapeHtml(salto)}</div>
          <div class="text-lg font-semibold tracking-wide uppercase text-slate-100 mt-0.5">${escapeHtml(s.name)}</div>
        </div>
        <div class="holo-read self-start">${escapeHtml('señal'.padEnd(13)+s.senal)+'\n'+escapeHtml('coordenadas'.padEnd(13)+s.coords)}</div>
        ${s.quote?`<p class="holo-desc italic">«${escapeHtml(s.quote)}»</p>`:''}
        <p class="holo-desc">${escapeHtml(s.desc)}</p>
        ${s.away?`<p class="text-[12px] text-cyan-200">${SIGNAL_AWAY}</p>`:''}
        ${s.jump&&!s.away&&!jumping()&&!refitting()?`<div class="flex"><span class="ml-auto">${confirmBtns('trip:'+s.id,'Proponer',solo?'Vas solo: zarpas al momento. ¿Seguro?':'¿Proponer este viaje?',true)}</span></div>`:''}
      </div>
    </li>`;
}

// Lecturas del holograma de un destino. Los multiplicadores son sobre el precio
// de siempre (el del Sistema Madre): ×3 ¢ es que allí cuesta el triple.
const mult=(v)=>'×'+String(v).replace('.',',')+' ¢';
const line=(k,v)=>escapeHtml(k.padEnd(11)+v);
function marketLines(sys){
  const ls=MATS.map(k=>[RES[k].name.toLowerCase(),marketMult(sys,k)]).filter(([,v])=>v!==1)
    .map(([k,v])=>line(k,v===0?'no se comercia':mult(v)));
  return (ls.length?ls:[line('mercado','precios de siempre')]).join('\n');
}
function yardLines(sys){
  return [line('astillero',mult(sys.yard.mult)),
    ...sys.yard.closed.map(k=>line(MODS[k]?.name.toLowerCase()||k,'sin mejoras')),
    ...(sys.story.length?[line('historia',plural(sys.story.length,'capítulo','capítulos'))]:[])].join('\n');
}

/* ---------- capítulos de historia en grupo (fase 6; solo con TRAVEL_ON) ---------- */

const chTitle=(sys,n,e=null)=>escapeHtml(chapterOf(sys,n,e)?.title||(e?'':'El final'));
const finaleTag=(sys,n)=>isFinale(sys,n)?tag('CAPÍTULO FINAL','border-amber-600 text-amber-300'):'';
const quotaTxt=(sys,n)=>`${chapterPts(sys,n)} puntos de esfuerzo por cada uno que vaya`;
// La regla de historia del capítulo y cuántas señales trae (docs/plan-viajes.md, «Capítulos jugables»).
function ruleTxt(ch){
  const rules=(ch?.traits||[]).filter(k=>TRAITS[k]?.kind==='story'), n=ch?.events?.length||0;
  if(!rules.length&&!n) return '';
  return `<div class="flex flex-col gap-1 mt-2">${rules.map(k=>`<div class="flex flex-wrap items-center gap-x-2 gap-y-1">${tag(TRAITS[k].name.toUpperCase(),'border-violet-600 text-violet-300')}<span class="mono text-[11px] text-slate-400">${TRAITS[k].desc}</span></div>`).join('')}
    ${n?`<div class="mono text-[11px] text-slate-400">${n===1?'Trae una señal':`Trae ${n} señales`} por el camino: cada uno decide qué hace su nave.</div>`:''}</div>`;
}

// El capítulo siguiente de la alianza, para proponerlo.
function storyPanel(a){
  const sys=sysOf(a.system), total=Math.max(sys.story?.length||0,sys.finale||0);   // Aquerón: el final no está en `story`
  if(!total) return '';
  const done=a.story?.[a.system]||0, n=done+1;
  if(n>total) return `<section class="panel p-4 sm:p-5"><div class="sys-label">Historia</div><p class="text-sm text-slate-300 mt-2">La alianza ha completado la historia ${escapeHtml(sysPrep(sys,'de'))}${a.endings?.[a.system]&&chapterOf(a.system,total,a.endings[a.system])?` con «${chTitle(a.system,total,a.endings[a.system])}»`:''}.</p>${rereadBtn(a.system,'mt-3')}</section>`;
  const ch=chapterOf(a.system,n), solo=a.members.length===1, away=state.ship.system!==a.system||jumping(), dock=refitting();
  if(!ch) return sys.endings?.length?finalePanel(a,sys,n,total,solo,away,dock):'';
  return `<section class="panel p-4 sm:p-5 border-violet-900">
      <div class="sys-label">Historia ${escapeHtml(sysPrep(sys,'de'))}</div>
      <div class="flex flex-wrap items-center gap-2 mt-1.5"><h3 class="text-lg font-bold">Capítulo ${n} de ${total}: ${escapeHtml(ch.title)}</h3>${finaleTag(a.system,n)}</div>
      <p class="text-sm text-slate-300 mt-1">${escapeHtml(ch.flavor)}</p>
      <p class="mono text-[11px] text-slate-400 mt-1">${quotaTxt(a.system,n)}</p>
      ${ruleTxt(ch)}
      <div class="flex flex-wrap items-center gap-2 mt-3">
        ${away||dock?`<span class="mono text-[11px] text-slate-400">${dock?`Podrás proponerlo cuando tu nave salga ${fromDock()}.`:'Podrás proponerlo cuando llegues.'}</span>`:confirmBtns('chapter','Proponer capítulo',solo?'Vas solo: sales al momento. ¿Seguro?':'¿Proponer este capítulo?',true)}
      </div>
      <p class="text-slate-400 text-xs mt-3">Los capítulos son de toda la alianza: se votan como un viaje y los que dicen que sí reúnen una sola cuota entre todos. Quien no va sigue en la alianza, y la historia avanza para todos.</p>
      ${rereadBtn(a.system,'mt-3')}
    </section>`;
}
// El final de Aquerón, en dos versiones (docs/plan-aqueron.md, fase 4): no se vota, cada
// uno elige el suyo. Quien lo propone elige ya; los demás, en la votación (chapterVote).
const raceRule=(sys,n)=>`Salen los dos grupos a la vez, cada uno con ${chapterPts(sys,n)} puntos de esfuerzo por persona, y el primero que reúne su cuota decide cómo acaba la historia. El otro grupo cobra la parte hecha. Quien no va sigue en la alianza y lee el final.`;
function finalePanel(a,sys,n,total,solo,away,dock){
  const opts=sys.endings.map(m=>`<li class="rounded-lg border border-violet-900 bg-violet-950/20 p-3">
        <div class="text-sm font-semibold text-violet-100">${escapeHtml(m.title)}</div>
        <p class="text-sm text-slate-300 mt-0.5">${escapeHtml(m.flavor)}</p>
        ${ruleTxt(m)}
        ${away||dock?'':`<div class="flex mt-2">${confirmBtns('chapter:'+m.ending,'Proponer y elegir «'+escapeHtml(m.verb)+'»',solo?'Vas solo: sales al momento. ¿Seguro?':'¿Proponer el final y elegir este?',true)}</div>`}
      </li>`).join('');
  return `<section class="panel p-4 sm:p-5 border-violet-900">
      <div class="sys-label">Historia ${escapeHtml(sysPrep(sys,'de'))}</div>
      <div class="flex flex-wrap items-center gap-2 mt-1.5"><h3 class="text-lg font-bold">Capítulo ${n} de ${total}: el final</h3>${finaleTag(a.system,n)}</div>
      <p class="text-sm text-slate-300 mt-1">El final no se vota: cada uno elige el suyo. Quien lo propone elige ya, y los demás tienen 3 días para elegir o quedarse.</p>
      <ul class="mt-3 space-y-2">${opts}</ul>
      ${away||dock?`<p class="mono text-[11px] text-slate-400 mt-3">${dock?`Podrás proponerlo cuando tu nave salga ${fromDock()}.`:'Podrás proponerlo cuando llegues.'}</p>`:''}
      <p class="text-slate-400 text-xs mt-3">${raceRule(a.system,n)}</p>
      ${rereadBtn(a.system,'mt-3')}
    </section>`;
}
// Lo que ya has vivido de esa historia, en la Crónica (features/chronicle.js).
const rereadBtn=(sys,cls='')=>hasChronicle(sys)?`<button type="button" data-ally="chronicle" data-id="${sys}" class="${btn} ${cls}">Releer la historia en la Crónica</button>`:'';

function chapterVote(a,t){
  if(t.endings&&sysOf(t.to).endings?.length&&isFinale(t.to,t.chapter)) return raceVote(a,t);
  const me=cloud.user.id, mine=t.votes[me], by=a.members.find(m=>m.id===t.proposedBy), c=state.ship.contract, sys=t.to, ch=chapterOf(sys,t.chapter);
  return `<section class="panel p-4 sm:p-5 border-violet-900">
      <div class="sys-label">Capítulo en votación</div>
      <div class="flex flex-wrap items-center gap-2 mt-1.5"><h3 class="text-lg font-bold">Capítulo ${t.chapter}: ${chTitle(sys,t.chapter)}</h3>${finaleTag(sys,t.chapter)}</div>
      <p class="mono text-[11px] text-slate-400 mt-0.5">propuesto por ${escapeHtml(by?.name||'alguien que ya no está')} · se cierra en ${hoursLeft(t.closesAt)}</p>
      ${ch?`<p class="text-sm text-slate-300 mt-2">${escapeHtml(ch.flavor)}</p>`:''}
      <p class="mono text-[11px] text-slate-400 mt-1">${quotaTxt(sys,t.chapter)}</p>
      ${ruleTxt(ch)}
      <ul class="mt-3 space-y-1.5">${a.members.map(m=>`<li class="flex items-center gap-2 text-sm"><span class="text-slate-100 break-words min-w-0">${escapeHtml(m.name)}</span>${m.id===a.founderId?tag('FUNDADOR','border-amber-700 text-amber-300'):''}${t.votes[m.id]?voteTag[t.votes[m.id]]:'<span class="mono text-[11px] text-slate-500">sin votar</span>'}</li>`).join('')}</ul>
      ${voteRow(t,me,'Sí, voy','vas')}
      ${mine==='yes'&&c&&!isGroup(c)?`<p class="text-[12px] text-amber-200 mt-3">Tu misión ${escapeHtml(c.topic)} se cancelará al salir: cobras la parte hecha.</p>`:''}
      <p class="text-slate-400 text-xs mt-3">${founderRule(a,t,me,'capítulo')}Si todos dicen que sí, salís en ese momento; si más de la mitad dice que no, se cancela. Al cerrarse, si el fundador ha dicho que sí, salen los del sí. Quien diga que no o no vote se queda ${escapeHtml(sysPrep(sysOf(sys),'en'))} y sigue en la alianza.</p>
    </section>`;
}

// La elección del final: cada uno elige una versión o no ir. Quien lo propuso también
// puede cambiar de versión; para echarse atrás, retira la propuesta.
function raceVote(a,t){
  const me=cloud.user.id, sys=sysOf(t.to), by=a.members.find(m=>m.id===t.proposedBy), c=state.ship.contract;
  const pick=(id)=>t.votes[id]==='yes'?t.endings[id]||null:t.votes[id]==='no'?'no':null, mine=pick(me);
  const verOf=(e)=>sys.endings.find(m=>m.ending===e);
  const choice=(id)=>{ const p=pick(id); return !p?'<span class="mono text-[11px] text-slate-500">sin elegir</span>'
    :p==='no'?tag('NO VA','border-slate-600 text-slate-400'):tag(escapeHtml(verOf(p)?.verb.toUpperCase()||p),'border-violet-600 text-violet-200'); };
  const b=(v,e,label)=>{ const on=e?mine===e:mine==='no';
    return `<button type="button" data-ally="vote" data-vote="${v}" ${e?`data-ending="${e}"`:''} data-id="${t.id}" aria-pressed="${on}" class="${on?'btn-primary font-medium':btn} h-11 px-4 rounded-lg text-sm">${escapeHtml(label)}</button>`; };
  const mineBy=t.proposedBy===me;
  return `<section class="panel p-4 sm:p-5 border-violet-900">
      <div class="sys-label">El final de la historia ${escapeHtml(sysPrep(sys,'de'))}</div>
      <div class="flex flex-wrap items-center gap-2 mt-1.5"><h3 class="text-lg font-bold">Capítulo ${t.chapter}: cada uno elige</h3>${finaleTag(t.to,t.chapter)}</div>
      <p class="mono text-[11px] text-slate-400 mt-0.5">propuesto por ${escapeHtml(by?.name||'alguien que ya no está')} · se cierra en ${hoursLeft(t.closesAt)}</p>
      <ul class="mt-3 space-y-2">${sys.endings.map(m=>`<li class="text-sm"><span class="font-semibold text-violet-100">${escapeHtml(m.title)}</span><span class="text-slate-300"> · ${escapeHtml(m.flavor)}</span>${ruleTxt(m)}</li>`).join('')}</ul>
      <ul class="mt-3 space-y-1.5">${a.members.map(m=>`<li class="flex items-center gap-2 text-sm"><span class="text-slate-100 break-words min-w-0">${escapeHtml(m.name)}</span>${m.id===a.founderId?tag('FUNDADOR','border-amber-700 text-amber-300'):''}${choice(m.id)}</li>`).join('')}</ul>
      <div class="flex flex-wrap items-center gap-2 mt-4">${sys.endings.map(m=>b('yes',m.ending,m.verb)).join('')}${mineBy?'':b('no',null,'No voy')}
        ${mineBy?`<span class="ml-auto">${confirmBtns('withdraw','Retirar propuesta','¿Retirar la propuesta?')}</span>`:''}</div>
      ${mine&&mine!=='no'&&c&&!isGroup(c)?`<p class="text-[12px] text-amber-200 mt-3">Tu misión ${escapeHtml(c.topic)} se cancelará al salir: cobras la parte hecha.</p>`:''}
      <p class="text-slate-400 text-xs mt-3">Si todos han elegido, salís en ese momento; si no, al cerrarse. Nadie tiene la última palabra, tampoco el fundador. ${raceRule(t.to,t.chapter)}</p>
    </section>`;
}

// El capítulo en curso: la barra de todos y lo que lleva cada uno. Lo tuyo,
// de tu partida, que puede ir por delante de lo enviado. En la carrera del final,
// un panel por grupo.
function chapterPanel(a){
  const list=a.chapters?.length?a.chapters:[a.chapter];
  return list.map(ch=>chapterBox(ch,list.length>1)).join('');
}
function chapterBox(ch,race){
  const me=cloud.user.id, c=state.ship.contract, mineLocal=isGroup(c)&&c.group===ch.id;
  const pts=(m)=>m.id===me&&mineLocal?Math.min(c.progress,ch.quota):m.points;
  const total=Math.round(ch.crew.reduce((s,m)=>s+pts(m),0)*100)/100, pct=Math.min(100,Math.round(total/ch.quota*100));
  const going=ch.crew.some(m=>m.id===me&&!m.left);
  return `<section class="panel p-4 sm:p-5 border-violet-800">
      <div class="sys-label">${race?'La carrera del final':'Capítulo en curso'}</div>
      <div class="flex flex-wrap items-center gap-2 mt-1.5"><h3 class="text-lg font-bold">Capítulo ${ch.chapter}: ${chTitle(ch.system,ch.chapter,ch.ending||null)}</h3>${finaleTag(ch.system,ch.chapter)}</div>
      ${ruleTxt(chapterOf(ch.system,ch.chapter,ch.ending||null))}
      <div class="flex items-center gap-2 mt-3">
        <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Progreso del capítulo" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-violet-400 rounded-full" style="width:${pct}%"></div></div>
        <span class="mono text-sm text-violet-200">${fmtPts(total)}/${ch.quota}</span>
      </div>
      <ul class="mt-3 space-y-1.5">${ch.crew.map(m=>`<li class="flex items-center gap-2 text-sm"><span class="text-slate-100 break-words min-w-0">${escapeHtml(m.name)}</span>${m.id===me?tag('TÚ','border-cyan-800 text-cyan-300'):''}<span class="mono text-[11px] ml-auto ${m.left?'text-slate-500':'text-slate-300'}">${fmtPts(pts(m))} puntos${m.left?' · abandonó':''}</span></li>`).join('')}</ul>
      <p class="text-slate-400 text-xs mt-3">${race?(going?'Lo que haces suma a la barra de tu grupo. Si la llenáis antes que el otro, decidís el final y cada uno cobra la paga entera; si el otro llega antes, cobráis la parte hecha.':'No vas en este grupo. El primero que reúna su cuota decide el final.')
        :going?'Lo que haces suma a la barra de todos. Termina para todos a la vez, al reunir la cuota, y cada uno cobra la paga entera.':'No vas en este capítulo. Cuando termine, la historia avanza para toda la alianza.'}</p>
    </section>`;
}
const fmtPts=(v)=>String(Math.round(v*10)/10).replace('.',',');

const CHAPTER_TOAST={ go:'La alianza sale al capítulo: ¡en marcha!', back:'Vuelves al capítulo de la alianza', done:'Capítulo completado ✓', cancel:'El capítulo se ha cancelado', gone:'Ya no vas en el capítulo', lost:'Otro grupo ha llegado antes: cobras la parte hecha' };
// Lo que hace tu partida con la foto: si la alianza zarpó contigo dentro, saltas
// con ella; si salió a un capítulo contigo, sales; si terminó, cobras.
function followAlliance(){
  if(!TRAVEL_ON||!cloud.user||ally.status!=='ready') return;
  const a=ally.data&&ally.data.alliance;
  if(!a){ if(leftAlliance()){ save(); render(); toast(CHAPTER_TOAST.gone); } return; }
  const me=a.members.find(m=>m.id===cloud.user.id); if(!me) return;
  const had=state.ship.trip, hadCh=state.ship.chapter, hadR=state.ship.routes;
  const jumped=followJump(a.jump,me.joinedAt);
  if(jumped) checkContractEnd();   // con la app cerrada puede que ya hayáis llegado
  const ev=followChapter(a,cloud.user.id);
  if(jumped||ev){ save(); render(); }
  else if(state.ship.trip!==had||state.ship.chapter!==hadCh||state.ship.routes!==hadR) save();
  if(jumped) toast('La alianza zarpa '+sysPrep(sysOf(a.jump.to),'a'));
  if(CHAPTER_TOAST[ev]) toast(CHAPTER_TOAST[ev],ev==='done'?'win':undefined);
}
// Tus puntos del capítulo: se envía tu total cuando no coincide con lo que sabe
// el servidor. Sin conexión esperan en la partida (son el avance del contrato).
// «del muelle orbital» o «del hangar de la nave insignia»
const fromDock=()=>'d'+dockTxt();
let pushing=false;
async function syncChapter(){
  if(!TRAVEL_ON||pushing||!cloud.user||ally.status!=='ready') return;
  const send=pointsToSend(ally.data.alliance,cloud.user.id); if(!send) return;
  pushing=true;
  const res=await allyAct('/chapter/progress',send);
  pushing=false;
  if(!res.ok&&res.error==='network') return;
  if(!res.ok) await loadAlly();
  followAlliance();
  if(uiMode==='alliance') renderAlliance();
}

// Recién entrado: si la alianza está en otro sistema, saltas hasta ella.
function afterJoin(){
  if(!TRAVEL_ON) return;
  const a=ally.data&&ally.data.alliance; if(!a) return;
  const had=state.ship.trip, j=joinAlliance(a);
  if(j){ save(); render(); toast('Zarpas '+sysPrep(sysOf(j.to),'a')+' para reunirte con la alianza'); }
  else if(state.ship.trip!==had) save();
}

// La nave de un miembro: el dibujo, como lo ve su dueño, en pequeño. Solo se mira: tocarla no hace nada.
function shipThumb(card,id){
  return `<span class="shrink-0 overflow-hidden rounded-[10px] bg-[#0b1322]" style="width:76px;height:76px" aria-hidden="true">${shipArtFor(card,'m'+String(id).replace(/[^\w-]/g,''))}</span>`;
}
// El nombre de la nave y su casco, y dónde está: sin progreso ni tiempos.
const WHERE={home:['text-emerald-300','bg-emerald-400'],away:['text-cyan-200','bg-cyan-400'],refit:['text-cyan-200','bg-cyan-400'],jump:['text-violet-300','bg-violet-400'],orbit:['text-violet-300','bg-violet-400']};
function shipLines(card){
  const r=card.refit, hull=r?(r.back?`${HULLS[r.to].name} → ${HULLS[r.from].name}`:`${HULLS[r.from].name} → ${HULLS[r.to].name}`):HULLS[card.hull].name;
  const where={home:()=>{ const t=sysPrep(sysOf(card.system),'en'); return t[0].toUpperCase()+t.slice(1); },away:()=>'En misión',orbit:()=>'En un capítulo de la historia',
    jump:()=>'Saltando '+sysPrep(sysOf(card.to),'a'),refit:()=>'En '+dockTxt(card.system)}[card.scene](), [tc,dc]=WHERE[card.scene];
  return `<span class="mono text-[11px] text-slate-400 break-words">${card.name?`${escapeHtml(card.name)} (${escapeHtml(hull)})`:escapeHtml(hull)}</span>
        <span class="flex items-center gap-1.5 mono text-[11px] ${tc}"><span class="w-1.5 h-1.5 rounded-full shrink-0 ${dc}" aria-hidden="true"></span>${escapeHtml(where)}</span>`;
}
// La salud de la nave (docs/plan-impactos-tramos.md, fase 4): solo el estado medio de sus módulos
// construidos, con los colores del esquema de la nave. Cómo está cada módulo no se enseña.
// En la nave dañada de otro, tocarla abre la reparación (repairHtml).
const healthBar=(pct,w)=>`<span class="block ${w} h-1.5 rounded-full bg-slate-800 overflow-hidden shrink-0" aria-hidden="true"><span class="block h-full rounded-full ${condBar(pct)}" style="width:${pct}%"></span></span>`;
function healthHtml(card,m,canRepair){
  const h=cardHealth(card); if(!h) return '';
  const inner=`<span class="mono text-[11px] text-slate-400">Salud</span>${healthBar(h.pct,'w-16 sm:w-24')}<span class="mono text-xs tabular-nums text-slate-300 whitespace-nowrap">${h.pct} %</span>`;
  if(!canRepair) return `<span class="flex items-center gap-2 min-h-[28px]" aria-label="Salud de la nave: ${h.pct} por ciento">${inner}</span>`;
  const open=ui.repairFor===m.id;
  return `<button type="button" data-ally="repair-open" data-id="${m.id}" aria-expanded="${open}" class="self-start flex items-center gap-2 min-h-[44px] -my-1.5 pr-1 rounded-md text-left hover:text-cyan-200" aria-label="Salud de la nave: ${h.pct} por ciento. Reparar">${inner}<span class="mono text-[11px] text-cyan-300 whitespace-nowrap" aria-hidden="true">Reparar ${open?'▾':'›'}</span></button>`;
}

// Reparar la nave de otro miembro (docs/plan-impactos-tramos.md, fase 5): al mismo precio que
// la tuya. Tocar su salud abre las cantidades; tocar una paga y la envía, y en su nave se
// reparan primero los módulos más dañados. Lo que le falta sale de su tarjeta: el servidor
// vuelve a mirarlo y devuelve lo que no haga falta.
const canRepair=(m,card,me)=>m.id!==me&&!!card&&cardMissing(card)>0;
function repairHtml(m,card){
  if(ui.repairFor!==m.id) return '';
  const opts=allyRepairOpts(cardMissing(card)).map(o=>`<button type="button" data-ally="repair" data-id="${m.id}" data-pts="${o.pts}" class="${o.ok?'btn-primary font-medium h-11 px-3 rounded-lg text-sm':btn+' opacity-50 cursor-not-allowed'}" ${o.ok?'':'disabled'} aria-label="Reparar ${o.pts} puntos por ${o.mc} megacréditos">${o.all?'Todo · ':''}+${o.pts} pts · ${fmtN(o.mc)} ¢</button>`).join('');
  return `<span class="basis-full flex flex-col gap-2 rounded-lg border border-slate-700 p-3">
        <span class="text-sm text-slate-300">Repara la nave de ${escapeHtml(m.name)}: primero se arreglan sus módulos más dañados. Cuesta lo mismo que reparar tu nave: tienes ${fmtN(state.wallet.mc)} ¢.</span>
        <span class="flex flex-wrap gap-2">${opts}<button type="button" data-ally="repair-close" class="${btn}">Cancelar</button></span>
      </span>`;
}
async function sendRepair(id,pts){
  if(ui.busy) return;
  const m=ally.data?.alliance?.members.find(x=>x.id===id); if(!m) return;
  if(payAllyRepair(pts)==null){ toast('No te llega el dinero'); return renderAlliance(); }
  save();
  ui.busy=true;
  const r=await allyAct('/repair',{to:id,pts});
  ui.busy=false; ui.repairFor=null;
  const got=r.ok?Math.max(0,Math.min(pts,Math.floor(+r.res?.repaired||0))):0, mc=settleAllyRepair(pts,got);
  save(); render();
  if(got) toast(`Has reparado la nave de ${m.name}: +${got} ${got===1?'punto':'puntos'} · ${fmtN(mc)} ¢`);
  else { toast(`${REPAIR_ERR[r.error]||ERR[r.error]||ERR.network} No se te cobra nada.`); if(r.error!=='network') await loadAlly(); }
  renderAlliance();
}

const STATUS={member:'Ya está en tu alianza',invited:'Invitado',taken:'En otra alianza'};
function paintResults(){
  const box=document.getElementById('allyResults'); if(!box) return;
  if(ui.searchErr){ box.innerHTML=`<p class="text-sm text-red-300">${ERR[ui.searchErr]||ERR.network}</p>`; return; }
  if(!ui.results){ box.innerHTML=''; return; }
  if(!ui.results.length){ box.innerHTML=`<p class="text-sm text-slate-400">Ningún comandante empieza por «${escapeHtml(ui.q.trim())}».</p>`; return; }
  box.innerHTML=`<ul class="space-y-2">${ui.results.map(u=>`<li class="${row}">
      <span class="min-w-0 flex-1 basis-40 text-sm text-slate-100 break-words">${escapeHtml(u.name)}</span>
      ${u.status==='free'
        ? `<button type="button" data-ally="invite" data-id="${u.id}" class="btn-primary h-11 px-3.5 rounded-lg text-sm font-medium">Invitar</button>`
        : `<span class="mono text-[11px] text-slate-400">${STATUS[u.status]||''}</span>`}
    </li>`).join('')}</ul>`;
}

function onSearchInput(v){
  ui.q=v; ui.searchErr=null; clearTimeout(ui.searchTimer);
  const q=v.trim(), seq=++ui.searchSeq;
  if(q.length<3){ ui.results=null; paintResults(); return; }
  ui.searchTimer=setTimeout(()=>runSearch(q,seq),300);
}
async function runSearch(q,seq){
  const res=await searchPlayers(q);
  if(seq!==ui.searchSeq) return;       // ya se ha escrito otra cosa
  ui.results=res.results||null; ui.searchErr=res.error||null;
  paintResults();
}

async function act(path,body,done){
  if(ui.busy) return;
  ui.busy=true;
  const res=await allyAct(path,body);
  ui.busy=false; ui.confirm=null;
  if(!res.ok){
    toast(ERR[res.error]||ERR.network);
    // Lo que se ve ya no es verdad (otro se adelantó): se vuelve a pedir.
    if(res.error!=='network'&&res.error!=='throttled') await loadAlly();
  } else if(done) toast(done);
  followAlliance();
  syncFlag();         // al salir o al disolver, la copia de la nave insignia se borra
  renderAlliance();
  return res.ok;
}

// Cada minuto, con la vista a la vista: al llegar un salto (el de la alianza o el de la nave
// insignia que iba de camino) la vista se vuelve a pintar entera aunque la foto no cambie: el
// túnel se va, la cabecera dice dónde estáis, vuelven los viajes y las miniaturas se ponen al día
// (liveCard). Si no, solo baja la cuenta atrás de la nave insignia.
function tickAlliance(){
  if(uiMode!=='alliance'||document.hidden||ally.status!=='ready'||!ally.data?.alliance) return;
  if(allyPhase(ally.data.alliance)!==ui.phase) renderAlliance();
  else paintFlagClock();
}

// Entrar en la vista, volver a la app o cambiar de cuenta: se pide la foto y
// se repinta solo si cambió, para no pisar el buscador.
export async function refreshAlliance(){
  if(!ui.known) return;
  refreshPush();   // con la misma cuenta ya mirada no hace nada
  if(!cloud.user){ ui.confirm=null; resetSearch(); renderAlliance(); return; }
  const pending=loadAlly();
  if(ally.status==='loading') renderAlliance();
  const changed=await pending;
  paintDots();                    // sin leer: cambia sin que cambie nada más
  followAlliance();               // la alianza zarpó (quizá con la app cerrada)
  shareSync();                    // y lo tuyo: hitos en cola y tu nave, si no están al día
  if(changed){
    renderAlliance();
    // Los resultados dicen quién está invitado o dentro: con la foto nueva ya no valen.
    const q=ui.q.trim(); if(q.length>=3&&document.getElementById('allySearch')) runSearch(q,++ui.searchSeq);
  } else tickAlliance();   // la foto es la misma, pero quizá ya habéis llegado (al volver a la app)
}

// Al entrar en la vista: primero lo que ya se sabe, y de fondo lo que haya cambiado.
export function enterAlliance(){ renderAlliance(); return refreshAlliance(); }
// main.js lo llama cuando initCloud() ha terminado de preguntar quién eres.
export function allianceBoot(){ ui.known=true; return refreshAlliance(); }

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  const body=document.getElementById('allianceBody');
  // La foto de la alianza se mira de vez en cuando: fuera de la vista, para el
  // punto de aviso; dentro, para ver cómo van las naves de los demás. El chat va aparte.
  setInterval(()=>{ if(cloud.user&&!document.hidden) refreshAlliance(); },BG_POLL_MS);
  setInterval(tickAlliance,60000);
  onShareSync(syncChapter);
  onPush(()=>{ if(uiMode==='alliance') renderAlliance(); });   // la tarjeta de avisos aparece o se va
  initFlag(body,{ rerender:renderAlliance, reload:loadAlly, open:()=>showAllyTab('flag') });
  initChat(body,{
    onGone:()=>{ toast('Ya no estás en esa alianza'); refreshAlliance(); },   // expulsado o disuelta
    onRoster:refreshAlliance,                                                // alguien ha entrado o salido
  });
  // Las pestañas: tocándolas o, con el foco en una, con las flechas, Inicio y Fin.
  body.addEventListener('click',e=>{ const t=e.target.closest('[data-allytab]'); if(t) showAllyTab(t.dataset.allytab,true); });
  body.addEventListener('keydown',e=>{
    const t=e.target instanceof Element&&e.target.closest('[data-allytab]'); if(!t) return;
    const ids=[...body.querySelectorAll('[data-allytab]')].map(x=>x.dataset.allytab), next=tabKey(t.dataset.allytab,e.key,ids);
    if(next){ e.preventDefault(); showAllyTab(next,true); }
  });
  body.addEventListener('click',async e=>{
    const b=e.target.closest('[data-ally]'); if(!b) return;
    const a=b.dataset.ally, id=b.dataset.id;
    if(a==='login') return openAuthModal('login');
    if(a==='retry'){ ally.data=null; return refreshAlliance(); }
    if(a==='chronicle') return openChronicle(id);
    if(a==='push-on'){ const r=await enablePush(); toast(PUSH_RESULT[r]||PUSH_RESULT.error); if(r!=='on') dismissPushAsk(); return renderAlliance(); }
    if(a==='push-later'){ dismissPushAsk(); return renderAlliance(); }
    if(a==='manage'){ if(ui.manage) endManage(); else ui.manage=true; renderAlliance(); return document.querySelector('[data-ally="manage"]')?.focus(); }
    if(a==='ask'){ ui.confirm=b.dataset.key; return renderAlliance(); }
    if(a==='no'){ ui.confirm=null; return renderAlliance(); }
    if(a==='yes'){
      const k=ui.confirm||'';
      // con la nave en el muelle orbital no se abren votaciones (docs/plan-naves.md)
      if((k.startsWith('trip:')||k.startsWith('chapter'))&&refitting()){ ui.confirm=null; toast(`Tu nave está en ${dockTxt()}: podrás proponerlo cuando salga`); return renderAlliance(); }
      if(k==='leave'){ if(await act('/leave',null,'Has salido de la alianza')){ resetSearch(); if(leftAlliance()){ save(); render(); } } }
      else if(k==='disband'){ if(await act('/disband',null,'Alianza disuelta')) resetSearch(); }
      else if(k.startsWith('kick:')) await act('/kick',{userId:k.slice(5)},'Expulsado de la alianza');
      else if(k.startsWith('trip:')) await act('/trip',{to:k.slice(5)},'Viaje propuesto ✓');
      else if(k==='chapter') await act('/chapter',null,'Capítulo propuesto ✓');
      else if(k.startsWith('chapter:')) await act('/chapter',{ending:k.slice(8)},'Final propuesto ✓');
      else if(k==='withdraw') await act('/trip/withdraw',null,'Propuesta retirada');
      return;
    }
    if(a==='repair-open'){ ui.repairFor=ui.repairFor===id?null:id; return renderAlliance(); }
    if(a==='repair-close'){ ui.repairFor=null; return renderAlliance(); }
    if(a==='repair') return sendRepair(id,+b.dataset.pts);
    if(a==='vote'&&b.dataset.ending) return act('/trip/vote',{tripId:id,vote:'yes',ending:b.dataset.ending},'Has elegido «'+b.textContent.trim()+'»');
    if(a==='vote') return act('/trip/vote',{tripId:id,vote:b.dataset.vote},b.dataset.vote==='yes'?'Has votado que sí':'Has votado que no');
    if(a==='accept'){ if(await act('/accept',{allianceId:id},'Te has unido a la alianza ✓')){ afterJoin(); renderAlliance(); } return; }
    if(a==='decline') return act('/decline',{allianceId:id},'Invitación rechazada');
    if(a==='cancel'){
      if(await act('/invite/cancel',{userId:id},'Invitación retirada')&&ui.results){
        const u=ui.results.find(x=>x.id===id); if(u&&u.status==='invited'){ u.status='free'; paintResults(); }
      }
      return;
    }
    if(a==='invite'){
      // El resultado se marca antes de repintar: el buscador conserva lo escrito.
      const u=ui.results&&ui.results.find(x=>x.id===id);
      if(await act('/invite',{userId:id},'Invitación enviada ✓')&&u){ u.status='invited'; paintResults(); }
    }
  });
  body.addEventListener('input',e=>{ if(e.target.id==='allySearch') onSearchInput(e.target.value); });
  body.addEventListener('submit',async e=>{
    if(e.target.id!=='allyCreate') return;
    e.preventDefault();
    const name=document.getElementById('allyName').value.trim();
    if(name.length<3){ toast(ERR.bad_name); return; }
    // Nace donde estás (o adonde vas, si estás saltando).
    const c=state.ship.contract;
    await act('',{name,system:jumping()?c.to:state.ship.system,story:state.ship.story,storyV:state.ship.storyV,endings:state.ship.endings,routes:state.ship.routes},'Alianza fundada ✓');
  });
}
