/* Cascos de la nave (docs/plan-naves.md, fase 1): cuáles hay desbloqueados,
 * qué cuesta y cuánto tarda montar cada uno y si se puede empezar el cambio.
 * No guarda ni cambia nada: el cambio en sí (el muelle orbital) va aparte. */
import { HULL_REMOUNT_MC, HULL_START, HULLS, RANKS, REFIT_H } from '../config.js';
import { rankIdx } from './rewards.js';
import { canAfford, yardMult } from './shipyard.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';

export const hullOf=(id=state.ship.hull)=>HULLS[id]||HULLS[HULL_START];
export const ownsHull=(id)=>Object.hasOwn(state.ship.hulls,id);
export const woreHull=(id)=>!!state.ship.hulls[id]?.worn;
// Una historia está acabada con su último capítulo hecho (sola o con la alianza).
export const storyDone=(sys)=>{ const n=SYSTEMS[sys]?.story?.length||0; return n>0&&(state.ship.story[sys]||0)>=n; };

// Lo que falta para desbloquear `id`, o null si ya lo está. Uno que ya tienes no
// se vuelve a bloquear aunque bajen los méritos (desmarcar quita XP).
// {kind:'rank', rank, need} (méritos que faltan) o {kind:'story', system}.
export function hullLock(id){
  const u=HULLS[id]?.unlock;
  if(!u||ownsHull(id)) return null;
  if(u.rank){
    const i=RANKS.findIndex(r=>r[0]===u.rank);
    return rankIdx()>=i?null:{kind:'rank',rank:u.rank,need:RANKS[i][1]-state.cmd.xp};
  }
  return storyDone(u.story)?null:{kind:'story',system:u.story};
}
export const hullUnlocked=(id)=>Object.hasOwn(HULLS,id)&&!hullLock(id);

// Lo que cuesta montar `id` ahora: {mc, hours, first}. null si es el que llevas.
// - Sin pagar: su precio, y es su primer montaje.
// - Pagado pero sin estrenar (se canceló su primer montaje): HULL_REMOUNT_MC, y sigue siendo el primero.
// - Ya llevado: HULL_REMOUNT_MC y REFIT_H.worn.
// Lo abarata el Taller, como todo lo del astillero.
export function hullQuote(id){
  if(!Object.hasOwn(HULLS,id)||id===state.ship.hull) return null;
  const first=!woreHull(id), base=ownsHull(id)?HULL_REMOUNT_MC:HULLS[id].mc;
  return {mc:Math.round(base*yardMult()),hours:first?REFIT_H.first:REFIT_H.worn,first};
}

// Por qué no se puede empezar a montar `id`, o null si se puede.
// `voting`: la alianza tiene un viaje en votación (lo sabe la vista, no el núcleo).
export function refitBlock(id,{voting=false}={}){
  if(!Object.hasOwn(HULLS,id)) return 'unknown';
  if(id===state.ship.hull) return 'current';
  if(hullLock(id)) return 'locked';
  if(state.ship.system!==HOME) return 'away';
  if(state.ship.contract) return 'busy';
  if(voting) return 'voting';
  if(!canAfford({mc:hullQuote(id).mc})) return 'funds';
  return null;
}
export const REFIT_WHY={
  unknown:'Ese casco no existe.',
  current:'Ya llevas ese casco.',
  locked:'Ese casco aún está bloqueado.',
  away:'Los cascos solo se cambian en el Sistema Madre.',
  busy:'Termina antes la misión o el salto en curso.',
  voting:'Hay un viaje de la alianza en votación. Podrás cambiar de casco cuando se decida.',
  funds:'No tienes ¢ suficientes.',
};
