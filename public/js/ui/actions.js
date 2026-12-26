/* Lo que hacen los botones de la nave, la tripulación, los proyectos y las listas:
 * aplican la regla de core/, guardan, repintan y avisan. */
import { ABILITIES, CREW_DAYS, CREW_LV, hasQuota, LEG_KINDS, MISSION_BY_ID, MODS, RES } from '../config.js';
import { useAbility } from '../core/abilities.js';
import { askSignal, orderRound, visitGalley } from '../core/cantina.js';
import { spend } from '../core/books.js';
import { crewUnlocked, hireBlock, nextLv, overtimeCost, payDebt, payOvertime, promoteBlock, renameCrew, returnHome } from '../core/crew.js';
import { overtimePaid } from '../core/fatigue.js';
import { advanceDebt, armShield, contractFrom, docked, inPort, portOpen, boardNews, freshOffer, missionsUnlocked, onAccepted, payAdvanceDebt, settleAdvance, slotsUsed, sweepCost, tickBoard } from '../core/missions.js';
import { isPutOff, putOff, putOffSkips, undoPutOff } from '../core/habits.js';
import { isGroup } from '../core/chapters.js';
import { baseComparator, ensureKindOrd, moveByOrd, moveToOrd } from '../core/order.js';
import { releaseAll, releaseEntry, releaseText } from '../core/reactor.js';
import { checkHabit, gainText, grantTask, negText, subW, tapFree, tapNeg, uncheckHabit, wageOf } from '../core/rewards.js';
import { boardCap, finishIfDone, herePrep, mod, portPrep } from '../core/ship.js';
import { dismissAnswer, pickLeg, resolveEvent } from '../core/route.js';
import { resolveBeat } from '../core/beats.js';
import { REFIT_WHY, refitBlock } from '../core/hulls.js';
import { cancelRefit, startRefit } from '../core/refit.js';
import { buyMat as buyCore, canAfford, modCost, onSale, repairQuote, sellMat as sellCore, yardClosed } from '../core/shipyard.js';
import { dropFocusRef } from '../features/focus.js';
import { allyAct } from '../sync/alliance.js';
import { emit } from '../core/events.js';
import { save, state } from '../store.js';
import { render } from './commander.js';
import { toast } from './toast.js';
import { view } from './view.js';
import { addDays, fDate, fmtEf, fmtN, todayStr, uid } from '../util.js';
/* ---------- tripulación ---------- */
export function hireCrew(id){
  if(!portOpen()||!crewUnlocked()) return;
  const sh=state.ship, x=sh.crewBoard.cands.find(c=>c.id===id); if(!x) return;
  const why=hireBlock(x); if(why){ toast(why); return; }
  const wage=CREW_LV[x.lv-1].wage, paid=wageOf(wage);
  subW('mc',paid); spend(paid,'crew');
  sh.crew.push({id:x.id,name:x.name,role:x.role,lv:x.lv,xp:CREW_LV[x.lv-1].xp,wage,until:addDays(todayStr(),CREW_DAYS-1),cancel:false,idle:false});
  emit('crewJoined',x);
  sh.crewBoard.cands=sh.crewBoard.cands.filter(c=>c.id!==id);
  state.cmd.stats.hires++;
  save(); render(); toast(`${x.name} se une a la tripulación · −${fmtN(paid)} ¢/sem, se renueva solo`);
}
// Ascenso: se paga ya lo mismo que el sueldo nuevo, que se cobra desde la próxima renovación.
export function promoteCrew(id){
  const m=state.ship.crew.find(c=>c.id===id); if(!m) return;
  const why=promoteBlock(m); if(why){ toast(why); return; }
  const L=nextLv(m), paid=wageOf(L.wage);
  subW('mc',paid); spend(paid,'crew'); m.lv++; m.wage=L.wage;
  emit('crewPromoted',m);
  save(); render(); toast(`${m.name} asciende a ${L.name.toLowerCase()} · −${fmtN(paid)} ¢, cobrará ${fmtN(paid)} ¢/sem`,'win');
}
// Pagar las horas extra del día: una jornada de sueldo de la tripulación activa.
export function payOvertimeNow(){
  if(overtimePaid()){ toast('Ya habéis pagado horas extra hoy'); return; }
  const due=overtimeCost();
  if(!(due>0)){ toast('No hay tripulantes en activo'); return; }
  if(state.wallet.mc<due){ toast('Recursos insuficientes'); return; }
  const paid=payOvertime();
  if(paid===null){ toast('No se pueden pagar horas extra'); return; }
  save(); render(); toast(`Horas extra pagadas · −${fmtN(paid)} ¢ · bonos y habilidades activos hasta mañana`,'win');
}
// Con sueldo pendiente y en misión, cancelar es despedirle al volver al sistema.
export function toggleCancel(id){
  const m=state.ship.crew.find(c=>c.id===id); if(!m||m.idle) return;
  m.cancel=!m.cancel;
  save(); render();
  if(m.owed) toast(m.cancel?`${m.name} desembarcará al volver ${portPrep('a')}, sin cobrar la deuda`:`${m.name} sigue a bordo con su deuda`);
  else toast(m.cancel?`${m.name} trabajará hasta el ${fDate(m.until)} y se marchará`:`Contrato de ${m.name} mantenido · se renueva solo`);
}
export function settleDebt(id){
  const m=state.ship.crew.find(c=>c.id===id); if(!m?.owed) return;
  const paid=payDebt(m); if(paid===null){ toast('Recursos insuficientes'); return; }
  save(); render(); toast(`${m.name} cobra la deuda y la semana · −${fmtN(paid)} ¢ · vuelve al trabajo; próximo cobro el ${fDate(addDays(m.until,1))}`);
}
export function rehireCrew(id){
  const m=state.ship.crew.find(c=>c.id===id); if(!m||!m.idle) return;
  const due=wageOf(m.wage);
  if(state.wallet.mc<due){ toast('Recursos insuficientes'); return; }
  subW('mc',due); spend(due,'wages'); Object.assign(m,{until:addDays(todayStr(),CREW_DAYS-1),idle:false,cancel:false});
  save(); render(); toast(`${m.name} vuelve a contrato · −${fmtN(due)} ¢`);
}
export let crewReleasing=null;   // primer toque de «Despedir ya» pide confirmación
export function releaseCrew(id){
  if(!portOpen()) return;
  if(crewReleasing!==id){ crewReleasing=id; render(); return; }
  const m=state.ship.crew.find(c=>c.id===id); crewReleasing=null; if(!m) return;
  state.ship.crew=state.ship.crew.filter(c=>c.id!==id);
  save(); render(); toast(`${m.name} deja la nave`);
}
// Cambiar el nombre de un tripulante: la ficha pasa a un campo de texto. `crewRenameDraft`
// guarda lo escrito para que un render a mitad no lo borre.
export let crewRenaming=null, crewRenameDraft='';
let renameFocus=false;   // el campo recibe el foco al abrirlo, no en cada render
export const takeRenameFocus=()=>{ const f=renameFocus; renameFocus=false; return f; };
export function startRename(id){
  const m=state.ship.crew.find(c=>c.id===id); if(!m) return;
  crewRenaming=id; crewRenameDraft=m.name; crewReleasing=null; renameFocus=true; render();
}
export const draftRename=(v)=>{ crewRenameDraft=v; };
export function cancelRename(){ if(!crewRenaming) return; crewRenaming=null; crewRenameDraft=''; render(); }
export function saveRename(id,name){
  const m=state.ship.crew.find(c=>c.id===id);
  if(m&&m.name===String(name).replace(/\s+/g,' ').trim()){ cancelRename(); return; }
  const r=renameCrew(id,name);
  if(!r){ toast('Escribe un nombre'); return; }
  crewRenaming=null; crewRenameDraft='';
  emit('crewRenamed',r.m);
  save(); render(); toast(`${r.old} ahora se llama ${r.m.name}`);
}

