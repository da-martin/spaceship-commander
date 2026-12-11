/* Qué hacer al comparar la partida de este dispositivo con la de la nube
 * (docs/plan-urgentes.md, punto 2). Sin DOM ni red: lo usa sync/cloud.js.
 *
 * El dispositivo guarda en su enlace con la cuenta la versión de la nube de la
 * que parte (`rev`) y si desde entonces tiene cambios tuyos sin subir (`dirty`).
 * Los guardados automáticos (cambio de día, señal del tablón) no cuentan: se
 * vuelven a calcular sobre la partida que se adopte.
 *
 * | La nube…               | Sin cambios tuyos | Con cambios tuyos |
 * |------------------------|-------------------|-------------------|
 * | sigue en tu versión    | 'same'            | 'push'            |
 * | tiene una versión nueva| 'adopt'           | 'ask'             |
 *
 * Antes, con versión nueva se adoptaba siempre, y lo que no había llegado a
 * subirse se perdía sin aviso. */

// `linked`: el enlace es de esta misma cuenta. `empty`: la partida local está vacía.
export function syncPlan({ srvRev, linked, linkRev, dirty, empty }){
  if(srvRev===0) return 'push';                       // cuenta nueva: sube lo de aquí
  if(linked&&linkRev===srvRev) return dirty?'push':'same';
  if(linked) return dirty?'ask':'adopt';              // otro dispositivo escribió después
  return empty?'adopt':'ask';                         // primera vez aquí con esta cuenta
}

// La subida chocó (409: otro dispositivo escribió). Sin cambios tuyos, lo de
// aquí era automático: se adopta la nube sin preguntar.
export const conflictPlan = ({ dirty }) => dirty?'ask':'adopt';

// El enlace guardado, normalizado: {user, rev, dirty} o null.
export function parseLink(raw){
  let l; try{ l=JSON.parse(raw||'null'); }catch{ return null; }
  if(!l||typeof l.user!=='string') return null;
  return { user:l.user, rev:Number.isInteger(l.rev)&&l.rev>=0?l.rev:0, dirty:l.dirty===true };
}
