/* Aquerón, el sistema oculto (docs/plan-aqueron.md, fase 2): las pistas y la
 * señal que se descubre con ellas.
 *
 * Cada pista es el epílogo de la historia de un sistema. La historia es la de
 * tu alianza (core/chapters.js), así que las pistas también: basta con que la
 * alianza haya hecho los epílogos. La señal avanza una etapa por pista, sin
 * importar el orden, y cada etapa deja una entrada en la bitácora.
 * Nada de esto guarda: lo hace quien lo llama. */
import AQUERON from '../systems/aqueron.js';
import { logShip } from './log.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';

// Los sistemas que esconden una pista: los que acaban su historia con un epílogo.
export const CLUE_SYSTEMS=Object.values(SYSTEMS).filter(s=>s.story.at(-1)?.epilogue).map(s=>s.id);
export const CLUES_NEEDED=CLUE_SYSTEMS.length;
// Pistas reunidas: epílogos hechos.
export const clueCount=(story=state.ship.story)=>CLUE_SYSTEMS.filter(id=>(story[id]||0)>=SYSTEMS[id].story.length).length;

// La etapa de la señal, o null sin pistas: {n, name, code, rumbo, desc, quote (el texto o null)}.
export function signal(story=state.ship.story){
  const n=clueCount(story); if(!n) return null;
  const {log,quote,...s}=AQUERON.signal[n-1];
  return {...s,n,quote:quote?AQUERON.quote:null};
}
// La señal sale en la lista de destinos solo en el Sistema Madre, el único desde el que se salta a otro sistema.
export const signalFrom=(system,story=state.ship.story)=>system===HOME?signal(story):null;

// Con una pista nueva, la entrada de la bitácora de cada etapa a la que llega la
// señal, en orden. `state.ship.clues` guarda la última contada: si la historia
// baja (al entrar en otra alianza) y vuelve a subir, no se repiten.
export function noteClues(){
  const sh=state.ship, n=clueCount();
  if(n<=sh.clues) return false;
  for(let i=sh.clues;i<n;i++){
    const s=AQUERON.signal[i];
    logShip({kind:'travel',big:true,tone:'warn',title:s.log.title,story:s.log.story,quote:s.quote?AQUERON.quote:null});
  }
  sh.clues=n;
  return true;
}
