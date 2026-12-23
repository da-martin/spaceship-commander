/* Rutina de salto (docs/plan-rutina-salto.md): lo que hace la tripulación
 * durante un salto. Funciona como el avance de una misión: lo que se paga mientras se
 * salta (al liberarlo del reactor o, sin él, al marcarlo) llena una barra en el
 * contrato (c.work); cada WORK_PTS puntos da al momento un beneficio al azar,
 * sin repetir, hasta WORK_MAX veces por salto.
 *
 * Al llegar se libera solo lo marcado durante el salto (releaseJump), sin cansar a la
 * tripulación. Deshacer algo pagado baja la barra; los beneficios ya dados no se quitan.
 *
 * En la primera versión la barra se llenaba al marcar, y lo marcado llevaba `jump`, el id
 * del salto. Lo que quede así ya contó: al liberarlo paga, pero ni llena la barra otra
 * vez ni avanza misiones.
 * Sin DOM. */
import { DEAL_PAY, MATS, MODS, RES, WORK_CREW_XP, WORK_FIX, WORK_LEFT_MC, WORK_MATS, WORK_MAX, WORK_PTS } from '../config.js';
import { gainCrewXp, working } from './crew.js';
import { earn } from './books.js';
import { logShip } from './log.js';
import { releaseAll, releaseText } from './reactor.js';
import { addW } from './rewards.js';
import { mod, repairWorst } from './ship.js';
import { state } from '../store.js';
import { marketMult, sysOf } from '../systems.js';
import { fmtN, pick, plural } from '../util.js';

const r2=(v)=>Math.round(v*100)/100;

// Los relatos: `crew` con gente a bordo y `solo` sin ella. {mat} es el material con su
// cantidad y {mod}, el módulo reparado con su artículo.
export const WORK_KINDS={
  mats:{name:'Material',
    crew:['La tripulación ha ordenado las bodegas de carga y, detrás de un panel suelto, han aparecido {mat}.',
      'Al rehacer el inventario, la tripulación ha encontrado {mat} en un contenedor mal etiquetado.',
      'La tripulación ha desmontado equipo viejo que nadie usaba y ha recuperado {mat}.',
      'Una apuesta sobre quién ordenaba antes su taquilla ha terminado con {mat} de vuelta en la bodega.'],
    solo:['Has ordenado las bodegas de carga y, detrás de un panel suelto, han aparecido {mat}.',
      'Al rehacer el inventario has encontrado {mat} en un contenedor mal etiquetado.',
      'Has desmontado equipo viejo que ya no usabas y has recuperado {mat}.']},
  fix:{name:'Puesta a punto',
    crew:['Con la nave en crucero, por fin ha habido tiempo de revisar {mod} a fondo.',
      'La tripulación ha dedicado las guardias tranquilas a poner a punto {mod}.',
      'Un ruido que nadie sabía explicar ha llevado a la tripulación a desmontar y ajustar {mod}.'],
    solo:['Con la nave en crucero, por fin has tenido tiempo de revisar {mod} a fondo.',
      'Has aprovechado la calma del salto para poner a punto {mod}.',
      'Un ruido que no sabías explicar te ha llevado a desmontar y ajustar {mod}.']},
  deal:{name:'Estudio del destino',   // vale para sistemas habitados y deshabitados
    crew:['La tripulación ha estudiado las cartas del sistema de destino y cree saber cómo sacar más partido a la primera misión.',
      'Comparando informes de viajes anteriores, la tripulación ha preparado un plan para que la primera misión salga más rentable.',
      'Alguien de a bordo ha encontrado un detalle en los datos del destino que se les había pasado a todos. La primera misión valdrá más.'],
    solo:['Has estudiado las cartas del sistema de destino y crees saber cómo sacar más partido a la primera misión.',
      'Comparando informes de viajes anteriores, has preparado un plan para que la primera misión salga más rentable.',
      'Has encontrado en los datos del destino un detalle que se te había pasado. La primera misión valdrá más.']},
  crew:{name:'Tripulación',
    crew:['Las guardias tranquilas han acabado en simulacros. Nadie lo admite, pero han aprendido.',
      'La tripulación ha pasado las horas de crucero enseñándose trucos del oficio.',
      'Una partida de cartas ha acabado en un debate sobre maniobras, y el debate, en una clase.']},
};

