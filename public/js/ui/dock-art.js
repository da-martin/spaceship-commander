/* La escena del muelle orbital (docs/plan-naves.md, fase 5): «Despiece en el anillo».
 *
 * Con la nave en el muelle, el dibujo de la nave pasa a esta escena:
 *   - el fondo del sistema, con su planeta en la esquina;
 *   - el anillo de atraque, que se llena en el sentido del reloj con el progreso del cambio;
 *   - el casco nuevo en el centro, con la bodega, los camarotes y la antena puestos;
 *   - el puente flotando delante y los motores detrás, unidos a su sitio con una línea discontinua;
 *   - las cuatro cápsulas fuera, sujetas por los brazos del anillo;
 *   - tres drones recorriendo el anillo.
 * Al cancelar, todo pasa a ámbar y va al revés: vuelve el casco de antes, del nuevo
 * queda solo el contorno, las piezas se acercan a su sitio con el progreso de la vuelta
 * y un arco ámbar avanza contra el reloj. Las animaciones son clases de index.html
 * (dk-*), que se paran con prefers-reduced-motion. */
import { HULLS } from '../config.js';
import { berths } from '../core/ship.js';
import { state } from '../store.js';
import { HOME } from '../systems.js';
import { HULL_ART } from './hull-art.js';
import { homeBackdrop, SHIP_SCALE } from './ship-view.js';

const C=150, RING=118;
const POD_DX=28, POD_DY=10, BRIDGE_DY=-30, ENG_DY=24;   // cuánto se separan las piezas (coordenadas del casco)
const POD_SLIDE=7;                                         // cuánto se desliza cada cápsula por su brazo
const PODS=['spirit','social','craft','health'];
const f1=(v)=>+v.toFixed(1);
const clamp01=(v)=>Math.min(1,Math.max(0,v));

// Lo que lleva el cambio (0–1) y, al cancelar, lo que lleva la vuelta y dónde se quedó el cambio.
// En centésimas: el dibujo solo cambia (y se repinta, reiniciando las animaciones) cada 1 %.
const pc=(v)=>Math.round(clamp01(v)*100)/100;
export function refitProgress(c,now=Date.now()){
  if(!c.back) return {p:pc((now-c.acceptedAt)/(c.endsAt-c.acceptedAt)),was:0};
  return {p:pc((now-c.backAt)/(c.endsAt-c.backAt)),was:pc((c.backAt-c.acceptedAt)/(c.hours*36e5))};
}

