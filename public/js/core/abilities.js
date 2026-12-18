/* Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E).
 * En una misión sin plazo, cada rol con alguien a bordo trabajando tiene una habilidad. La usa
 * el de más nivel de ese rol. Se recarga con tu avance en la misión (el nivel acorta la recarga;
 * docs/plan-impactos-tramos.md) o una vez por misión. Todo se guarda en el contrato (`cd`, `used`, `boost`, `suppress`): la misión siguiente
 * empieza con todo listo. */
import { ABILITIES, ABILITY_CD, ABILITY_XP, EMERGENCY_REPAIR, hasDeadline, hasQuota, MATS, MODS, MORALE_PTS, RES, TRAITS } from '../config.js';
import { earn } from './books.js';
import { crewTired } from './fatigue.js';
import { gainCrewXp } from './crew.js';
import { logShip } from './log.js';
import { advanceQuote, shieldReady, suppressed } from './missions.js';
import { addW, crewActive } from './rewards.js';
import { legName, relegLeg, relegWhy } from './route.js';
import { repairWorst } from './ship.js';
import { state } from '../store.js';
import { fmtEf, fmtN, pick } from '../util.js';

// Solo las misiones sin plazo en curso: ni las urgentes de antes ni el salto.
export const hasAbilities=(c)=>hasQuota(c)&&!!c.size&&!hasDeadline(c)&&typeof c.acceptedOn==='string';
// Puntos de avance que tarda en recargarse con el nivel de `m`. `c.cd[rol]`: el avance con el que vuelve a estar lista.
export const cooldownPts=(m)=>ABILITY_CD[m.lv-1]??ABILITY_CD[0];
const r2=(v)=>Math.round(v*100)/100;
export const badTraits=(c)=>(c?.traits||[]).filter(k=>TRAITS[k]?.kind==='bad');
// El que la usa: el de más nivel y, con el mismo nivel, el de más experiencia.
const lead=(crew)=>crew.slice().sort((a,b)=>b.lv-a.lv||b.xp-a.xp)[0]||null;

// Por qué no hace falta ahora (null si hace falta). Así no se gasta para nada.
function why(role,c){
  const mods=state.ship.modules;
  switch(role){
    case 'engineer': return Object.keys(MODS).some(k=>mods[k].lv>0&&mods[k].cond<100)?null:'Todos los módulos al 100 %';
    case 'medic': return !c.shield?'Esta misión no tiene escudo':c.shield.extra?'El puenteo del escudo ya está activo':c.shield.armed||shieldReady(c)?'El escudo ya está listo':null;
    case 'pilot': return !c.shield?'Esta misión no tiene amenaza':c.heavy?null:'El próximo impacto ya es normal';
    case 'navigator': return relegWhy(c);
    case 'quarter': return c.boost?'Ya hay un Doble turno esperando':null;
    case 'instructor': {
      const b=badTraits(c);
      if(!b.length) return 'Esta misión no tiene rasgos adversos';
      return b.some(k=>suppressed(c,k))?'Ya hay un rasgo anulado':null;
    }
    default: return null;
  }
}

// Una entrada por rol con alguien a bordo: {role, m, state, why, left}. `state`:
// 'ready', 'cooldown' (le faltan `left` puntos de avance), 'used' (1 por misión, ya gastada),
// 'blocked' (no hace falta ahora, con `why`), 'tired' (tripulación cansada) u 'off' (nadie de ese rol trabajando).
export function abilitiesFor(c=state.ship.contract){
  if(!hasAbilities(c)) return [];
  const act=crewActive(), out=[];
  for(const role of Object.keys(ABILITIES)){
    const crew=state.ship.crew.filter(m=>m.role===role); if(!crew.length) continue;
    const m=lead(act.filter(x=>x.role===role));
    if(!m){ const x=lead(crew); out.push({role,m:x,state:'off',why:x.owed?'No cobra: sin habilidad':'Sin contrato: sin habilidad',left:0}); continue; }
    if(crewTired()){ out.push({role,m,state:'tired',why:'Tripulación cansada · pagad horas extra',left:0}); continue; }
    const A=ABILITIES[role], left=r2((+c.cd?.[role]||0)-(+c.progress||0));
    if(A.once&&c.used?.includes(role)){ out.push({role,m,state:'used',why:null,left:0}); continue; }
    if(!A.once&&left>0){ out.push({role,m,state:'cooldown',why:null,left}); continue; }
    const w=why(role,c);
    out.push({role,m,state:w?'blocked':'ready',why:w,left:0});
  }
  return out;
}

// Lo que hace cada una. Devuelve el texto para la bitácora, o null si no ha podido.
const EFFECTS={
  engineer(){ const h=repairWorst(EMERGENCY_REPAIR); return h?`${MODS[h.k].name} +${h.n} %.`:null; },
  medic(c){ c.shield.extra=true; return 'El puenteo del escudo bloqueará la mitad del próximo impacto.'; },
  pilot(c){ c.heavy=false; return 'El próximo impacto será normal.'; },
  // Recalcular rumbo (docs/plan-navegacion.md): el tramo en curso pasa al tipo `opt`.
  navigator(c,opt){
    const r=relegLeg(c,opt); if(!r) return null;
    return `El tramo ${r.i+1} pasa de ${legName(r.from)} a ${legName(r.to)}: ${r.gain?`+${fmtEf(r.gain)} de avance`:`${fmtEf(r.len)} puntos`}.`;
  },
  quarter(c){ c.boost=true; return 'Lo próximo que completes contará ×2 para la misión.'; },
  instructor(c,opt){
    const b=badTraits(c), k=b.includes(opt)?opt:b.length===1?b[0]:null; if(!k) return null;
    c.suppress={trait:k,until:r2((+c.progress||0)+MORALE_PTS)};
    return `${TRAITS[k].name} deja de contar durante un tramo (${MORALE_PTS} puntos de avance).`;
  },
  prospector(c){ const k=pick(MATS); c.reward.mats=c.reward.mats||{}; c.reward.mats[k]=(c.reward.mats[k]||0)+1; return `+1 ${RES[k].sym} ${RES[k].name} a la recompensa.`; },
  // Anticipo: los ¢ ya, y al cobrar se descuenta lo adelantado con su comisión (finishContract).
  trader(c){
    const q=advanceQuote(c); if(!(q.mc>0)) return null;
    addW('mc',q.mc); earn(q.mc,'mission'); c.advance=q;
    return `+${fmtN(q.mc)} ¢ ahora; al cobrar se descuentan ${fmtN(q.due)} ¢.`;
  },
};

// Usar la habilidad de un rol. `opt`: el rasgo que anula Moral alta si hay más de uno, o el tipo
// de tramo de Recalcular rumbo.
// Pone la recarga (o la marca como gastada), da la experiencia y lo apunta en la bitácora.
// Devuelve {role, m, text} o null si no se puede usar ahora. No cobra la misión: si
// Recalcular rumbo la deja cumplida, quien llama usa finishIfDone().
export function useAbility(role,opt=null){
  const c=state.ship.contract, a=abilitiesFor(c).find(x=>x.role===role);
  if(!a||a.state!=='ready') return null;
  const text=EFFECTS[role](c,opt); if(text==null) return null;
  const A=ABILITIES[role];
  if(A.once) c.used=[...(c.used||[]),role];
  else c.cd={...(c.cd||{}),[role]:r2((+c.progress||0)+cooldownPts(a.m))};
  gainCrewXp([a.m],ABILITY_XP);
  logShip({kind:'mission',tone:'info',title:`${a.m.name} usa ${A.name}`,lines:[text]});
  return {role,m:a.m,text};
}