/* ---------- tablón y misión en curso ---------- */
/* acciones del tablón, módulos y mercado */
export let offerOpen=null;   // la misión del tablón que está abierta: solo una (ui/offer-card.js)
export function toggleOffer(id){ offerOpen=offerOpen===id?null:id; offerDiscarding=null; render(); }
// Sin confirmación: el botón solo existe con la tarjeta abierta, y abrirla ya es el primer toque.
export function acceptOffer(id){
  const sh=state.ship; if(sh.contract||!missionsUnlocked()||advanceDebt()>0) return;   // con deuda del Anticipo, el tablón está bloqueado
  const o=sh.board.offers.find(x=>x.id===id); if(!o) return;
  offerOpen=offerDiscarding=null;
  sh.contract=contractFrom(o);
  sh.board.offers=sh.board.offers.filter(x=>x.id!==id);
  onAccepted(sh.contract);   // capítulo de historia: su relato va a la bitácora
  save(); render(); scrollTo({top:0,behavior:'smooth'});
  const ch=o.story&&MISSION_BY_ID[o.mid];
  toast(`${ch?`Capítulo ${ch.chapter} aceptado: ${ch.title}`:`Misión aceptada: ${o.topic}`} · zarpas ${herePrep('de')}`);
}
// Punto de ruta: elegir el siguiente tramo. Si el nuevo tramo es más corto, la misión puede quedar ya cumplida.
export function chooseLeg(kind){
  const r=state.ship.contract?.route, l=r?.legs[r.at];
  if(!pickLeg(kind)) return;
  const done=finishIfDone();
  save(); render(); if(!done) toast(`Rumbo elegido: ${LEG_KINDS[kind].name}${l?.gain?` · +${fmtEf(l.gain)} de avance`:''}`);
}
// Contestar el evento del punto de ruta (fase D2). El resultado se queda en su tarjeta; si un atajo
// deja la misión ya cumplida, ya no hay tarjeta y lo dice un aviso.
export function chooseEvent(i){
  const r=resolveEvent(i); if(!r) return;
  answered(r,finishIfDone());
}
// Contestar la señal del capítulo (core/beats.js). Un capítulo en grupo no se termina aquí (lo termina el servidor).
export function chooseBeat(i){
  const r=resolveBeat(i); if(!r) return;
  answered(r,finishIfDone());
}
function answered(r,done){
  save(); render();
  if(done) toast(`${r.title}: ${r.text} · misión cumplida`,'win');
}
// «Entendido» en la tarjeta del resultado de una señal.
export function closeAnswer(){
  if(!dismissAnswer()) return;
  save(); render();
}
// Habilidad de la tripulación en misión (fase E). `opt`: el rasgo que anula Moral alta.
// Recalcular rumbo puede dejar la misión ya cumplida.
export function useCrewAbility(role,opt){
  const r=useAbility(role,opt||null); if(!r) return;
  const done=finishIfDone();
  save(); render(); if(!done) toast(`${ABILITIES[role].name}: ${r.text}`);
}
// Escudo de la misión sin plazo: activarlo bloquea el próximo impacto; desactivarlo no lo gasta.
export function toggleShield(){
  const c=state.ship.contract; if(!c?.shield) return;
  const on=!c.shield.armed;
  if(!armShield(on)) return;
  save(); render(); toast(on?'Escudo activado: bloqueará el próximo impacto':'Escudo desactivado: sigue cargado');
}
// Un capítulo en grupo se abandona primero en el servidor (lo tuyo sigue
// contando y la cuota baja la parte de quien se va); sin conexión, no se puede.
const LEAVE_ERR={ network:'Para abandonar un capítulo en grupo hace falta conexión.', no_chapter:'El capítulo ya ha terminado: espera a que llegue el resultado.', not_crew:'Ya no vas en ese capítulo.' };
export async function abandonContract(){
  const c=state.ship.contract; if(!hasQuota(c)) return;   // el salto y el muelle orbital no se abandonan (el muelle se cancela aparte)
  if(isGroup(c)){
    const res=await allyAct('/chapter/leave',{tripId:c.group});
    if(!res.ok&&res.error!=='not_crew'){ toast(LEAVE_ERR[res.error]||LEAVE_ERR.network); return; }
    if(state.ship.contract!==c) return;   // mientras tanto llegó otra cosa
    state.ship.chapter=c.group; state.ship.quit=c.group;   // lo dejas tú: no se vuelve a él (core/chapters.js)
  }
  tickBoard();
  state.ship.contract=null;
  // Anticipo: abandonar no cobra nada, así que se devuelve entero del monedero
  const adv=c.advance?settleAdvance(c.advance.due,{voluntary:true}):null;
  const r=[adv&&(adv.short?`devuelves ${fmtN(adv.paid)} ¢ del anticipo · deuda de ${fmtN(adv.short)} ¢ y reputación dañada`:`devuelves ${fmtN(adv.paid)} ¢ del anticipo`),returnHome(),boardNews()].filter(Boolean).join(' · '); save(); render();
  toast((isGroup(c)?'Capítulo abandonado · lo que aportaste sigue contando':'Misión abandonada')+' · de vuelta '+herePrep('en')+(r?' · '+r:''));
}
// Saldar la deuda del Anticipo con lo que haya: si no llega para todo, paga una parte.
export function payDebtNow(){
  const n=payAdvanceDebt(); if(!n) return;
  const left=advanceDebt(); save(); render();
  toast(left?`Pagas ${fmtN(n)} ¢ de la deuda · quedan ${fmtN(left)} ¢`:`Deuda saldada (${fmtN(n)} ¢) · ya puedes aceptar misiones`);
}
export function sweep(){
  if(!docked()||!missionsUnlocked()) return;
  tickBoard();
  const b=state.ship.board, cost=sweepCost();
  if(slotsUsed(b)>=boardCap()){ save(); render(); toast('Tablón lleno'); return; }
  if(state.wallet.mc<cost){ toast('Recursos insuficientes'); return; }
  subW('mc',cost); spend(cost,'sweep'); b.signal=0; b.offers.push(freshOffer(b.offers));
  save(); render(); toast(`Barrido de señal: nueva transmisión · −${fmtN(cost)} ¢`);
}
export let offerDiscarding=null;   // primer toque de «Descartar» pide confirmación
export function discardOffer(id){
  if(offerDiscarding!==id){ offerDiscarding=id; render(); return; }
  offerDiscarding=null;
  const b=state.ship.board; if(b.offers.find(o=>o.id===id)?.story) return;   // la historia no se descarta
  b.offers=b.offers.filter(o=>o.id!==id);
  tickBoard(); save(); render(); toast(['Misión descartada',boardNews()].filter(Boolean).join(' · '));
}