export function refitArt(c,now=Date.now()){
  const m=state.ship.modules, back=!!c.back, {p,was}=refitProgress(c,now);
  const id=back?c.from:c.to, H=HULL_ART[id]||HULL_ART.faro, ghost=back?HULL_ART[c.to]:null;
  const op=(k)=>(0.45+0.55*m[k].cond/100).toFixed(2);
  // Al cancelar, las piezas vuelven a su sitio con la vuelta; mientras se cambia, esperan fuera.
  const out=back?1-p:1;
  // De las coordenadas del casco a las del dibujo: su encuadre (wrap) y la escala de la nave.
  const [wx,wy,ws]=H.wrap||[0,0,1];
  const toArt=(x,y)=>[C+(wx+ws*x-C)*SHIP_SCALE,C+(wy+ws*y-C)*SHIP_SCALE];
  const inner=(body,w=H.wrap)=>`<g transform="translate(${C} ${C}) scale(${SHIP_SCALE}) translate(${-C} ${-C})">${w?`<g transform="translate(${w[0]} ${w[1]}) scale(${w[2]})">${body}</g>`:body}</g>`;
  const amber=back, ring=amber?'#f59e0b':'#22d3ee', metal=amber?'#b45309':'#475569', light=amber?'#fbbf24':'#67e8f9';

  // dónde queda cada cápsula, separada de su sitio
  const pods=H.podAt.map(([x,y],i)=>{ const dx=(x<C?-POD_DX:POD_DX)*out, dy=(i<2?-POD_DY:POD_DY)*out; return {x,y,dx,dy}; });
  const podSvg=H.pods(PODS.map(k=>m[k].lv));

  let s=`<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" class="block w-full h-auto sm:h-full" role="img" aria-label="${back
    ?`Nave en el muelle orbital: vuelve a montarse el casco ${HULLS[c.from].name}, la vuelta va al ${Math.round(p*100)} %`
    :`Nave en el muelle orbital: el casco ${HULLS[c.to].name}, desmontado dentro del anillo de atraque, al ${Math.round(p*100)} %`}">
  <defs>
    <linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
    <linearGradient id="podG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a1220"/><stop offset=".35" stop-color="#22385a"/><stop offset="1" stop-color="#0a1220"/></linearGradient>
    <radialGradient id="skyG"><stop offset="0" stop-color="${amber?'#3a2a12':'#1b3a52'}" stop-opacity="${amber?.4:.45}"/><stop offset="1" stop-color="${amber?'#3a2a12':'#1b3a52'}" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="150" cy="150" r="128" fill="url(#skyG)"/>${homeBackdrop(state.ship.system||HOME)}`;

  // el anillo: carril, marcas y progreso (cian, en el sentido del reloj; al cancelar, ámbar al revés)
  // El arco se calcula a mano: con pathLength y un giro en espejo, Chromium alargaba el de la vuelta.
  const arc=(pct,color,opacity,rev)=>{
    const st=`fill="none" stroke="${color}"${opacity<1?` stroke-opacity="${opacity}"`:''} stroke-width="3.5" stroke-linecap="round"`;
    if(pct>=0.999) return `<circle cx="${C}" cy="${C}" r="${RING}" ${st}/>`;
    const a=pct*2*Math.PI, x=f1(C+(rev?-1:1)*RING*Math.sin(a)), y=f1(C-RING*Math.cos(a));
    return `<path d="M${C} ${C-RING} A${RING} ${RING} 0 ${pct>0.5?1:0} ${rev?0:1} ${x} ${y}" ${st}/>`;
  };
  s+=`<circle cx="${C}" cy="${C}" r="${RING}" fill="none" stroke="#1e293b" stroke-width="8"/>
  <circle cx="${C}" cy="${C}" r="126" fill="none" stroke="#334155" stroke-width="4" pathLength="120" stroke-dasharray="0.6 4.4"/>`;
  s+=back?arc(was,'#22d3ee',.18,false)+(p>0?arc(p,ring,1,true):''):(p>0?arc(p,ring,1,false):'');

  // el casco, con lo que va dentro; del nuevo, al cancelar, solo el contorno
  let body='';
  if(ghost) body+=`<path d="${ghost.outline}" fill="none" stroke="#f59e0b" stroke-opacity=".28" stroke-width="1.6" stroke-dasharray="2 8" stroke-linejoin="round"/>`;
  body+=(H.under||'')+H.hull;
  body+=`<g opacity="${op('comms')}">${H.comms(m.comms.lv)}</g><g opacity="${op('quarters')}">${H.quarters(berths())}</g><g opacity="${op('cargo')}">${H.cargo(m.cargo.lv)}</g>`;
  // líneas discontinuas de cada pieza a su sitio (solo mientras se cambia)
  if(!back) body+=`<g class="dk-flow" fill="none" stroke="#67e8f9" stroke-opacity=".6" stroke-width="1.4" stroke-dasharray="3 4"><path d="${
    pods.map(q=>`M${q.x} ${q.y} L${f1(q.x+q.dx)} ${f1(q.y+q.dy)}`).join(' ')} M${C} ${H.bridgeY} L${C} ${H.bridgeY+BRIDGE_DY}"/></g>`;
  // el puente y los motores, fuera de su sitio; mientras se cambia, flotan un poco
  const bob=(cls,svg)=>back?svg:`<g class="${cls}">${svg}</g>`;
  body+=`<g transform="translate(0 ${f1(BRIDGE_DY*out)})" opacity="${op('bridge')}">${bob('dk-bob',H.bridge)}</g>`;
  body+=`<g transform="translate(0 ${f1(ENG_DY*out)})" opacity="${op('engines')}">${bob('dk-drift',H.engines)}</g>`;
  s+=inner(body);

  // los brazos del anillo, del carril a cada cápsula
  const arms=pods.map(q=>{ const [ax,ay]=toArt(q.x+q.dx,q.y+q.dy), d=Math.hypot(ax-C,ay-C)||1, ux=(ax-C)/d, uy=(ay-C)/d;
    return {x1:f1(C+RING*ux),y1:f1(C+RING*uy),x2:f1(ax),y2:f1(ay)}; });
  s+=`<g stroke="${metal}" stroke-width="3" stroke-linecap="round">${arms.map(a=>`<line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}"/>`).join('')}</g>`;
  // mientras se cambia, cada cápsula se desliza hacia fuera y hacia dentro a lo largo de su brazo
  const slide=(q,i,svg)=>{ if(back) return svg; const d=Math.hypot(q.dx,q.dy)||1;
    return `<g class="dk-slide${i%2?' b2':''}" style="--sx:${f1(POD_SLIDE*q.dx/d)}px;--sy:${f1(POD_SLIDE*q.dy/d)}px">${svg}</g>`; };
  s+=inner(pods.map((q,i)=>`<g transform="translate(${f1(q.dx)} ${f1(q.dy)})" opacity="${op(PODS[i])}">${slide(q,i,podSvg[i])}</g>`).join(''));
  s+=`<g fill="#334155" stroke="${amber?'#f59e0b':'#94a3b8'}" stroke-width="1">${arms.map((a,i)=>`<circle cx="${a.x1}" cy="${a.y1}" r="3.5"${amber?` class="dk-blink${i>1?' b2':''}"`:''}/>`).join('')}</g>`;

  // tres drones recorren el anillo con una luz que parpadea
  const drones=[[150,26],[253.9,206],[46.1,206]];
  s+=`<g class="dk-drones${back?' back':''}" style="transform-origin:${C}px ${C}px"><g fill="#1e293b" stroke="${amber?metal:'#94a3b8'}" stroke-width="1">${
    drones.map(([x,y])=>`<path d="M${x} ${y} L${f1(x+6)} ${y+6} L${x} ${y+12} L${f1(x-6)} ${y+6} Z"/>`).join('')}</g><g fill="${light}">${
    drones.map(([x,y],i)=>`<circle cx="${x}" cy="${y+6}" r="1.6" class="dk-blink${i===1?' b2':''}"/>`).join('')}</g></g>`;
  return s+'</svg>';
}