const jumpOf=()=>{ const c=state.ship.contract; return c?.kind==='jump'?c:null; };
const workOf=(c)=>c.work||(c.work={pts:0,got:[]});
// Lo que pinta la vista: puntos de la barra en curso (0 a WORK_PTS), los beneficios ya dados y si no queda ninguno.
export function workView(c){
  const w=c?.work||{pts:0,got:[]}, done=w.got.length>=WORK_MAX;
  return {pts:done?WORK_PTS:Math.min(WORK_PTS,Math.max(0,r2(w.pts-w.got.length*WORK_PTS))),got:w.got,done};
}
// Suma `v` puntos pagados el día `day` a la barra del salto en curso (la llama addMissionEffort).
// Devuelve el id del salto, para poder restarlo, o null. Sin reactor, el repaso de un día
// anterior a zarpar no cuenta, como en las misiones.
export function workFill(day,v){
  const c=jumpOf(); if(!c||day<c.acceptedOn) return null;
  const w=workOf(c); w.pts=r2(w.pts+v);
  while(w.got.length<WORK_MAX&&w.pts>=(w.got.length+1)*WORK_PTS) reward(c,w);
  return c.id;
}
// Deshacer algo del salto en curso: la barra baja, pero un tramo ya pagado no vuelve a pagar.
export function workUnmark(id,v){
  const c=jumpOf(); if(!id||c?.id!==id||!c.work) return;
  c.work.pts=Math.max(0,r2(c.work.pts-v));
}

// Al llegar (con el contrato del salto aún en curso) se libera lo marcado durante el salto; lo
// de antes de zarpar se queda. El repaso de los días de salto cuenta aunque se haga ya cumplido
// el plazo. Devuelve la línea para el informe de llegada, o null.
export function releaseJump(c){
  const r=releaseAll(undefined,e=>e.at>=c.acceptedAt&&(e.at<c.endsAt||(e.key>=c.acceptedOn&&e.key<c.endsOn)),{calm:true});
  return r.n?`El reactor liberó ${plural(r.n,'cosa','cosas')} del salto: ${releaseText(r)}`:null;
}
// Al llegar, los puntos que no completaron un beneficio, o que pasaron del último, se pagan
// en ¢. Devuelve la línea para el informe de llegada, o null si no sobra nada.
export function workLeftover(c){
  const w=c?.work, mc=w?Math.round(Math.max(0,r2(w.pts-w.got.length*WORK_PTS))*WORK_LEFT_MC):0;
  if(!mc) return null;
  addW('mc',mc); earn(mc,'jump');
  return `Rutina de salto: los trabajos a medias se han aprovechado · +${fmtN(mc)} ¢`;
}

// ¿Sirve de algo ahora? El material, siempre.
const USEFUL={
  mats:()=>true,
  fix:()=>Object.keys(MODS).some(k=>mod(k).lv>0&&mod(k).cond<100),
  deal:()=>mod('comms').lv>=1&&!state.ship.deal,   // sin Antena no hay tablón; y uno sin gastar no se acumula
  crew:()=>state.ship.crew.some(working),
};
// Los materiales más caros en el destino (varios, si empatan).
export function scarceMats(to){
  const sys=sysOf(to), top=Math.max(...MATS.map(k=>marketMult(sys,k)));
  return MATS.filter(k=>marketMult(sys,k)===top);
}
const GIVE={
  mats(c){ const k=pick(scarceMats(c.to)); addW(k,WORK_MATS); return {mat:`${WORK_MATS} unidades de ${RES[k].name}`,line:`+${WORK_MATS} ${RES[k].sym} ${RES[k].name}`}; },
  fix(){ const h=repairWorst(WORK_FIX); return {mod:MODS[h.k].the,line:`+${h.n} % ${MODS[h.k].name}`}; },
  deal(){ state.ship.deal=true; return {line:`+${Math.round(DEAL_PAY*100)} % de paga en la primera misión del tablón que aceptes`}; },
  crew(){ const got=gainCrewXp(state.ship.crew,WORK_CREW_XP); return {line:`+${WORK_CREW_XP} XP para ${got.map(m=>m.name).join(', ')}`}; },
};
function reward(c,w){
  const pool=Object.keys(WORK_KINDS).filter(k=>!w.got.includes(k)&&USEFUL[k]());
  const kind=pool.length?pick(pool):'mats', T=WORK_KINDS[kind];
  w.got.push(kind);
  const r=GIVE[kind](c), txt=pick(state.ship.crew.length?T.crew:T.solo||T.crew);
  logShip({kind:'travel',tone:'win',title:`Rutina de salto: ${T.name.toLowerCase()}`,
    lines:[txt.replace('{mat}',r.mat).replace('{mod}',r.mod),r.line]});
}
