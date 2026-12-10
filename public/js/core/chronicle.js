/* Crónica: lo que has vivido de la historia de cada sistema, para siempre.
 *
 * La bitácora caduca (LOG_DAYS, LOG_MAX), y con ella se perdían las llegadas,
 * los capítulos y las pistas de Aquerón. La crónica guarda solo los hechos
 * (state.ship.chronicle, ver normChronicle en store.js): los relatos ya están
 * en systems/*.js y salen de ahí al pintarla. Lo que no está en el contenido,
 * sí: cuándo, con quién y si llegasteis a tiempo.
 *
 * Es tuya, no de la alianza: cambiar de alianza mueve state.ship.story, pero no
 * borra nada de aquí. Solo sale lo que has vivido; lo que aún no, no aparece.
 * Nada de esto guarda: lo hace quien lo llama. */
import AQUERON from '../systems/aqueron.js';
import { state } from '../store.js';
import { HOME, SYSTEMS } from '../systems.js';

const same=(a,b)=>a.k===b.k&&a.sys===b.sys&&a.n===b.n&&(a.k!=='end'||a.e===b.e);

// Apunta un hecho. Una llegada, un final o una pista, una sola vez (volver a un
// sistema no repite su llegada). Una salida, la última: si se abandonó un
// capítulo y se vuelve a salir, cuentan la fecha y los compañeros de la nueva.
export function chronicle(e){
  if(!e||(e.k!=='clue'&&(e.sys===HOME||!Object.hasOwn(SYSTEMS,e.sys??'')))) return false;
  const C=state.ship.chronicle;
  if(e.k==='go'){ const i=C.findIndex(x=>same(x,e)); if(i>=0) C.splice(i,1); }
  else if(C.some(x=>same(x,e))) return false;
  C.push({...e,at:e.at??Date.now()});
  return true;
}

// Lo que pinta la vista: un apartado por sistema, en el orden en que llegaste,
// con sus capítulos en orden; y aparte, la señal de Aquerón.
//   systems: [{id, name, art, quote, intro, travel, at, chapters:[{n, title,
//     epilogue, finale, brief, win, lost, from, to, crew, fast, done}]}]
// En el final con varias versiones, el relato de entrada es el de la que jugaste
// (`go.e`) y el desenlace, el de la que ganó tu alianza; si no fue la tuya, antes
// va lo que leíste al llegar tarde (`lost`).
//   signal:  [{n, title, story, quote, at}]
export function chronicleBook(C=state.ship.chronicle){
  const secs=new Map(), clues=new Map();
  const sec=(id)=>{ if(!secs.has(id)) secs.set(id,{id,at:null,ch:new Map()}); return secs.get(id); };
  for(const e of C){
    if(e.k==='clue'){ if(!clues.has(e.n)) clues.set(e.n,e); continue; }
    const s=sec(e.sys);
    if(e.k==='arrive'){ s.at=e.at; continue; }
    if(!s.ch.has(e.n)) s.ch.set(e.n,{n:e.n});
    s.ch.get(e.n)[e.k]=e;
  }
  const systems=[...secs.values()].map(s=>{
    const sys=SYSTEMS[s.id];
    const chapters=[...s.ch.values()].sort((a,b)=>a.n-b.n).map(({n,go,done,end})=>{
      const won=done?.e||end?.e||null, went=go?.e||won;
      const ver=(e)=>sys.endings.find(m=>m.chapter===n&&m.ending===e)||null;
      const m=sys.story[n-1]||ver(went), w=won?ver(won):m;
      if(!m) return null;
      const lost=end&&went&&went!==won?m.lost||null:null;   // el título, el de lo que viviste
      return {n,title:(lost?m:w||m).title,epilogue:!!m.epilogue,finale:n===sys.finale,brief:go||done?m.brief||null:null,
        win:done||end?w?.win||null:null,lost,
        from:go?.at??null,to:done?.at??end?.at??null,crew:go?.crew||[],fast:!!done?.fast,done:!!(done||end)};
    }).filter(Boolean);
    return {id:s.id,name:sys.name,art:sys.art,quote:sys.quote||null,intro:sys.intro||null,travel:sys.travel,at:s.at,chapters};
  });
  const signal=[...clues.values()].sort((a,b)=>a.n-b.n).map(e=>{
    const st=AQUERON.signal[e.n-1];
    return {n:e.n,title:st.log.title,story:st.log.story,quote:st.quote?AQUERON.quote:null,at:e.at};
  });
  return {systems,signal};
}

// ¿Hay algo que leer? (de un sistema, o de cualquiera)
export const hasChronicle=(sys=null)=>state.ship.chronicle.some(e=>sys?e.sys===sys:true);
