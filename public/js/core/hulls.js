/* Cascos de la nave (docs/plan-naves.md, fase 1): cuáles hay desbloqueados,
 * qué cuesta y cuánto tarda montar cada uno y si se puede empezar el cambio.
 * No guarda ni cambia nada: el cambio en sí (el muelle orbital) va aparte. */
import { DIFFS, hasDeadline, HULL_REMOUNT_MC, HULL_SPEC, HULL_START, HULLS, RANKS, REFIT_H, SIZES } from '../config.js';
import { hangarAway, hangarHours } from './flagship.js';
import { rankIdx } from './rewards.js';
import { canAfford, craftMult, yardMult } from './shipyard.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';

export const hullOf=(id=state.ship.hull)=>HULLS[id]||HULLS[HULL_START];
export const ownsHull=(id)=>Object.hasOwn(state.ship.hulls,id);
export const woreHull=(id)=>!!state.ship.hulls[id]?.worn;
// Stats de casco (docs/plan-cascos-stats.md): 0 / 0 para el Faro y cascos desconocidos.
export const hullArmor=(id=state.ship?.hull)=>HULLS[id]?.armor??0;
export const hullManeuver=(id=state.ship?.hull)=>HULLS[id]?.maneuver??0;
const signed=(n)=>n>0?`+${n}`:n<0?`−${Math.abs(n)}`:`${n}`;
export const armorTxt=(id=state.ship?.hull)=>`Blindaje ${signed(hullArmor(id))}`;
export const maneuverTxt=(id=state.ship?.hull)=>`Maniobra ${signed(hullManeuver(id))} %`;
// Una historia está acabada con su capítulo final hecho (sola o con la alianza);
// el epílogo no hace falta.
export const storyDone=(sys)=>{ const n=SYSTEMS[sys]?.finale||0; return n>0&&(state.ship.story[sys]||0)>=n; };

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

// Los cascos que salen en el Astillero: los secretos (el Yunque) solo al desbloquearlos.
export const shownHulls=()=>Object.keys(HULLS).filter(id=>!HULLS[id].secret||!hullLock(id));

// Lo que cuesta montar `id` ahora: {mc, mats, hours, first}. null si es el que llevas.
// - Sin pagar: su precio en ¢ y sus materiales, y es su primer montaje.
// - Pagado pero sin estrenar (se canceló su primer montaje): HULL_REMOUNT_MC, sin materiales, y sigue siendo el primero.
// - Ya llevado: HULL_REMOUNT_MC, sin materiales, y REFIT_H.worn.
// Lo abarata el Taller, como todo lo del astillero (los materiales no se descuentan). Con el Hangar de la nave insignia
// (docs/plan-nave-insignia.md) tarda menos y, fuera del Sistema Madre, se paga lo de casa: el
// hangar es de la alianza, no del puerto, así que el precio del astillero del sistema no cuenta.
export function hullQuote(id){
  if(!Object.hasOwn(HULLS,id)||id===state.ship.hull) return null;
  const first=!woreHull(id), full=!ownsHull(id), base=full?HULLS[id].mc:HULL_REMOUNT_MC;
  const mult=state.ship.system===HOME?yardMult():craftMult()*SYSTEMS[HOME].yard.mult;
  return {mc:Math.round(base*mult),mats:full?{...(HULLS[id].mats||{})}:{},hours:hangarHours(first?REFIT_H.first:REFIT_H.worn),first};
}

// ¿Se pueden cambiar los cascos donde está la nave? En el Sistema Madre o, con el Hangar de
// la nave insignia, en cualquier sistema (también en Aquerón, sin puerto).
export const hullsHere=(now)=>state.ship.system===HOME||hangarAway(now);

// Por qué no se puede empezar a montar `id`, o null si se puede.
// `voting`: la alianza tiene un viaje en votación (lo sabe la vista, no el núcleo).
export function refitBlock(id,{voting=false}={}){
  if(!Object.hasOwn(HULLS,id)) return 'unknown';
  if(id===state.ship.hull) return 'current';
  if(hullLock(id)) return 'locked';
  if(state.ship.system!==HOME&&!hangarAway()) return 'away';   // fuera, solo con el Hangar
  if(state.ship.contract) return 'busy';
  if(voting) return 'voting';
  const q=hullQuote(id);
  if(!q||!canAfford({mc:q.mc,...q.mats})) return 'funds';
  return null;
}
export const REFIT_WHY={
  unknown:'Ese casco no existe.',
  current:'Ya llevas ese casco.',
  locked:'Ese casco aún está bloqueado.',
  away:'Los cascos solo se cambian en el Sistema Madre, o donde esté la alianza con el Hangar de la nave insignia.',
  busy:'Termina antes la misión o el salto en curso.',
  voting:'Hay un viaje de la alianza en votación. Podrás cambiar de casco cuando se decida.',
  funds:'No tienes ¢ o materiales suficientes.',
};

/* ---------- especialidad (fase 6) ---------- */
// La misión `o` (oferta o contrato) es de la especialidad del casco `id`: una misión
// sin plazo de su tamaño, de uno de sus temas o de su dificultad. Las de antes con plazo y los capítulos de historia no cuentan.
export function specFits(o,id=state.ship.hull){
  const sp=HULLS[id]?.spec;
  if(!sp||!o||hasDeadline(o)||o.story||!SIZES[o.size]) return false;
  if(sp.diff) return o.diff===sp.diff;
  return sp.size?o.size===sp.size:(sp.topics||[]).includes(o.topic);
}
// Lo que multiplica los ¢ al cobrar la misión `o` con el casco que llevas.
export const specMult=(o)=>specFits(o)?1+HULL_SPEC:1;
export const SPEC_PCT=Math.round(HULL_SPEC*100);
// «Misiones cortas · +8 % ¢», «Exploración y Minería · +8 % ¢», «Misiones difíciles · +8 % ¢» o, el Faro, «Todoterreno».
export function specTxt(id){
  const sp=HULLS[id]?.spec; if(!sp) return 'Todoterreno';
  if(sp.diff){
    const d = { easy:'fáciles', normal:'normales', hard:'difíciles' }[sp.diff] || (DIFFS[sp.diff].name.toLowerCase()+'s');
    return `Misiones ${d} · +${SPEC_PCT} % ¢`;
  }
  return `${sp.size?`Misiones ${SIZES[sp.size].name.toLowerCase()}s`:sp.topics.join(' y ')} · +${SPEC_PCT} % ¢`;
}
