/* Gestionar miembros (lo pinta ui/alliance-view.js, en la pestaña Miembros). Expulsar se
 * usa muy poco: en vez de un botón rojo en cada fila, el fundador tiene un botón
 * «Gestionar» en la cabecera de la sección, y solo con él activado sale «Expulsar» junto
 * a los demás. Expulsar sigue pidiendo confirmación. Reparar la nave de un aliado no
 * depende de esto: está siempre en la fila.
 * Solo texto HTML, sin DOM ni partida, para poder probarlo con node --test
 * (test/alliance-manage.test.js). */

// Solo el fundador gestiona, y solo si hay alguien más a quien expulsar.
export const canManage=(a,me)=>a.founderId===me&&a.members.length>1;
// «Expulsar» junto al miembro `id`: con el modo activado y nunca junto a ti.
export const showKick=(a,me,id,manage)=>!!manage&&canManage(a,me)&&id!==me;

// La cabecera de la sección: «Miembros» y, al fundador, el botón que activa el modo.
export function membersHead(a,me,manage){
  const label='<div class="sys-label">Miembros</div>';
  if(!canManage(a,me)) return label;
  return `<div class="flex items-center justify-between gap-2 -my-2">
      ${label}
      <button type="button" data-ally="manage" aria-pressed="${!!manage}" class="h-11 px-3 rounded-lg text-xs ${manage?'text-cyan-200 font-semibold':'text-slate-400'} hover:text-slate-100">${manage?'Listo':'Gestionar'}</button>
    </div>`;
}
