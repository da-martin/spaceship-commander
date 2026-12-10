/* Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E).
 * En una misión sin plazo, cada rol con alguien a bordo trabajando tiene una habilidad. La usa
 * el de más nivel de ese rol. Se recarga con el tiempo (el nivel acorta la recarga) o una vez por
 * misión. Todo se guarda en el contrato (`cd`, `used`, `boost`, `suppress`): la misión siguiente
 * empieza con todo listo. */
import { ABILITIES, ABILITY_CD, ABILITY_XP, ALT_ROUTE_PTS, EMERGENCY_REPAIR, hasDeadline, hasQuota, MATS, MODS, MORALE_H, RES, TRAITS } from '../config.js';
import { earn } from './books.js';
import { gainCrewXp } from './crew.js';
import { logShip } from './log.js';
import { advanceQuote, shieldReady, suppressed } from './missions.js';
import { addW, crewActive } from './rewards.js';
import { checkLegs } from './route.js';
import { repairWorst } from './ship.js';
import { state } from '../store.js';
import { pick, todayStr } from '../util.js';

// Solo las misiones sin plazo en curso: ni las urgentes de antes ni el salto.
export const hasAbilities=(c)=>hasQuota(c)&&!!c.size&&!hasDeadline(c)&&typeof c.acceptedOn==='string';
export const cooldownH=(m)=>ABILITY_CD[m.lv-1]??ABILITY_CD[0];
export const badTraits=(c)=>(c?.traits||[]).filter(k=>TRAITS[k]?.kind==='bad');
// El que la usa: el de más nivel y, con el mismo nivel, el de más experiencia.
const lead=(crew)=>crew.slice().sort((a,b)=>b.lv-a.lv||b.xp-a.xp)[0]||null;

// Por qué no hace falta ahora (null si hace falta). Así no se gasta para nada.
function why(role,c,now){
  const mods=state.ship.modules;
  switch(role){
    case 'engineer': return Object.keys(MODS).some(k=>mods[k].lv>0&&mods[k].cond<100)?null:'Todos los módulos al 100 %';
    case 'medic': return !c.shield?'Esta misión no tiene escudo':c.shield.armed||shieldReady(c)?'El escudo ya está listo':null;
    case 'pilot': return !c.shield?'Esta misión no tiene amenaza':c.heavy?null:'El próximo impacto ya es normal';
    case 'quarter': return c.boost?'Ya hay un Doble turno esperando':null;
    case 'instructor': {
      const b=badTraits(c);
      if(!b.length) return 'Esta misión no tiene rasgos adversos';
      return b.some(k=>suppressed(c,k,now))?'Ya hay un rasgo anulado':null;
    }
    default: return null;
  }
}

// Una entrada por rol con alguien a bordo: {role, m, state, why, readyAt}. `state`:
// 'ready', 'cooldown' (hasta readyAt), 'used' (1 por misión, ya gastada),
// 'blocked' (no hace falta ahora, con `why`) u 'off' (nadie de ese rol trabajando).
export function abilitiesFor(c=state.ship.contract,now=Date.now()){
  if(!hasAbilities(c)) return [];
  const act=crewActive(), out=[];
  for(const role of Object.keys(ABILITIES)){
    const crew=state.ship.crew.filter(m=>m.role===role); if(!crew.length) continue;
    const m=lead(act.filter(x=>x.role===role));
    if(!m){ const x=lead(crew); out.push({role,m:x,state:'off',why:x.owed?'No cobra: sin habilidad':'Sin contrato: sin habilidad',readyAt:0}); continue; }
    const A=ABILITIES[role], readyAt=+c.cd?.[role]||0;
    if(A.once&&c.used?.includes(role)){ out.push({role,m,state:'used',why:null,readyAt:0}); continue; }
    if(!A.once&&readyAt>now){ out.push({role,m,state:'cooldown',why:null,readyAt}); continue; }
    const w=why(role,c,now);
    out.push({role,m,state:w?'blocked':'ready',why:w,readyAt:0});
  }
  return out;
}

// Lo que hace cada una. Devuelve el texto para la bitácora, o null si no ha podido.
const EFFECTS={
  engineer(){ const h=repairWorst(EMERGENCY_REPAIR); return h?`${MODS[h.k].name} +${h.n} %.`:null; },
  medic(c){ c.shield.readyOn=todayStr(); return 'El escudo vuelve a estar listo.'; },
  pilot(c){ c.heavy=false; return 'El próximo impacto será normal.'; },
  // Suma a tu avance, no acorta la cuota: así vale también en un capítulo en grupo, donde tu
  // avance es lo que envías. No cuenta como avance del día (`daily`): no evita el Regenerativo.
  navigator(c){ c.progress=Math.round((c.progress+ALT_ROUTE_PTS)*100)/100; checkLegs(c); return `+${ALT_ROUTE_PTS} puntos de avance${c.group?' para la alianza':''}.`; },
  quarter(c){ c.boost=true; return 'Lo próximo que completes contará ×2 para la misión.'; },
  instructor(c,opt,now){
    const b=badTraits(c), k=b.includes(opt)?opt:b.length===1?b[0]:null; if(!k) return null;
    c.suppress={trait:k,until:now+MORALE_H*36e5};
    return `${TRAITS[k].name} deja de contar durante ${MORALE_H} h.`;
  },
  prospector(c){ const k=pick(MATS); c.reward.mats=c.reward.mats||{}; c.reward.mats[k]=(c.reward.mats[k]||0)+1; return `+1 ${RES[k].sym} ${RES[k].name} a la recompensa.`; },
  // Anticipo: los ¢ ya, y al cobrar se descuenta lo adelantado con su comisión (finishContract).
  trader(c){
    const q=advanceQuote(c); if(!(q.mc>0)) return null;
    addW('mc',q.mc); earn(q.mc,'mission'); c.advance=q;
    return `+${q.mc} ¢ ahora; al cobrar se descuentan ${q.due} ¢.`;
  },
};

// Usar la habilidad de un rol. `opt`: el rasgo que anula Moral alta si hay más de uno.
// Pone la recarga (o la marca como gastada), da la experiencia y lo apunta en la bitácora.
// Devuelve {role, m, text} o null si no se puede usar ahora. No cobra la misión: si
// Rumbo alternativo la deja cumplida, quien llama usa finishIfDone().
export function useAbility(role,opt=null,now=Date.now()){
  const c=state.ship.contract, a=abilitiesFor(c,now).find(x=>x.role===role);
  if(!a||a.state!=='ready') return null;
  const text=EFFECTS[role](c,opt,now); if(text==null) return null;
  const A=ABILITIES[role];
  if(A.once) c.used=[...(c.used||[]),role];
  else c.cd={...(c.cd||{}),[role]:now+cooldownH(a.m)*36e5};
  gainCrewXp([a.m],ABILITY_XP);
  logShip({kind:'mission',tone:'info',title:`${a.m.name} usa ${A.name}`,lines:[text]});
  return {role,m:a.m,text};
}
