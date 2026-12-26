/* Vista Tripulación (pestaña de Spaceship): sus subpestañas, A bordo y Cuentas
 * (ui/crew-tabs.js), los puntos de aviso y la tripulación a bordo (renderCrew). Además, la
 * hoja de servicios de Nave (renderRank) y los candidatos de Starport (renderCands). */
import { ABILITIES, ABILITY_CD, CREW_DAYS, CREW_NAME_MAX, CREW_LV, CREW_XP_DAY, CREW_XP_RUN, EF_XP, EFFORT, FATIGUE_PTS, missionXp, payRound, RANKS, ROLES, SHIP_LV_MAX, XP_PROGRESS, XP_ROUND } from '../config.js';
import { incomeFn, incomeForecast } from '../core/books.js';
import { crewHint, crewUnlocked, dayWage, debtOf, settleOf, hireBlock, nextLv, overtimeCost, payDue, payForecast, promoteBlock, working, xpReady } from '../core/crew.js';
import { crewAlert } from '../core/forecast.js';
import { crewTired, fatigueOf } from '../core/fatigue.js';
import { daysDone } from '../core/habits.js';
import { missionsUnlocked, portOpen } from '../core/missions.js';
import { rankIdx, wageOf } from '../core/rewards.js';
import { berths, berthsUsable, portPrep } from '../core/ship.js';
import { state } from '../store.js';
import { cancelRename, crewReleasing, crewRenameDraft, crewRenaming, draftRename, hireCrew, payOvertimeNow, promoteCrew, rehireCrew, releaseCrew, saveRename, settleDebt, startRename, takeRenameFocus, toggleCancel } from './actions.js';
import { renderBooks } from './books-view.js';
import { renderGalley } from './cantina-view.js';
import { CREW_TABS, CREWTABKEY, crewDots, pickCrewTab, savedCrewTab } from './crew-tabs.js';
import { SHIP_TABS, uiMode } from './mode.js';
import { btnCls } from './ship-view.js';
import { openStarport } from './starport-view.js';
import { tabKey } from './tabkeys.js';
import { addDays, dayParse, escapeHtml, fDate, fmtN, todayStr, weekStart } from '../util.js';

