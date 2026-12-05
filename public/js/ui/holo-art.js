/* Holograma de navegación: la escena de cada sistema en la lista de viajes de la
 * alianza, dibujada a trazos sobre una rejilla, como la proyecta el ordenador de
 * a bordo. Los datos del destino van encima, como lecturas del escáner (alliance-view.js).
 *
 * Cada sistema tiene su color (`HOLO[id].c`), su código de tres letras y su
 * silueta (`HOLO[id].art`, en un lienzo de 300×150 que se recorta para llenar la
 * tarjeta, así que lo importante va hacia el centro). Para un sistema nuevo basta
 * con añadir aquí su entrada; sin ella, sale la rejilla con estrellas en cian. */

// Estilo de una forma: `p` de 0 a 100 dice cuánto pesa (100 es lo que brilla: soles, anillo).
const F=(c,p)=>`style="fill:${c};fill-opacity:${p>=100?.18:.05};stroke:${c};stroke-opacity:${(.35+p/160).toFixed(2)};stroke-width:${p>=100?1.4:1}"`;
const L=(c,o,w=1)=>`fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}"`;

const HOLO={
  // Sistema Madre: el horizonte de casa y la estación de los muelles, con sus balizas.
  madre:{c:'#7dd3fc', code:'MAD', art:(c)=>`
    <circle cx="150" cy="322" r="232" ${F(c,40)}/>
    <path d="M60 110 q30 -10 58 -2 q14 8 -4 14 M178 102 q26 -8 52 2 q8 8 -12 10" ${L(c,.45)}/>
    <ellipse cx="150" cy="56" rx="38" ry="10" ${F(c,100)}/>
    <circle cx="150" cy="56" r="6" ${F(c,100)}/>
    <path d="M112 56 H96 M188 56 H204 M150 46 V30" ${L(c,.8)}/>
    <circle cx="96" cy="56" r="2.2" fill="${c}"/><circle cx="204" cy="56" r="2.2" fill="${c}"/><circle cx="150" cy="30" r="2.2" fill="${c}"/>`},
  // el Umbral: el agujero negro con su anillo y un par de mundos en órbita.
  umbral:{c:'#7dd3fc', code:'UMB', art:(c)=>`
    <ellipse cx="150" cy="72" rx="74" ry="15" ${L(c,.9,1.4)}/>
    <circle cx="150" cy="72" r="30" style="fill:#020617;stroke:${c};stroke-opacity:.7"/>
    <path d="M76 72 a74 15 0 0 0 148 0" ${L(c,.95,1.4)}/>
    <circle cx="112" cy="122" r="5" ${F(c,70)}/><circle cx="198" cy="116" r="8" ${F(c,40)}/>`},
  // Betelgeuse: el sol rojo que se pone tras las torres, y la lluvia.
  betelgeuse:{c:'#f87171', code:'BTL', art:(c)=>`
    <circle cx="150" cy="130" r="62" ${F(c,45)}/><circle cx="150" cy="130" r="46" ${F(c,100)}/>
    <path d="M0 150 V110 h16 V92 h10 V120 h14 V74 h18 V150Z M84 150 V118 h12 V150Z M200 150 V104 h12 V80 h10 V112 h16 V64 h16 V150Z M262 150 V96 h14 V120 h24 V150Z" ${F(c,8)}/>
    <g ${L(c,.3)}>${Array.from({length:24},(_,i)=>`<line x1="${i*13}" y1="${i*41%110}" x2="${i*13-6}" y2="${i*41%110+16}"/>`).join('')}</g>`},
  // Zeta Reticuli: dos soles pálidos, la luna de las tormentas y las refinerías.
  zeta:{c:'#a3b899', code:'ZTR', art:(c)=>`
    <circle cx="130" cy="44" r="15" ${F(c,100)}/><circle cx="162" cy="32" r="8" ${F(c,75)}/>
    <circle cx="198" cy="76" r="11" ${F(c,28)}/><path d="M192 74 q6 -5 11 1 q2 6 -5 7" ${L(c,.6)}/>
    <rect y="118" width="300" height="32" ${F(c,12)}/>
    <path d="M0 150 V124 h24 V108 h8 v16 h22 V96 h6 V80 h6 V96 h10 v28 h30 V112 h12 V90 h8 v22 h24 V128 h26 V100 h6 V84 h6 V100 h10 v24 h40 V116 h62 v34Z" ${F(c,24)}/>`},
  // Canopo: el sol blanco sobre las dunas.
  canopo:{c:'#fcd9a0', code:'CNP', art:(c)=>`
    <circle cx="180" cy="48" r="22" ${F(c,100)}/>
    <path d="M0 95 q60 -24 130 -4 q80 22 170 -10 V150 H0Z" ${F(c,34)}/>
    <path d="M0 115 q70 -20 150 2 q80 20 150 -8 V150 H0Z" ${F(c,22)}/>
    <path d="M0 135 q90 -18 170 0 q70 14 130 -6 V150 H0Z" ${F(c,13)}/>`},
};

