/* Aquerón, el sistema oculto (docs/plan-aqueron.md): las pistas y la señal que
 * se descubre con ellas.
 *
 * Cada pista es el epílogo de la historia de un sistema. La historia es la de
 * tu alianza (core/chapters.js), así que las pistas también: basta con que la
 * alianza haya hecho los epílogos. La señal avanza una etapa por pista, sin
 * importar el orden, y cada etapa deja una entrada en la bitácora. Con las
 * cuatro, la alianza puede proponer el salto (el servidor lo comprueba con
 * su historia: canJump en src/alliance.js).
 * Con el final de la historia de Aquerón (`state.ship.endings`, el de la
 * alianza), la tarjeta cambia según el final (`after` en systems/aqueron.js).
 * Nada de esto guarda: lo hace quien lo llama. */
import AQUERON from '../systems/aqueron.js';
import { chronicle } from './chronicle.js';
import { logShip } from './log.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';
import { todayStr } from '../util.js';

// Los sistemas que esconden una pista: los que acaban su historia con un epílogo.
export const CLUE_SYSTEMS=Object.values(SYSTEMS).filter(s=>s.story.at(-1)?.epilogue).map(s=>s.id);
export const CLUES_NEEDED=CLUE_SYSTEMS.length;
// Pistas reunidas: epílogos hechos.
export const clueCount=(story=state.ship.story)=>CLUE_SYSTEMS.filter(id=>(story[id]||0)>=SYSTEMS[id].story.length).length;

// Las coordenadas que lee el escáner en la etapa `n` el día `day`: los grupos
// que aún no se leen salen como «···». En la etapa de las cifras borradas, a
// cada grupo leído le falta una cifra, distinta cada día y nunca en la misma
// posición en todos (sería un patrón, no alguien que borra). Salen de la fecha,
// así que no hace falta guardarlas y son las mismas todo el día. Con `drift`
// (tras abrir el paso), a cada grupo le cambia una cifra cada día, en vez de faltarle.
const hash=(s)=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const mix=(h)=>{ h=Math.imul(h^(h>>>15),2246822507)>>>0; return Math.imul(h^(h>>>13),3266489909)>>>0; };
export function coords(n,day=todayStr(),drift=false){
  const st=AQUERON.signal[n-1];
  const g=AQUERON.coords.split(' ').map((x,i)=>i<st.groups?[...x]:[...'···']);
  if(st.erased||drift){
    let h=hash(day);
    const at=g.slice(0,st.groups).map(x=>(h=mix(h))%x.length);
    if(at.length>1&&at.every(j=>j===at[0])) at[at.length-1]=(at[0]+1)%3;
    at.forEach((j,i)=>{ g[i][j]=drift?String((+g[i][j]+1+(h=mix(h))%9)%10):'·'; });
  }
  return g.map(x=>x.join('')).join(' ');
}

// La etapa de la señal, o null sin pistas: {id, n, name, code, salto, senal, coords, desc,
// quote (el texto o null), jump (si ya se puede proponer el salto), ending (el final, o null)}.
// Con el final, `senal` y `desc` son los suyos.
export function signal(story=state.ship.story,day=todayStr(),ending=state.ship?.endings?.[AQUERON.id]||null){
  const n=clueCount(story); if(!n) return null;
  const {log,quote,groups,erased,...s}=AQUERON.signal[n-1];
  const af=n>=CLUES_NEEDED&&AQUERON.after[ending]||null, {intro,drift,...over}=af||{};
  return {...s,...over,id:AQUERON.id,n,coords:coords(n,day,!!drift),quote:quote?AQUERON.quote:null,jump:n>=CLUES_NEEDED,ending:af?ending:null};
}
// La señal en la lista de destinos: sale en cualquier sistema menos en Aquerón, para que se
// vea en cuanto la bitácora la anuncia (las pistas llegan siempre lejos del Sistema Madre).
// `away`: fuera del Sistema Madre, el único desde el que se salta a otro sistema; allí la
// tarjeta no se puede proponer, aunque ya estén las cuatro pistas.
export function signalFrom(system,story=state.ship.story,ending){
  if(system===AQUERON.id) return null;
  const s=signal(story,todayStr(),ending);
  return s&&{...s,away:system!==HOME};
}

// Con una pista nueva, la entrada de la bitácora de cada etapa a la que llega la
// señal, en orden. `state.ship.clues` guarda la última contada: si la historia
// baja (al entrar en otra alianza) y vuelve a subir, no se repiten.
export function noteClues(){
  const sh=state.ship, n=clueCount();
  if(n<=sh.clues) return false;
  for(let i=sh.clues;i<n;i++){
    const s=AQUERON.signal[i];
    chronicle({k:'clue',n:i+1});
    logShip({kind:'travel',big:true,tone:'warn',title:s.log.title,story:s.log.story,quote:s.quote?AQUERON.quote:null});
  }
  sh.clues=n;
  return true;
}