/* ---------- render: rango y tripulación ---------- */
export const CREW_LV_CHIP=['border-slate-600 text-slate-300','border-cyan-700 text-cyan-300','border-amber-600 text-amber-300','border-violet-600 text-violet-300'];
// Experiencia del tripulante hacia el siguiente nivel y, si ya le llega, la propuesta de ascenso.
function crewXp(m){
  const L=nextLv(m);
  if(!L) return `<div class="mono text-[11px] text-violet-300 mt-1.5">${m.xp} XP · nivel máximo</div>`;
  const base=CREW_LV[m.lv-1].xp, pct=Math.max(0,Math.min(100,Math.round((m.xp-base)/(L.xp-base)*100)));
  const bar=`<div class="flex items-center gap-2 mt-1.5">
      <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Experiencia hacia ${L.name}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full ${pct>=100?'bg-amber-400':'bg-cyan-400'} rounded-full" style="width:${pct}%"></div></div>
      <span class="mono text-[11px] text-slate-400">${Math.max(0,Math.min(m.xp,L.xp)-base)}/${L.xp-base} XP · ${L.name}</span>
    </div>`;
  if(!xpReady(m)) return bar;
  const why=promoteBlock(m), cost=wageOf(L.wage), R=ROLES[m.role];
  return bar+`<div class="rounded-lg border border-amber-600 p-2.5 mt-2">
      <div class="text-sm text-amber-200">Listo para ascender a ${L.name}: ${R.desc(R.eff[m.lv],m.lv+1)}</div>
      <button data-crew="promote" data-id="${escapeHtml(m.id)}" class="${btnCls(!why)} w-full mt-2" ${why?'disabled':''}>${why||`Ascender · ${fmtN(cost)} ¢ · sueldo ${fmtN(cost)} ¢/sem`}</button>
    </div>`;
}
// Su habilidad en las misiones sin plazo (fase E), para saberla antes de contratar.
const abilityLine=(m)=>{ const A=ABILITIES[m.role]; return A&&missionsUnlocked()?`<div class="mono text-[11px] text-slate-400 mt-1">En misión: ${A.name} · ${A.once?'1 por misión':`recarga ${ABILITY_CD[m.lv-1]} puntos de avance`}</div>`:''; };
export const roleTile=(role)=>`<span class="w-10 h-10 shrink-0 rounded-lg grid place-items-center border border-cyan-800 bg-cyan-950/40 mono text-[11px] font-bold text-cyan-300" aria-hidden="true">${ROLES[role].code}</span>`;
export function renderRank(){
  const xp=state.cmd.xp, i=rankIdx(), next=RANKS[i+1], base=RANKS[i][1], st=state.cmd.stats;
  const pct=next?Math.min(100,Math.round((xp-base)/(next[1]-base)*100)):100;
  document.getElementById('rankBadge').textContent='R'+(i+1);
  document.getElementById('rankSummary').textContent=`· ${RANKS[i][0]} · ${xp} méritos`;
  const habitDays=state.habits.reduce((a,h)=>h.type==='neg'?a:a+daysDone(h),0);
  const stats=[['Tareas completadas',st.tasksPast+state.tasks.filter(x=>x.done).length],['Hábitos cumplidos',habitDays],...(missionsUnlocked()?[['Misiones completadas',st.missions]]:[]),['Rondas Forster',st.rounds],...(crewUnlocked()?[['Tripulantes contratados',st.hires]]:[]),['Nivel de la nave',Object.values(state.ship.modules).reduce((a,m)=>a+m.lv,0)+'/'+SHIP_LV_MAX]];
  document.getElementById('rankPanel').innerHTML=`
    <div class="flex items-center gap-2">
      <div class="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Progreso hacia el siguiente rango" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-amber-400 rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-[11px] text-slate-300">${next?`${next[1]-xp} para ${next[0]}`:'rango máximo'}</span>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">${stats.map(([k,v])=>`<div class="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2"><div class="text-xl font-bold">${v}</div><div class="mono text-[11px] text-slate-400">${k}</div></div>`).join('')}</div>
    <p class="mono text-[11px] text-slate-400 mt-3">Méritos: +${EF_XP} por punto de esfuerzo (micro +${payRound(EF_XP*EFFORT.micro,EFFORT.micro)} · fácil +${payRound(EF_XP*EFFORT.easy,EFFORT.easy)} · normal +${EF_XP} · difícil +${EF_XP*EFFORT.hard} · épica +${EF_XP*EFFORT.epic}) · progreso +${XP_PROGRESS} · ronda Forster +${XP_ROUND}${missionsUnlocked()?` · misión +${missionXp({size:'short'})} / +${missionXp({size:'mid'})} / +${missionXp({size:'long'})} según el tamaño`:''}. Nunca se gastan.</p>
    ${crewUnlocked()?`<p class="mono text-[11px] text-slate-400 mt-1">Tripulación ${CREW_LV[1].name.toLowerCase()} desde ${RANKS[CREW_LV[1].rank][0]} · ${CREW_LV[2].name.toLowerCase()} desde ${RANKS[CREW_LV[2].rank][0]} · ${CREW_LV[3].name.toLowerCase()} desde ${RANKS[CREW_LV[3].rank][0]}, solo ascendiendo. Experiencia de la tripulación con contrato: +${CREW_XP_DAY} XP por día de misión · +${CREW_XP_RUN} XP por simulación de VR Training.</p>`:''}`;
}
// Sueldo pendiente: ocupa su litera sin trabajar y su deuda crece cada día.
// El nombre en la ficha, con su lápiz para cambiarlo; o, mientras se cambia, el campo de texto.
function nameRow(m){
  if(crewRenaming===m.id) return `<form data-rename="${escapeHtml(m.id)}" class="flex flex-wrap items-center gap-1.5">
      <input name="n" value="${escapeHtml(crewRenameDraft)}" maxlength="${CREW_NAME_MAX}" autocomplete="off" aria-label="Nuevo nombre de ${escapeHtml(m.name)}"
        class="min-w-0 flex-1 h-10 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm outline-none focus:border-cyan-600">
      <button type="submit" class="${btnCls(true)} px-3">Guardar</button>
      <button type="button" data-crew="rename-cancel" class="px-2 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 underline underline-offset-2">Cancelar</button>
    </form>`;
  return `<div class="flex items-start gap-1"><span class="font-semibold leading-tight break-words min-w-0">${escapeHtml(m.name)}</span>
    <button type="button" data-crew="rename" data-id="${escapeHtml(m.id)}" title="Cambiar nombre" aria-label="Cambiar el nombre de ${escapeHtml(m.name)}" class="shrink-0 -mt-1 p-1 rounded text-slate-500 hover:text-cyan-300">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
    </button></div>`;
}
// Se le paga, o se le despide: ya en el sistema, o al volver si estás de misión.
function owedCard(m,fire){
  const R=ROLES[m.role], debt=debtOf(m), total=settleOf(m), ok=state.wallet.mc>=total;
  const leave=portOpen()?fire:`<button data-crew="cancel" data-id="${escapeHtml(m.id)}" class="px-2.5 py-2 rounded-lg text-sm ${m.cancel?'bg-slate-800 border border-amber-600 text-amber-200 hover:border-amber-400':'text-slate-400 hover:text-red-300 underline underline-offset-2'}">${m.cancel?'Mantener a bordo':'Despedir al volver'}</button>`;
  const status=m.cancel?`<span class="text-amber-300">Desembarca al volver ${portPrep('a')}, sin cobrar</span>`
    :`<span class="text-red-300">Sin cobrar desde el ${fDate(addDays(m.until,1))} · no trabaja · deuda ${fmtN(debt)} ¢, sube ${fmtN(dayWage(m))} ¢ al día</span>`;
  return `<div class="rounded-xl border border-dashed ${m.cancel?'border-amber-600':'border-red-700'} bg-slate-900/70 p-3">
      <div class="flex items-start gap-3">
        ${roleTile(m.role)}
        <div class="min-w-0 flex-1">
          ${nameRow(m)}
          <div class="flex flex-wrap items-center gap-1.5 mt-1"><span class="mono text-[11px] text-slate-300">${R.name}</span><span class="mono text-[11px] px-1.5 py-0.5 rounded border ${CREW_LV_CHIP[m.lv-1]}">${CREW_LV[m.lv-1].name}</span></div>
        </div>
      </div>
      <div class="text-sm mt-2 text-slate-400 line-through">${R.desc(R.eff[m.lv-1],m.lv)}</div>
      <div class="mono text-[11px] mt-1">${status}</div>
      <div class="flex flex-wrap items-center gap-1.5 mt-2.5">
        <button data-crew="debt" data-id="${escapeHtml(m.id)}" class="${btnCls(ok)} flex-1" ${ok?'':'disabled'}>Pagar deuda y salario · ${fmtN(total)} ¢</button>${leave}
      </div>
      <div class="mono text-[11px] text-slate-400 mt-1">${fmtN(debt)} ¢ de deuda + ${fmtN(wageOf(m.wage))} ¢ de la semana siguiente</div>
    </div>`;
}
// Un cobro en riesgo por línea. Rojo: no llega ni con lo que sueles ganar
// (mañana solo cuenta el saldo: ya solo queda lo que ganes hoy). Ámbar: llega
// si ganas lo de siempre (lo mismo que el mismo día de la semana pasada).
function payWarn(risks,tight){
  const tom=addDays(todayStr(),1), need=payDue()-state.wallet.mc;
  const when=(d)=>d===tom?'mañana':fDate(d);
  const red=risks.map(p=>`<li>${when(p.day)} · ${escapeHtml(p.name)} · ${p.due}&nbsp;¢ · faltan ${p.short}&nbsp;¢</li>`).join('');
  const amber=tight.map(p=>`<li>${when(p.day)} · ${escapeHtml(p.name)} · ${p.due}&nbsp;¢ · si antes ganas ${p.rely}&nbsp;¢</li>`).join('');
  return `${risks.length?`<div class="text-red-300"><span class="block">Con el saldo de ahora (${fmtN(state.wallet.mc)}&nbsp;¢) y lo que sueles ganar no llega para ${risks.length>1?'estos sueldos':'este sueldo'}. Quien no cobre dejará de trabajar y acumulará deuda.</span>
    <ul class="mt-1 space-y-0.5">${red}</ul></div>`:''}
    ${tight.length?`<div class="${risks.length?'mt-2':''}"><span class="block">${risks.length?(tight.length>1?'Estos llegan':'Este llega'):`Con el saldo de ahora (${fmtN(state.wallet.mc)}&nbsp;¢) no llega, pero sí`} si ganas lo de siempre:</span>
    <ul class="mt-1 space-y-0.5">${amber}</ul></div>`:''}
    ${risks.length+tight.length>1&&need>0?`<span class="block mt-1">Para pagar a todos esta semana con el saldo de ahora faltan ${need}&nbsp;¢.</span>`:''}`;
}
const lockedHint=()=>`<p class="sm:col-span-2 mono text-[11px] text-slate-400 border border-dashed border-slate-700 rounded-lg px-3 py-3 text-center">${crewHint()}</p>`;
// Lo que hacen los botones de las fichas, a bordo y entre los candidatos.
function crewAct(e){
  const b=e.target.closest('[data-crew]'); if(!b||b.disabled) return; const id=b.dataset.id, a=b.dataset.crew;
  if(a==='rename') startRename(id); else if(a==='rename-cancel') cancelRename(); else
  if(a==='hire') hireCrew(id); else if(a==='cancel') toggleCancel(id); else if(a==='rehire') rehireCrew(id); else if(a==='promote') promoteCrew(id); else if(a==='debt') settleDebt(id); else if(a==='release') releaseCrew(id); else if(a==='board') openStarport('crew'); else if(a==='overtime') payOvertimeNow();
}
// El botón de las horas extra: en la tarjeta de fatiga y, con la tripulación cansada, en la misión (ui/ship-view.js).
export function overtimeBtn(){
  const cost=overtimeCost(), ok=state.wallet.mc>=cost;
  return `<button type="button" data-crew="overtime" class="${btnCls(ok)} w-full mt-2" ${ok?'':'disabled'}>Pagar horas extra · ${fmtN(cost)} ¢</button>${ok?'':`<div class="mono text-[11px] text-red-300 mt-1">Faltan ${fmtN(cost-state.wallet.mc)} ¢</div>`}`;
}
function renderCrew(){
  const sh=state.ship, cf=document.getElementById('crewFatigue');
  // Bloqueada: se rellenan los mismos destinos con la pista y se sale antes de
  // cablear los clics. El marcado no se borra porque abajo se escribe en tres
  // ids sin comprobar que existan.
  if(!crewUnlocked()){
    document.getElementById('crewBerths').innerHTML='';
    cf.classList.add('hidden'); cf.innerHTML=''; cf.onclick=null;
    document.getElementById('crewWarn').classList.add('hidden');
    document.getElementById('crewList').innerHTML=lockedHint();
    return;
  }
  // Fatiga de la tripulación y horas extra: solo tiene sentido si hay alguien a bordo.
  if(!sh.crew.length){ cf.classList.add('hidden'); cf.innerHTML=''; cf.onclick=null; }
  else {
    const f=fatigueOf(), tired=crewTired(), over=f.overtime, cost=overtimeCost(), active=cost>0;
    const pct=Math.max(0,Math.min(100,Math.round(f.pts/FATIGUE_PTS*100)));
    const stateTxt=over?(active?'Horas extra pagadas: bonos y habilidades activos hasta mañana.':'Horas extra pagadas hoy.')
      :tired?'Cansada: sin bonos de tripulación ni habilidades hasta mañana.'
      :active?`Los bonos y habilidades se apagan al llegar a ${FATIGUE_PTS} pts de esfuerzo pagados hoy.`
      :'Sin tripulantes en activo: no hay bonos ni habilidades que apagar.';
    const payBtn=active&&!over?overtimeBtn():'';
    cf.classList.remove('hidden');
    cf.innerHTML=`<div class="rounded-xl border ${over&&active?'border-emerald-700':tired?'border-amber-600':'border-slate-700'} bg-slate-900/70 p-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="sys-label">Fatiga de la tripulación</span>
        <span class="mono text-[11px] ml-auto ${tired?'text-amber-300':'text-slate-300'}">${fmtN(f.pts,1)}/${FATIGUE_PTS} pts hoy</span>
      </div>
      <div class="flex h-2 mt-2 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Fatiga de la tripulación" aria-valuenow="${Math.min(FATIGUE_PTS,f.pts)}" aria-valuemin="0" aria-valuemax="${FATIGUE_PTS}"><div class="h-full ${tired?'bg-amber-400':'bg-cyan-400'} rounded-full" style="width:${pct}%"></div></div>
      <div class="mono text-[11px] mt-1.5 ${tired?'text-amber-300':over&&active?'text-emerald-300':'text-slate-400'}">${stateTxt}</div>
      ${payBtn}
    </div>`;
    cf.onclick=crewAct;
  }
  const wages=sh.crew.filter(m=>working(m)&&!m.cancel).reduce((a,m)=>a+wageOf(m.wage),0);
  const debts=sh.crew.reduce((a,m)=>a+debtOf(m),0);
  document.getElementById('crewBerths').innerHTML=`· literas ${sh.crew.length}/${berths()}${wages?` · sueldos ${fmtN(wages)} ¢/sem`:''}${debts?` · deudas ${fmtN(debts)} ¢`:''}`;
  // Aviso de impago: los cobros de los próximos 7 días que no salen del saldo de ahora.
  const pays=payForecast(CREW_DAYS,incomeFn(incomeForecast()));
  const risks=pays.filter(p=>!p.ok), tight=pays.filter(p=>p.tight);
  // el próximo cobro de cada uno, para su tarjeta (van por día: el primero es el próximo)
  const riskOf={}; for(const p of pays) riskOf[p.id]??=p;
  const cw=document.getElementById('crewWarn'); cw.classList.toggle('hidden',!risks.length&&!tight.length);
  cw.innerHTML=risks.length||tight.length?payWarn(risks,tight):'';
  const cl=document.getElementById('crewList'), home=portOpen();
  const hadFocus=!!document.activeElement?.closest?.('#crewList [data-rename]');   // se escribía en el nombre
  cl.innerHTML=sh.crew.map(m=>{
    const R=ROLES[m.role], conf=crewReleasing===m.id;
    const fire=home?`<button data-crew="release" data-id="${escapeHtml(m.id)}" class="px-2.5 py-2 rounded-lg text-sm ${conf?'bg-red-900/60 border border-red-700 text-red-200':'text-slate-400 hover:text-red-300 underline underline-offset-2'}">${conf?(m.owed?'¿Seguro? Se va sin cobrar':'¿Seguro? Pierdes lo pagado'):(m.owed?'Despedir':'Despedir ya')}</button>`:'';
    if(m.owed) return owedCard(m,fire);
    const status=m.idle?`<span class="text-slate-400">Sin contrato · desembarca al volver ${portPrep('a')}</span>`
      :m.cancel?`<span class="text-amber-300">Contrato cancelado · se marcha el ${fDate(addDays(m.until,1))}</span>`
      :riskOf[m.id]?.ok===false?`<span class="text-red-300">Próximo cobro: ${fDate(addDays(m.until,1))} · ${fmtN(wageOf(m.wage))} ¢ · faltan ${riskOf[m.id].short}&nbsp;¢</span>`
      :riskOf[m.id]?.tight?`<span class="text-amber-300">Próximo cobro: ${fDate(addDays(m.until,1))} · ${fmtN(wageOf(m.wage))} ¢ · justo: depende de lo que ganes</span>`
      :`<span class="text-slate-400">Próximo cobro: ${fDate(addDays(m.until,1))} · ${fmtN(wageOf(m.wage))} ¢ · se renueva solo</span>`;
    const main=m.idle?`<button data-crew="rehire" data-id="${escapeHtml(m.id)}" class="${btnCls(state.wallet.mc>=wageOf(m.wage))} flex-1" ${state.wallet.mc>=wageOf(m.wage)?'':'disabled'}>Recontratar ${CREW_DAYS} días · ${fmtN(wageOf(m.wage))} ¢</button>`
      :`<button data-crew="cancel" data-id="${escapeHtml(m.id)}" class="flex-1 px-2.5 py-2 rounded-lg text-sm bg-slate-800 border ${m.cancel?'border-amber-600 text-amber-200 hover:border-amber-400':'border-slate-700 text-slate-300 hover:border-slate-500'}">${m.cancel?'Mantener contrato':'Cancelar contrato'}</button>`;
    return `<div class="rounded-xl border ${m.idle?'border-slate-700 border-dashed':m.cancel?'border-amber-600':'border-slate-700'} bg-slate-900/70 p-3">
      <div class="flex items-start gap-3">
        ${roleTile(m.role)}
        <div class="min-w-0 flex-1">
          ${nameRow(m)}
          <div class="flex flex-wrap items-center gap-1.5 mt-1"><span class="mono text-[11px] text-slate-300">${R.name}</span><span class="mono text-[11px] px-1.5 py-0.5 rounded border ${CREW_LV_CHIP[m.lv-1]}">${CREW_LV[m.lv-1].name}</span></div>
        </div>
      </div>
      <div class="text-sm mt-2 ${m.idle?'text-slate-400 line-through':'text-cyan-200'}">${R.desc(R.eff[m.lv-1],m.lv)}</div>
      ${abilityLine(m)}
      <div class="mono text-[11px] mt-1">${status}</div>
      ${working(m)?crewXp(m):''}
      <div class="flex flex-wrap items-center gap-1.5 mt-2.5">${main}${m.idle?'':fire}</div>
    </div>`;
  }).join('')+Array.from({length:Math.max(0,berths()-sh.crew.length)},(_,i)=>sh.crew.length+i>=berthsUsable()
    ?`<div class="rounded-xl border border-dashed border-red-900 p-3 grid place-items-center text-center text-sm text-slate-400 min-h-[120px]">Litera dañada · repara los Camarotes</div>`
    :portOpen()
    ?`<button type="button" data-crew="board" class="rounded-xl border border-dashed border-slate-700 hover:border-cyan-600 p-3 grid place-items-center text-sm text-slate-400 hover:text-cyan-300 min-h-[120px]">Litera libre · ver candidatos</button>`
    :`<div class="rounded-xl border border-dashed border-slate-700 p-3 grid place-items-center text-sm text-slate-400 min-h-[120px]">Litera libre · contrata al volver ${portPrep('a')}</div>`).join('');
  cl.onclick=crewAct;
  // el nombre nuevo: Intro guarda, Escape cancela; lo escrito sobrevive a un render
  cl.onsubmit=(e)=>{ const f=e.target.closest('[data-rename]'); if(!f) return; e.preventDefault(); saveRename(f.dataset.rename,f.elements.n.value); };
  cl.oninput=(e)=>{ if(e.target.closest('[data-rename]')) draftRename(e.target.value); };
  cl.onkeydown=(e)=>{ if(e.key==='Escape'&&e.target.closest('[data-rename]')) cancelRename(); };
  const inp=cl.querySelector('[data-rename] input');
  if(takeRenameFocus()) inp?.select();   // al abrirlo, todo seleccionado: lo que escribas lo sustituye
  else if(hadFocus&&inp){ inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length); }
}
// Los candidatos de la semana, en Starport, con las literas ocupadas para saber si cabe alguien más.
export function renderCands(){
  const sh=state.ship, cand=document.getElementById('candList');
  if(!crewUnlocked()){
    document.getElementById('crewBoardNote').textContent='';
    document.getElementById('portBerths').textContent='';
    cand.innerHTML=lockedHint();
    return;
  }
  const nextSun=addDays(sh.crewBoard.week||weekStart(),7), dn=Math.round((dayParse(nextSun)-dayParse(todayStr()))/864e5);
  document.getElementById('crewBoardNote').textContent=`· nuevos el ${fDate(nextSun)} (en ${dn} ${dn===1?'día':'días'})`;
  document.getElementById('portBerths').textContent=`Literas ocupadas: ${sh.crew.length}/${berths()}`;
  cand.innerHTML=sh.crewBoard.cands.map(x=>{
    const R=ROLES[x.role], L=CREW_LV[x.lv-1], why=hireBlock(x);
    return `<div class="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
      <div class="flex items-start gap-3">
        ${roleTile(x.role)}
        <div class="min-w-0 flex-1">
          <div class="font-semibold leading-tight">${escapeHtml(x.name)}</div>
          <div class="flex flex-wrap items-center gap-1.5 mt-1"><span class="mono text-[11px] text-slate-300">${R.name}</span><span class="mono text-[11px] px-1.5 py-0.5 rounded border ${CREW_LV_CHIP[x.lv-1]}">${L.name}</span></div>
        </div>
        <span class="mono text-[11px] text-amber-300 shrink-0">${fmtN(wageOf(L.wage))} ¢/sem</span>
      </div>
      <div class="text-sm text-cyan-200 mt-2">${R.desc(R.eff[x.lv-1],x.lv)}</div>
      ${abilityLine(x)}
      <button data-crew="hire" data-id="${escapeHtml(x.id)}" class="${btnCls(!why)} w-full mt-2.5" ${why?'disabled':''}>${why||`Contratar · ${fmtN(wageOf(L.wage))} ¢`}</button>
    </div>`;
  }).join('')||'<div class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-4 text-center sm:col-span-2">Ya contrataste a todos los candidatos de esta semana.</div>';
  cand.onclick=crewAct;
}