/* ---------- proyectos ---------- */
export function addProject(name,due){ const p={id:uid(),name:name.trim().slice(0,80),due:due||null,createdAt:Date.now()}; state.projects.push(p); save(); return p; }
// Borrar un proyecto no borra tareas: las deja sin proyecto.
export function deleteProject(id){
  const n=state.tasks.filter(x=>x.projectId===id).length;
  state.tasks.forEach(x=>{ if(x.projectId===id) x.projectId=null; });
  state.projects=state.projects.filter(p=>p.id!==id);
  if(view.pFilter===id) view.pFilter=null;
  view.projEdit=null; view.projDel=null; save(); render();
  toast(n?`Proyecto eliminado · ${n} ${n===1?'tarea se queda':'tareas se quedan'} sin proyecto`:'Proyecto eliminado');
}

/* ---------- astillero y mercado ---------- */
export function buildMod(k){
  const c=modCost(k); if(!c||!inPort()||yardClosed(k)) return;
  if(!canAfford(c)){ toast('Recursos insuficientes'); return; }
  tickBoard();   // la señal acumulada hasta ahora va al ritmo de antes
  for(const [r,n] of Object.entries(c)) subW(r,n); spend(c.mc,'yard');
  const m=mod(k); if(m.lv===0) m.cond=100; m.lv++;
  tickBoard();   // con un hueco más entra la transmisión que esperaba
  save(); render(); toast(`${MODS[k].name} Nv.${m.lv} ✓`);
}
// La cantina y la cocina (docs/plan-cantina.md): pedir la ronda de hoy, preguntar por la señal y pasarse por la cocina.
export function orderDrink(){ if(orderRound()) save(); render(); }
export function askAboutSignal(who){ if(askSignal(who)) save(); render(); }
export function goToGalley(){ if(visitGalley()) save(); render(); }
// Muelle orbital (docs/plan-naves.md): empezar a montar un casco y cancelar el cambio.
// `voting`: la alianza tiene un viaje en votación (lo sabe la vista de la alianza).
export function mountHull(id,voting=false){
  const why=refitBlock(id,{voting});
  if(why){ toast(REFIT_WHY[why]); render(); return; }
  const c=startRefit(id,new Date(),{voting}); if(!c) return;
  save(); render(); toast(`${c.flavor} · −${fmtN(c.paid)} ¢`);
}
export function cancelHullChange(){
  const h=cancelRefit(); if(h==null) return;
  save(); render(); toast(`Cambio cancelado · vuelta en ${h} h`);
}
export function repairMod(k){
  const m=mod(k), q=repairQuote(k);
  if(q.pts<=0){ toast('Recursos insuficientes'); return; }
  subW('mc',q.mc); spend(q.mc,'repair'); m.cond+=q.pts; save(); render(); toast(`${MODS[k].name} reparado +${q.pts}%`);
}
export function buyMat(k,n=1){
  if(!portOpen()) return;
  const r=buyCore(k,n);
  if(r.why==='mc'){ toast('Recursos insuficientes'); return; }
  if(r.why) return;
  save(); render(); toast(`+${n} ${RES[k].sym} ${RES[k].name} · −${fmtN(r.mc)} ¢`);
}
export function sellMat(k){
  if(state.wallet[k]<1||!portOpen()||!onSale(k)) return;
  const r=sellCore(k);
  if(r.why) return;
  save(); render(); toast(`−1 ${RES[k].sym} · +${fmtN(r.mc)} ¢`);
}

