/* Las pestañas de la vista Alianza (la pinta ui/alliance-view.js): Chat, Tripulación
 * (miembros, invitar y nave insignia) y Rumbo (la historia del sistema y los viajes).
 * Lo que pide tu voto o está en marcha (un viaje, un capítulo) va encima de las
 * pestañas, en `top`, para que no se quede escondido en una que no miras; salir o
 * disolver va debajo, en `foot`. Solo se pinta la pestaña abierta: sin la lista del
 * chat a la vista, el chat deja de pedir mensajes y no los marca como leídos.
 * Solo texto HTML, sin DOM ni partida, para poder probarlo con node --test
 * (test/alliance-tabs.test.js). Cada uno elige la suya: no va en la partida. */

export const ALLYTABKEY='spaceship-commander:allytab';
export const ALLY_TABS=[{id:'chat',label:'Chat'},{id:'crew',label:'Tripulación'},{id:'route',label:'Rumbo'}];
const IDS=ALLY_TABS.map(t=>t.id);

// La pestaña guardada; si no hay o no se conoce, el chat.
export function savedAllyTab(get){
  try{ const t=get(ALLYTABKEY); return IDS.includes(t)?t:'chat'; }catch{ return 'chat'; }
}
// La que se abre: la elegida, si está entre las que hay; si no (Rumbo sin viajes), la primera.
export const pickAllyTab=(tab,ids)=>ids.includes(tab)?tab:ids[0];
// Teclado, como en cualquier lista de pestañas: las flechas pasan a la de al lado (en
// círculo), Inicio a la primera y Fin a la última. null con cualquier otra tecla.
export function allyTabKey(cur,key,ids){
  const i=ids.indexOf(cur), n=ids.length;
  const j={ArrowRight:i+1,ArrowLeft:i-1+n,Home:0,End:n-1}[key];
  return j==null||i<0?null:ids[j%n];
}

const COLS={1:'grid-cols-1',2:'grid-cols-2',3:'grid-cols-3'};
// `panes`: lo de cada pestaña, como función (solo se llama la abierta); sin ella, la
// pestaña no sale. `unread`: hay mensajes sin leer; el punto va en Chat si no es la abierta.
export function allianceLayout({top='',panes,foot='',tab,unread=false}){
  const ids=IDS.filter(id=>panes[id]), on=pickAllyTab(tab,ids);
  const tabs=ids.map(id=>{
    const sel=id===on, label=ALLY_TABS.find(t=>t.id===id).label;
    const dot=id==='chat'?`<span data-allytabdot class="${unread&&!sel?'':'hidden '}absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400"><span class="sr-only">, mensajes sin leer</span></span>`:'';
    return `<button type="button" role="tab" id="allyTab-${id}" data-allytab="${id}" aria-selected="${sel}"${sel?' aria-controls="allyPane"':''} tabindex="${sel?0:-1}" class="home-tab relative min-h-[44px]">${label}${dot}</button>`;
  }).join('');
  return `${top}
    <div role="tablist" aria-label="Alianza" class="grid ${COLS[ids.length]} gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">${tabs}</div>
    <div id="allyPane" role="tabpanel" aria-labelledby="allyTab-${on}" class="space-y-4">${panes[on]()}</div>
    ${foot}`;
}
