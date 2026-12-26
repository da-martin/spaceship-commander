/* Las subpestañas de Spaceship › Tripulación (la pinta ui/crew-view.js): A bordo (la
 * cocina, la fatiga y los tripulantes) y Cuentas (ui/books-view.js), que solo existe con
 * la Contabilidad encendida en Ajustes. Sin DOM ni partida, para poder probarlo con
 * node --test (test/crew-tabs.test.js). No va en la partida. */

export const CREWTABKEY='spaceship-commander:crewtab';
export const CREW_TABS=['aboard','books'];

// La guardada; si no hay o no se conoce, A bordo.
export function savedCrewTab(get){
  try{ const t=get(CREWTABKEY); return CREW_TABS.includes(t)?t:'aboard'; }catch{ return 'aboard'; }
}
// La que se abre: Cuentas, solo si está encendida.
export const pickCrewTab=(tab,ledger)=>tab==='books'&&ledger?'books':'aboard';

// Los puntos de aviso (`alert`: core/forecast.js, crewAlert). El de la pestaña sobra dentro
// de Tripulación. El del botón Spaceship sobra dentro de Spaceship y solo sale en rojo.
export const crewDots=(alert,inCrew,inShip)=>({ tab:inCrew?null:alert, btn:!inShip&&alert==='red'?'red':null });
