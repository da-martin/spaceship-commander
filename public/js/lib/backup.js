/* La copia de seguridad de Guardar / cargar (localStorage, BACKUPKEY): la
 * partida de antes de cargar otra, importar de TaskHero, elegir partida al
 * iniciar sesión o tocarla en el modo pruebas. Sin DOM ni localStorage: lo
 * usa features/saves.js.
 *
 * Deshacer no la borra: la intercambia con la partida actual. Así, si se
 * deshace por error, el mismo botón vuelve a donde estabas (`redo`). */

// {at, data, redo?} bien formada, o null.
export function parseBackup(raw){
  try{ const b=typeof raw==='string'?JSON.parse(raw):raw; return b?.data&&typeof b.data==='object'?b:null; }catch{ return null; }
}

// Deshacer (o rehacer): la partida que vuelve y la copia que queda en su lugar,
// que es la de ahora, marcada al revés que la usada.
export function swapBackup(current,b,now=Date.now()){
  return {data:b.data,backup:{at:now,data:current,redo:!b.redo}};
}

// Los textos del botón y de la confirmación, según la copia sea de antes de una
// carga o de antes de deshacerla.
export function undoText(b,stamp){
  return b.redo
    ?{btn:`↷ Rehacer: volver a la partida de antes de deshacer (copia del ${stamp})`,title:'VOLVER A LA PARTIDA DE ANTES DE DESHACER',ok:'Rehacer',done:'Rehecho ✓'}
    :{btn:`↶ Deshacer última carga (copia del ${stamp})`,title:'DESHACER LA ÚLTIMA CARGA',ok:'Volver a esta copia',done:'Carga deshecha ✓'};
}
