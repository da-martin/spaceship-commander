/* Poda del historial: que la partida no crezca sin fin.
 *
 * La nube rechaza partidas de más de 1 MB, y una partida con 6 tareas y una
 * docena de hábitos al día llegaba en un año (dos tercios eran tareas hechas;
 * casi todo el resto, lo que guarda cada hábito para deshacer). En cada cambio
 * de día se quita lo que ya nadie lee:
 *
 * - tareas hechas hace más de HIST_DAYS días (el libro de cuentas mira 30 y
 *   las cuotas, 14). Lo que se cuenta de ellas pasa a contadores: las tareas
 *   completadas de la hoja de servicios (cmd.stats.tasksPast) y las hechas de
 *   cada proyecto (p.donePast). Las de un proyecto también se podan;
 * - lo que guarda cada hábito para deshacer y para el libro (h.g), igual;
 * - los días de cada hábito (h.log) de hace más de HABIT_LOG_DAYS (la racha de
 *   los mensuales mira un año atrás). Los cumplidos pasan a h.past y se queda
 *   siempre el último registrado (los negativos cuentan los días sin caer
 *   desde él).
 *
 * Los días pospuestos (h.moved) duran lo mismo que h.log: los mira la racha.
 *
 * Como todo en core/, no guarda: lo hace quien llama. */
import { HABIT_LOG_DAYS, HIST_DAYS } from '../config.js';
import { state } from '../store.js';
import { addDays, todayStr } from '../util.js';

export function pruneHistory(t=todayStr()){
  const cut=addDays(t,-HIST_DAYS), logCut=addDays(t,-HABIT_LOG_DAYS);
  const projs=new Map(state.projects.map(p=>[p.id,p])), gone=new Set(), st=state.cmd.stats;
  state.tasks=state.tasks.filter(x=>{
    if(!x.done||(x.doneOn&&x.doneOn>=cut)) return true;
    st.tasksPast++;
    const p=projs.get(x.projectId); if(p) p.donePast=(p.donePast||0)+1;
    gone.add(x.id);
    return false;
  });
  if(gone.size) state.focus.lines=state.focus.lines.filter(l=>!gone.has(l.ref));
  for(const h of state.habits){
    if(h.g) for(const k of Object.keys(h.g)) if(k<cut) delete h.g[k];
    if(h.moved){ for(const k of Object.keys(h.moved)) if(k<logCut) delete h.moved[k]; if(!Object.keys(h.moved).length) delete h.moved; }
    const log=h.log||{}, days=Object.keys(log), last=days.filter(k=>log[k]>0).sort().at(-1);
    for(const k of days) if(k<logCut&&k!==last){ if(log[k]>=1) h.past=(h.past||0)+1; delete log[k]; }
  }
  return gone.size;
}
