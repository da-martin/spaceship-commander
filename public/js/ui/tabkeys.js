/* El teclado en una lista de pestañas, como manda el patrón de pestañas accesibles:
 * solo la abierta se alcanza con el tabulador, y desde ella las flechas pasan a la de
 * al lado (en círculo), Inicio a la primera y Fin a la última. Lo usan la vista Alianza
 * (ui/alliance-tabs.js) y Starport (ui/starport-view.js). Sin DOM, para poder
 * probarlo con node --test (test/tabkeys.test.js). */

// La pestaña a la que se pasa desde `cur` con la tecla `key`; null con cualquier otra
// tecla o si `cur` no está entre `ids`.
export function tabKey(cur,key,ids){
  const i=ids.indexOf(cur), n=ids.length;
  const j={ArrowRight:i+1,ArrowLeft:i-1+n,Home:0,End:n-1}[key];
  return j==null||i<0?null:ids[j%n];
}