/* ---------- listas de Commander ---------- */
export function toggleHabitToday(h){
  const k=todayStr(); h.log=h.log||{};
  if(h.type==='neg'){ const hit=tapNeg(h,k); save(); render(); toast(negText(hit,h.g?.[k]?.storm?.at(-1))); return; }
  if(h.type==='free'){ const g=tapFree(h,k); save(); render(); toast(gainText(g)); return; }
  if((h.log[k]||0)>=1){ uncheckHabit(h,k); h.log[k]=0; }
  else { h.log[k]=1; const g=checkHabit(h,k); save(); render(); toast(gainText(g)); return; }
  save(); render();
}
// Dejar para mañana, saltar hoy o volver a hoy, desde el ⚙ de la fila.
export function togglePutOff(h){
  if(isPutOff(h)){ undoPutOff(h); save(); render(); toast('De vuelta a hoy'); return; }
  const skip=putOffSkips(h);
  if(!putOff(h)) return;
  save(); render(); toast(`${skip?'Saltado hoy':'Pospuesto a mañana'} · conserva la racha, con la mitad de desgaste`);
}
/* ---------- reactor (core/reactor.js) ---------- */
export function releaseReactor(id){ const r=releaseEntry(id); if(!r) return; save(); render(); toast(releaseText(r)); }
export function releaseReactorAll(){ const r=releaseAll(); if(!r.n) return; save(); render(); toast(releaseText(r)); }
export function completeTask(x){ x.done=true; const g=grantTask(x); save(); render(); toast(gainText(g)); return g; }
export function deleteTask(id){ state.tasks=state.tasks.filter(y=>y.id!==id); dropFocusRef(id); save(); render(); toast('Tarea eliminada'); }
export function deleteHabit(id){ state.habits=state.habits.filter(y=>y.id!==id); dropFocusRef(id); save(); render(); toast('Hábito eliminado'); }