// Aquerón: un hueco sin estrella, la orilla de un río y naves quietas en el agua.
// Mientras es una señal (core/aqueron.js), el dibujo se forma con las pistas:
// 'aqueron-1' es solo interferencia, 'aqueron-2' deja entrever el hueco,
// 'aqueron-3' añade el río y 'aqueron', la tarjeta completa, cierra el hueco
// (como las coordenadas) y pone las naves.
const AQR='#a8a2c8';
const noise=(c,o)=>`<g ${L(c,o)} stroke-dasharray="2 7">${[18,47,83,121,139].map(y=>`<line x1="0" y1="${y}" x2="300" y2="${y}"/>`).join('')}</g>`;
const hollow=(c,o,whole)=>`<circle cx="150" cy="58" r="32" style="fill:#020617;fill-opacity:${o<.3?.4:1};stroke:${c};stroke-opacity:${o}${whole?'':';stroke-dasharray:3 5'}"/>`;
const river=(c)=>`<path d="M0 112 q75 -12 150 0 q75 12 150 0" ${L(c,.4)}/>
    <path d="M0 126 q75 -10 150 0 q75 10 150 0" ${L(c,.2)}/>`;
const ships=(c)=>`<path d="M58 110 h18 l-4 5 h-10Z M126 104 h24 l-5 6 h-14Z M214 108 h16 l-3 5 h-10Z" ${F(c,60)}/>`;
Object.assign(HOLO,{
  'aqueron-1':{c:AQR, code:'???', art:(c)=>noise(c,.35)},
  'aqueron-2':{c:AQR, code:'AQR', art:(c)=>noise(c,.2)+hollow(c,.15)},
  'aqueron-3':{c:AQR, code:'AQR', art:(c)=>noise(c,.1)+hollow(c,.3)+river(c)},
  aqueron:{c:AQR, code:'AQR', art:(c)=>hollow(c,.6,true)+river(c)+ships(c)},
});
const PLAIN={c:'#67e8f9', code:'', art:()=>''};

export const holoOf=(id)=>HOLO[id]||PLAIN;

const STARS=[[30,20],[70,40],[240,18],[270,50],[110,14],[220,36],[20,70],[285,84]];
const cache={};
// El fondo de la tarjeta: rejilla, esquinas de visor, estrellas y la silueta del sistema.
export function holoScene(id){
  if(cache[id]) return cache[id];
  const {c,art}=holoOf(id);
  const grid=Array.from({length:15},(_,i)=>`<line x1="${i*20+10}" y1="0" x2="${i*20+10}" y2="150"/>`).join('')
    +Array.from({length:8},(_,i)=>`<line x1="0" y1="${i*20+5}" x2="300" y2="${i*20+5}"/>`).join('');
  return cache[id]=`<svg class="holo-bg" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="${c}" stroke-opacity=".07">${grid}</g>
    <path d="M6 18 V6 H18 M282 6 H294 V18 M294 132 V144 H282 M18 144 H6 V132" ${L(c,.7,1.5)}/>
    ${STARS.map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9" fill="${c}" opacity=".5"/>`).join('')}
    ${art(c)}</svg>`;
}