/* ---------- la vista: subpestañas y puntos de aviso ---------- */
let crewTab=savedCrewTab(k=>localStorage.getItem(k));
export const crewTabNow=()=>pickCrewTab(crewTab,state.settings.showLedger);
function keepTab(t){ crewTab=t; try{ localStorage.setItem(CREWTABKEY,t); }catch{} }
export const pickBooksTab=()=>keepTab('books');

const DOT_BG={red:'#f87171',amber:'#fbbf24'}, DOT_TXT={red:', un sueldo no va a llegar',amber:', un sueldo va justo o la tripulación está cansada'};
function paintCrewDots(){
  const d=crewDots(crewAlert(),uiMode==='crew',SHIP_TABS.includes(uiMode));
  document.querySelectorAll('[data-crewdot]').forEach(e=>{
    const tone=e.closest('#shipTabs')?d.tab:d.btn, txt=e.querySelector('[data-crewdot-txt]');
    e.classList.toggle('hidden',!tone); e.style.background=DOT_BG[tone]||'';
    if(txt) txt.textContent=DOT_TXT[tone]||'';
  });
}

// Los puntos, siempre; lo demás, solo con la vista abierta.
export function renderCrewView(){
  paintCrewDots();
  if(uiMode==='crew'){
    const tab=crewTabNow();
    document.getElementById('crewTabsBox').classList.toggle('hidden',!state.settings.showLedger);
    document.querySelectorAll('[data-crewtab]').forEach(t=>{ const on=t.dataset.crewtab===tab; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1; });
    document.querySelectorAll('[data-crewpane]').forEach(p=>p.classList.toggle('hidden',p.dataset.crewpane!==tab));
    renderGalley();
    renderCrew();
  }
  renderBooks();
}

/* ---------- wiring: lo llama main.js al arrancar ---------- */
export function init(){
  const tabs=document.getElementById('crewTabs'), show=(t)=>{ keepTab(t); renderCrewView(); };
  tabs.addEventListener('click',e=>{ const t=e.target.closest('[data-crewtab]'); if(t) show(t.dataset.crewtab); });
  tabs.addEventListener('keydown',e=>{
    const t=e.target.closest('[data-crewtab]'), next=t&&tabKey(t.dataset.crewtab,e.key,CREW_TABS); if(!next) return;
    e.preventDefault(); show(next);
    tabs.querySelector(`[data-crewtab="${next}"]`).focus();
  });
}