/* ---------- orden manual de las filas (core/order.js) ---------- */
// Las filas visibles del mismo bloque se leen del DOM en su orden actual: así
// el filtro, el proyecto o lo plegado no cuentan como vecinos que mover.
function orderRowInfo(rowEl){
  const list=rowEl?.parentElement;
  if(!list||!rowEl.classList?.contains('row')) return null;
  const {ordId:id,ordKind:kind,ordBlock:block,ordView:view}=rowEl.dataset;
  if(!id||!kind||!block||!view) return null;
  const all=kind==='task'?state.tasks:state.habits;
  const rows=[...list.querySelectorAll('.row[data-ord-id]')]
    .filter(r=>r.dataset.ordKind===kind&&r.dataset.ordBlock===block);
  const visible=rows.map(r=>all.find(x=>x.id===r.dataset.ordId)).filter(Boolean);
  return {id,kind,block,view,listId:list.id,all,visible};
}
function prepareOrderedBlock(info){
  ensureKindOrd(info.all, info.visible, baseComparator(info.kind));
}
function refocusOrderedRow(listId,id,act){
  if(!listId||!id||!act) return;
  const list=document.getElementById(listId);
  const row=[...(list?.querySelectorAll('.row[data-ord-id]')||[])].find(r=>r.dataset.ordId===id);
  row?.querySelector(`[data-act="${act}"]`)?.focus();
}
export function moveOrderedRow(rowEl,dir,focusAct=null){
  const info=orderRowInfo(rowEl); if(!info) return false;
  prepareOrderedBlock(info);
  if(!moveByOrd(info.visible,info.id,dir)) return false;
  const {listId,id}=info;
  save(); render();
  refocusOrderedRow(listId,id,focusAct);
  return true;
}
export function moveOrderedRowTo(rowEl,targetEl,after){
  const info=orderRowInfo(rowEl); if(!info) return false;
  if(!targetEl||!targetEl.classList?.contains('row')) return false;
  const tid=targetEl.dataset.ordId;
  if(!tid||tid===info.id||targetEl.dataset.ordKind!==info.kind||targetEl.dataset.ordBlock!==info.block) return false;
  prepareOrderedBlock(info);
  if(!moveToOrd(info.visible,info.id,tid,after)) return false;
  save(); render();
  return true;
}
