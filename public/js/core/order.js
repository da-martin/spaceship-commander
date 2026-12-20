/* Orden manual de hábitos y tareas: el campo `ord` y las operaciones para
 * mover filas. Sin DOM ni estado global (regla de core/).
 * Lo que no tiene `ord` conserva el orden automático de siempre; en cuanto un
 * bloque se ordena a mano, la lista entera del tipo recibe un `ord` único y
 * creciente. Así lo oculto por un filtro, lo plegado o verificarse en otra vista
 * (Hoy / Tareas / Hábitos) no cambia de sitio. */
import { etaDays, todayStr } from '../util.js';
import { isScheduledToday } from './habits.js';

const MAX_ORD = 1e9;

export function normOrd(v){
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= MAX_ORD ? v : null;
}
export const ordOf = (x) => normOrd(x?.ord);

// Siguiente valor global del tipo: las altas nuevas quedan al final del bloque.
export function nextOrd(list){
  let m = -1;
  for(const x of list || []){
    const o = ordOf(x);
    if(o !== null && o > m) m = o;
  }
  return m + 1;
}

// Compara por `ord` cuando existe; sin él (o empatados) manda el orden de siempre.
// Un elemento sin `ord` va antes que uno ordenado: así un alta nueva con `ord`
// queda al final de su bloque y un bloque sin tocar sigue igual.
const ordKey = (x) => ordOf(x) ?? -Infinity;
export function ordComparator(fallback){
  return (a,b) => {
    const oa = ordKey(a), ob = ordKey(b);
    if(oa !== ob) return oa < ob ? -1 : 1;
    return fallback ? fallback(a,b) : 0;
  };
}

/* Comparadores automáticos que ya usaban las listas (se conservan exactos para
 * que, sin orden manual, nada se mueva ni un puesto). */
export const PRI_TITLE_CMP = (a,b) => (b.priority - a.priority) || a.title.localeCompare(b.title, 'es');
export const OVER_CMP = (a,b) => (b.priority - a.priority) || (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0);
export const PRI_DUE_CMP = (a,b) => (b.priority - a.priority) || ((a.dueDate || '9999') < (b.dueDate || '9999') ? -1 : (a.dueDate || '9999') > (b.dueDate || '9999') ? 1 : 0);
export const habitRange = (h) => !isScheduledToday(h) ? 9 : ({daily:0, weekly:1, monthly:2, free:3, neg:4}[h.type] ?? 2);
export const HABIT_CMP = (a,b) => (habitRange(a) - habitRange(b)) || PRI_TITLE_CMP(a,b);

// Comparador del listado completo de cada tipo: la base para inicializar ords.
export const baseComparator = (kind) => kind === 'task' ? PRI_DUE_CMP : HABIT_CMP;

// Grupo de fecha de una tarea abierta, igual que los grupos de Tareas.
export function taskSection(x, t = todayStr()){
  if(!x.dueDate) return 'none';
  if(x.dueDate < t) return 'over';
  if(x.dueDate === t) return 'today';
  return etaDays(x.dueDate) <= 7 ? 'week' : 'later';
}

/* Prepara el orden manual de un tipo la primera vez que se mueve una fila.
 * Si ya todos tienen un `ord` único no toca nada. Si no, ordena todo el tipo
 * con su orden automático actual (respetando los `ord` que ya hubiera) y cambia
 * solo los puestos de las filas visibles por el orden que se ve en pantalla.
 * Así el resto de filas conserva exactamente su sitio. */
export function ensureKindOrd(all, visible, baseCmp = PRI_DUE_CMP){
  if(!all.length) return false;
  const ords = all.map(ordOf);
  if(ords.every(o => o !== null) && new Set(ords).size === ords.length) return false;
  const base = [...all].sort(ordComparator(baseCmp));
  const allSet = new Set(all);
  const vis = (visible || []).filter(x => allSet.has(x));
  if(vis.length){
    const ids = new Set(vis.map(x => x.id));
    const slots = [];
    base.forEach((x, i) => { if(ids.has(x.id)) slots.push(i); });
    if(slots.length === vis.length) slots.forEach((pos, k) => { base[pos] = vis[k]; });
  }
  base.forEach((x, i) => { x.ord = i; });
  return true;
}

// Mueve una posición entre las filas visibles del bloque (intercambia sus ord).
export function moveByOrd(visible, id, dir){
  if(!visible.every(x => ordOf(x) !== null)) return false;
  const i = visible.findIndex(x => x.id === id);
  if(i < 0) return false;
  const j = i + dir;
  if(j < 0 || j >= visible.length) return false;
  const a = visible[i], b = visible[j];
  const tmp = a.ord; a.ord = b.ord; b.ord = tmp;
  return true;
}

// Lleva una fila junto a otra (antes o después) dentro de las visibles; rota
// sus `ord` para que las ocultas entre medias no se muevan de sitio.
export function moveToOrd(visible, id, targetId, after){
  if(!visible.every(x => ordOf(x) !== null)) return false;
  const from = visible.findIndex(x => x.id === id);
  if(from < 0 || id === targetId) return false;
  const beforeIds = visible.map(x => x.id);
  const item = visible[from];
  const rest = visible.filter((_, k) => k !== from);
  const ti = rest.findIndex(x => x.id === targetId);
  if(ti < 0) return false;
  rest.splice(after ? ti + 1 : ti, 0, item);
  const afterIds = rest.map(x => x.id);
  if(afterIds.every((v, k) => v === beforeIds[k])) return false;
  const vals = visible.map(y => ordOf(y)).sort((a,b) => a - b);
  rest.forEach((x, k) => { x.ord = vals[k]; });
  return true;
}
