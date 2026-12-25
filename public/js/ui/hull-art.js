/* Los dibujos de los cascos (docs/plan-naves.md, fase 4), sacados de los bocetos
 * del lienzo «Diseños de nave». Cada casco dice dónde y cómo van sus piezas;
 * shipArt() (ui/ship-view.js) las monta en este orden:
 *   under   — lo que va debajo de los motores (anillo del Halo, proas laterales del Tridente…)
 *   motores — las estelas y las toberas (encima del casco si `top`)
 *   hull    — el casco
 *   módulos — puente, antena, camarotes, bodega y las cuatro cápsulas
 *
 * `wrap`: [x, y, escala] si el casco lleva su propio encuadre (los más anchos).
 * `antAt`: [x, y] del pie del mástil de la antena, si no está en [150, 118]; de ahí sale su
 * línea discontinua en el muelle (ui/dock-art.js).
 * Como en el Faro, cada módulo crece con su nivel y se apaga con su estado
 * (el `op` que pasa shipArt). Las coordenadas son las del viewBox 300×300. */

import { A, AMB, antenna, ball, beam, bells, block, both, cabins, cbox, core, curve, dome, drum, glass, hazard, hold, hot, lit, neon, paint, path, ring, seam, side, slab, stud, sym, tube, tunnel } from './hull-kit.js';

const MOD='fill="#16273f" stroke="#3f7f96"';   // módulo
const LINE='stroke="#2a4c68" stroke-width="1.2"';
const GLASS='#9fe7f5';
const DISH='fill="#0e3a4a" stroke="'+A+'" stroke-width="1.3"';
const LIGHT=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#0e3a4a" stroke="${A}" stroke-width="1.2"/>`;
const rows=(n,cols)=>Math.max(1,Math.ceil(n/cols));
const dots=(n,cols,x0,dx,y0,dy,r=2)=>Array.from({length:n},(_,i)=>`<circle cx="${x0+dx*(i%cols)}" cy="${y0+dy*Math.floor(i/cols)}" r="${r}" fill="${GLASS}" fill-opacity=".55"/>`).join('');
// El mástil arranca bajo la cabina: si sube más, el plato se dibuja sobre el cristal.
const mast=(top=102)=>`<line x1="150" y1="118" x2="150" y2="${top}" stroke="${A}" stroke-width="1.6"/>`;
const ellDish=(lv,base=7,cy=100,ry=4)=>`<ellipse cx="150" cy="${cy}" rx="${base+lv}" ry="${ry}" ${DISH}/>`;
// Estelas de los demás cascos: de nivel 0 a 5 de Motores, del 75 % al 125 % de ancho.
// El 5.º valor pide alargarlas hacia atrás en el salto, sin que el brillo suba por el casco.
const exhScale=(lv)=>0.75+0.1*lv;
// Las estelas de unas toberas [x, y de la boca, ancho]: el halo y, dentro, el núcleo de la llama.
const flames=(list,lv,big)=>{ const f=exhScale(lv); return list.flatMap(([x,y,w])=>[[x,y+w*.4,w*.55*f,w*big,true],[x,y+w*.35,w*.3*f,w*.85*big,true]]); };

// Detalle industrial (remaches, rejillas, marcas). Usado por Dardo/Mula/Mantis/Yunque.
const RIVET=(x,y,r=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#5c93ad" fill-opacity=".9"/>`;
const rivets=(pts,r=1.5)=>pts.map(([x,y])=>RIVET(x,y,r)).join('');
// Placa soldada sobre el casco: el parche de taller que llevan las naves viejas.
const plate=(d,fill='#1b2c47',stroke='#3f7f96')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>`;
const vent=(x,y,w,h,n=4)=>`<g fill="#0a1220" stroke="#2a4c68" stroke-width=".6">${Array.from({length:n},(_,i)=>`<rect x="${x}" y="${y+i*(h/n)}" width="${w}" height="${Math.max(1,h/n-1.2)}" rx="1"/>`).join('')}</g>`;

/* Miniaturas de los cascos (ui/dock-view.js): la silueta de cada casco, con las
 * mismas letras de color que sustituye hullThumb(). Una por casco del catálogo. */
export const HULL_THUMB={
  faro:`<g fill="F" stroke="L" stroke-width="4"><rect x="115" y="246" width="22" height="24" rx="3"/><rect x="163" y="246" width="22" height="24" rx="3"/><rect x="138" y="248" width="24" height="28" rx="3"/></g>
    <path d="M178 104 L190 150 L246 212 L248 240 L212 246 L88 246 L52 240 L54 212 L110 150 L122 104 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <g fill="F" stroke="L" stroke-width="4"><rect x="94" y="180" width="15" height="36" rx="6"/><rect x="191" y="180" width="15" height="36" rx="6"/><rect x="73" y="200" width="14" height="32" rx="6"/><rect x="213" y="200" width="14" height="32" rx="6"/></g>
    <path d="M150 10 L165 16 L177 44 L181 90 L183 170 L186 236 L170 250 L130 250 L114 236 L117 170 L119 90 L123 44 L135 16 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 33 L163 37 L169 55 L150 61 L131 55 L137 37 Z" fill="G" fill-opacity=".5"/>
    <path d="M130 94 h40 v92 h-40 Z M130 134 h40 M150 198 L155 212 L155 254 L145 254 L145 212 Z" fill="none" stroke="L" stroke-width="4" stroke-linejoin="round"/>`,
  halcon:`<path d="M161 82 L194 118 L196 129 L168 122 Z M139 82 L106 118 L104 129 L132 122 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M172 126 L278 230 L280 246 L236 232 L212 242 L188 252 L112 252 L88 242 L64 232 L20 246 L22 230 L128 126 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M178 140 L194 176 L184 180 L177 170 Z M122 140 L106 176 L116 180 L123 170 Z M198 170 L216 210 L204 214 L196 202 Z M102 170 L84 210 L96 214 L104 202 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 6 L157 40 L166 84 L172 130 L178 200 L175 250 L164 262 L136 262 L125 250 L122 200 L128 130 L134 84 L143 40 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 44 L156 54 L160 80 L150 94 L140 80 L144 54 Z" fill="G" fill-opacity=".5"/>
    <path d="M139 130 h22 v24 h-22 Z M139 176 h22" fill="none" stroke="L" stroke-width="4"/>
    <path d="M139 282 h22 M168 271 h16 M116 271 h16 M194 261 h14 M92 261 h14 M219 250 h12 M69 250 h12" stroke="S" stroke-width="8"/>`,
  sombra:`<path d="M114 216 h20 M166 216 h20" stroke="S" stroke-width="8"/>
    <path d="M150 60 L168 74 L286 190 L288 200 L262 214 L238 192 L212 220 L186 196 L150 236 L114 196 L88 220 L62 192 L38 214 L12 200 L14 190 L132 74 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 84 L164 94 L194 140 L186 176 L164 196 L150 212 L136 196 L114 176 L106 140 L136 94 Z M200 118 L238 190 M100 118 L62 190" fill="none" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M202 142 L212 138 L226 160 L216 168 Z M98 142 L88 138 L74 160 L84 168 Z M230 166 L240 162 L252 182 L242 188 Z M70 166 L60 162 L48 182 L58 188 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 90 L159 98 L164 114 L150 122 L136 114 L141 98 Z" fill="G" fill-opacity=".5"/>
    <path d="M137 146 h26 v18 h-26 Z" fill="none" stroke="L" stroke-width="4"/>`,
  halo:`<path d="M88 72 L212 196 M212 72 L88 196" stroke="L" stroke-width="9"/>
    <circle cx="150" cy="134" r="81" fill="none" stroke="S" stroke-width="24"/><circle cx="150" cy="134" r="81" fill="none" stroke="F" stroke-width="15"/>
    <path d="M119 250 H133 L134 270 H118 Z M167 250 H181 L182 270 H166 Z M140 252 H160 L162 276 H138 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M118 270 h16 M166 270 h16 M138 276 h24" stroke="S" stroke-width="6"/>
    <path d="M150 10 L158 24 L165 60 L167 206 L133 206 L135 60 L142 24 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M122 200 L178 200 L196 220 L194 248 L178 258 L122 258 L106 248 L104 220 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <g fill="F" stroke="S" stroke-width="5"><circle cx="92" cy="77" r="15"/><circle cx="208" cy="77" r="15"/><circle cx="92" cy="191" r="15"/><circle cx="208" cy="191" r="15"/></g>
    <path d="M150 28 L155 36 L159 58 L150 66 L141 58 L145 36 Z" fill="G" fill-opacity=".5"/><circle cx="150" cy="230" r="11" fill="G" fill-opacity=".5"/>
    <path d="M141 102 h18 v28 h-18 Z M141 158 h18 M141 172 h18" fill="none" stroke="L" stroke-width="4"/>`,
  bastion:`<path d="M110 242 H130 L132 274 H108 Z M170 242 H190 L192 274 H168 Z M137 244 H163 L166 284 H134 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M108 274 h24 M168 274 h24 M134 284 h32" stroke="S" stroke-width="6"/>
    <path d="M177 34 L191 8 L200 11 L192 46 Z M123 34 L109 8 L100 11 L108 46 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M110 34 L82 80 L82 196 L108 246 A42 7 0 0 0 192 246 L218 196 L218 80 L190 34 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="150" cy="34" rx="40" ry="17" fill="F" stroke="S" stroke-width="5"/><ellipse cx="150" cy="37" rx="22" ry="8" fill="G" fill-opacity=".3"/>
    <path d="M82 80 A68 11 0 0 0 218 80 M82 138 A68 11 0 0 0 218 138 M82 196 A68 11 0 0 0 218 196" fill="none" stroke="L" stroke-width="4"/>
    <circle cx="150" cy="74" r="13" fill="G" fill-opacity=".5"/>
    <path d="M96 104 h16 l7 14 l-7 14 h-16 l-7 -14 Z M188 104 h16 l7 14 l-7 14 h-16 l-7 -14 Z M96 162 h16 l7 14 l-7 14 h-16 l-7 -14 Z M188 162 h16 l7 14 l-7 14 h-16 l-7 -14 Z M131 160 h38 v32 h-38 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>`,
  tridente:`<rect x="70" y="148" width="160" height="24" rx="4" fill="F" stroke="S" stroke-width="4"/>
    <path d="M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 16 L176 64 L186 250 L114 250 L124 64 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 96 L176 96 M117 214 L183 214" fill="none" stroke="L" stroke-width="3"/>
    <path d="M136 56 L164 56 L170 88 L130 88 Z" fill="G" fill-opacity=".35"/>
    <circle cx="89" cy="84" r="1.7" fill="L"/><circle cx="211" cy="84" r="1.7" fill="L"/><circle cx="89" cy="128" r="1.7" fill="L"/><circle cx="211" cy="128" r="1.7" fill="L"/>
    <path d="M80 218 h8 M96 218 h8 M196 218 h8 M212 218 h8" stroke="L" stroke-width="3"/>`,
  arca:`<g fill="F" stroke="S" stroke-width="4"><rect x="72" y="100" width="22" height="58" rx="3"/><rect x="206" y="100" width="22" height="58" rx="3"/><rect x="46" y="176" width="22" height="66" rx="3"/><rect x="232" y="176" width="22" height="66" rx="3"/></g>
    <path d="M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M128 90 L172 90 M102 160 L198 160 M76 236 L224 236" fill="none" stroke="L" stroke-width="3"/>
    <path d="M138 50 L162 50 L166 84 L134 84 Z" fill="G" fill-opacity=".35"/>
    <path d="M84 178 h8 M100 178 h8 M192 178 h8 M208 178 h8" stroke="L" stroke-width="3"/>
    <circle cx="96" cy="120" r="1.7" fill="L"/><circle cx="204" cy="120" r="1.7" fill="L"/><circle cx="96" cy="232" r="1.7" fill="L"/><circle cx="204" cy="232" r="1.7" fill="L"/>`,
  mantis:`<path d="M132 52 L104 24 L96 30 L120 66 Z M168 52 L196 24 L204 30 L180 66 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M118 120 L86 136 L82 146 L114 140 Z M182 120 L214 136 L218 146 L186 140 Z M116 196 L88 214 L90 226 L120 216 Z M184 196 L212 214 L210 226 L180 216 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 28 L176 54 L182 84 L150 94 L118 84 L124 54 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M122 90 L178 90 L196 126 L196 176 L178 198 L122 198 L104 176 L104 126 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M138 214 L162 214 L170 242 L160 268 L150 282 L140 268 L130 242 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 42 L150 56 M108 150 L192 150 M134 198 L166 198" fill="none" stroke="L" stroke-width="3"/>
    <path d="M138 60 L162 60 L168 86 L132 86 Z" fill="G" fill-opacity=".35"/>`,
  dardo:`<rect x="137" y="256" width="26" height="30" rx="3" fill="F" stroke="L" stroke-width="4"/>
    <path d="M164 190 L208 244 L213 278 L194 269 L166 250 Z M136 190 L92 244 L87 278 L106 269 L134 250 Z M162 82 L186 110 L186 122 L164 116 Z M138 82 L114 110 L114 122 L136 116 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <g fill="F" stroke="L" stroke-width="4"><rect x="118" y="127" width="14" height="38" rx="6"/><rect x="168" y="127" width="14" height="38" rx="6"/><rect x="118" y="181" width="14" height="38" rx="6"/><rect x="168" y="181" width="14" height="38" rx="6"/></g>
    <path d="M150 4 L156 30 L164 70 L169 120 L171 200 L169 252 L150 262 L131 252 L129 200 L131 120 L136 70 L144 30 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 38 L155 50 L160 75 L150 88 L140 75 L145 50 Z" fill="G" fill-opacity=".5"/>
    <path d="M140 118 h20 v24 h-20 Z M140 158 h20 M150 206 V246" fill="none" stroke="L" stroke-width="4"/>`,
  mula:`<path d="M83 242 H109 L111 278 H81 Z M191 242 H217 L219 278 H189 Z M136 246 H164 L167 282 H133 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M81 278 h30 M189 278 h30 M133 282 h34" stroke="S" stroke-width="6"/>
    <path d="M109 16 h82 v108 h-82 Z" fill="F" stroke="L" stroke-width="4"/><path d="M124 24 V116 M141 24 V116 M159 24 V116 M176 24 V116" stroke="L" stroke-width="3"/><path d="M112 70 h76" stroke="L" stroke-width="14"/>
    <path d="M192 10 L212 6 L226 20 L230 150 L196 150 L196 34 Z M108 10 L88 6 L74 20 L70 150 L104 150 L104 34 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 124 L228 128 L242 152 L240 212 L220 244 L150 250 L80 244 L60 212 L58 152 L72 128 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M131 138 L169 138 L176 152 L150 158 L124 152 Z" fill="G" fill-opacity=".5"/>
    <path d="M127 186 h46 v16 h-46 Z M127 214 h46" fill="none" stroke="L" stroke-width="4"/>
    <g fill="F" stroke="L" stroke-width="5"><circle cx="87" cy="92" r="8"/><circle cx="213" cy="92" r="8"/><circle cx="86" cy="196" r="8"/><circle cx="214" cy="196" r="8"/></g>`,
  yunque:`<path d="M75 228 H93 L95 262 H73 Z M207 228 H225 L227 262 H205 Z M110 248 H130 L132 284 H108 Z M170 248 H190 L192 284 H168 Z M139 248 H161 L163 288 H137 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M73 262 h22 M205 262 h22 M108 284 h24 M168 284 h24 M137 288 h26" stroke="S" stroke-width="6"/>
    <path d="M195 8 L206 8 L202 28 L191 28 Z M105 8 L94 8 L98 28 L109 28 Z" fill="F" stroke="S" stroke-width="4" stroke-linejoin="round"/>
    <path d="M190 116 L224 122 L240 142 L240 214 L228 234 L190 238 Z M110 116 L76 122 L60 142 L60 214 L72 234 L110 238 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M114 104 L186 104 L200 124 L200 222 L184 250 L116 250 L100 222 L100 124 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M54 24 L246 24 L260 50 L268 50 L276 66 L234 84 L212 100 L88 100 L66 84 L24 66 L32 50 L40 50 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M40 50 H124 M176 50 H260 M128 34 L172 34 L180 84 L120 84 Z M127 150 h46 v24 h-46 Z M127 190 h46" fill="none" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M136 40 L164 40 L170 61 L130 61 Z" fill="G" fill-opacity=".5"/><circle cx="150" cy="124" r="14" fill="G" fill-opacity=".6"/>
    <path d="M66 68 L92 88 L114 88 M234 68 L208 88 L186 88 M68 180 l22 -8 M68 190 l22 -8 M232 180 l-22 -8 M232 190 l-22 -8" fill="none" stroke="G" stroke-width="4" stroke-opacity=".7"/>`,
};

// El fuselaje de la Lanzadera, redondeado (x desde el eje).
const FARO_BODY=curve([[0,10],[16,18],[27,44],[31,90],[33,170],[36,236],[20,250],[-20,250],[-36,236],[-33,170],[-31,90],[-27,44],[-16,18]]);
// Las toberas de cada casco: [x, y de la boca, ancho, largo de la campana].
const FARO_JETS=[[126,268,20,24],[174,268,20,24],[150,272,24,24]], DARDO_JETS=[[150,284,26,24]],
  HALCON_JETS=[[124,270,15,22],[176,270,15,22],[99,260,13,20],[201,260,13,20],[75,250,11,18],[225,250,11,18],[150,280,22,26]],
  SOMBRA_JETS=[[124,214,20,12],[176,214,20,12]], HALO_JETS=[[126,270,16,20],[174,270,16,20],[150,276,24,24]],
  BASTION_JETS=[[120,274,24,32],[180,274,24,32],[150,284,32,30]], MULA_JETS=[[96,278,30,36],[204,278,30,36],[150,282,34,36]],
  YUNQUE_JETS=[[84,262,22,34],[216,262,22,34],[120,284,24,34],[180,284,24,34],[150,288,26,44]];
const SOMBRA_WING=sym([[0,60],[18,74],[136,190],[138,200],[112,214],[88,192],[62,220],[36,196],[0,236]]);
export const HULL_ART={
  // Lanzadera: fuselaje redondeado con alas en delta y aleta dorsal
  faro:{
    podAt:[[102,196],[198,196],[82,214],[218,214]],
    antAt:[150,88],
    outline:path(sym([...FARO_BODY.filter(([x])=>x>=0).slice(0,9),[32,122],[40,150],[94,212],[96,238],[60,244],[26,246],[20,250],[5,250.5],[5,256],[0,262]])),
    exh:(lv,big)=>flames(FARO_JETS,lv,big),
    engines:bells(FARO_JETS),
    hull:both(s=>slab(side([[24,96],[40,150],[94,212],[96,238],[60,244],[26,246]],s),{seed:321,rim:2})+lit(side([[42,158],[90,214]],s))+paint(side([[78,222],[92,222],[92,234],[70,238]],s)))
      +slab(FARO_BODY.map(([x,y])=>[150+x,y]),{b:6,t:2,seed:322,rim:2})
      +slab(cbox(150,140,44,96,4),{b:2.6,h:2})+slab(sym([[0,196],[4,210],[5,256],[0,262]]),{b:1.8,h:5,t:3,rim:1.4}),
    bridge:glass(sym([[0,34],[11,37],[17,52],[0,57]]),'M144 35V56M156 35V56'),
    comms:(lv)=>antenna([150,88],74,6.5+.8*lv),
    quarters:(n)=>cabins(n,145,34,9),
    cargo:(lv)=>hold(98,34,18+4*lv),
    pods:(lv)=>[[102,196,15,36],[198,196,15,36],[82,214,14,32],[218,214,14,32]].map((q,i)=>tube(...q,lv[i])),
  },

  // Abanico: el Picado con siete motores, uno grande en el eje y tres por costado, menguantes
  halcon:{
    podAt:[[114.5,160],[185.5,160],[94,193],[206,193]],
    antAt:[150,120],
    outline:path(sym([[0,6],[7,40],[16,84],[17,94.5],[44,118],[46,128],[21.5,123],[128,230],[130,246],[86,232],[62,242],[38,252],[22.5,253],[14,262],[0,264]])),
    wrap:[21,21,.86],   // las alas llegan casi al borde: al 86 %, centrado, pesa como las demás
    exh:(lv,big)=>flames(HALCON_JETS,lv,big),
    engines:bells(HALCON_JETS),
    hull:both(s=>slab(side([[14,92],[44,118],[46,128],[18,122]],s),{b:3,t:2,rim:1.4})
        +slab(side([[22,126],[128,230],[130,246],[86,232],[62,242],[38,252],[20,256]],s),{seed:31,rim:2})
        +seam(side([[34,152],[78,236]],s))+seam(side([[60,178],[104,238]],s))+paint(side([[104,214],[116,226],[112,238],[100,236]],s),.55))
      +slab(sym([[0,6],[7,40],[16,84],[22,130],[28,200],[25,250],[14,262],[0,264]]),{seed:32,rim:2})
      +slab(sym([[0,96],[11,104],[15,140],[18,214],[12,244],[0,246]]),{b:3.6,h:4,t:2,seed:33}),
    bridge:glass(sym([[0,44],[5,54],[9,78],[6,90],[0,92]]),'M142 70H158'),
    comms:(lv)=>antenna([150,120],108,5.5+.7*lv),
    quarters:(n)=>cabins(n,170,23),
    cargo:(lv)=>hold(129,22,13+2.6*lv),
    pods:(lv)=>[-1,1,-1,1].map((s,i)=>i<2
      ?block(side([[28,140],[38,146],[44,176],[34,180],[27,170]],s),150+s*35.5,160,lv[i])
      :block(side([[48,170],[60,178],[66,210],[54,214],[46,202]],s),150+s*56,193,lv[i])),
  },

  // Navaja: un ala ancha y facetada, con neón en las puntas
  sombra:{
    podAt:[[86,153],[214,153],[59,175],[241,175]],
    antAt:[150,137],
    outline:path(SOMBRA_WING),
    wrap:[21,33,.86],   // como el Halcón, y más a popa: así los drones del muelle sueldan sobre chapa
    exh:(lv,big)=>flames(SOMBRA_JETS,lv,big),
    engines:bells(SOMBRA_JETS),
    hull:slab(SOMBRA_WING,{t:0,seed:61,rim:1.8,plates:{op:.8,w:[16,22],h:[20,30]}})
      +slab(sym([[0,84],[14,94],[44,140],[36,176],[14,196],[0,212]]),{h:4,seed:62,plates:{op:.7}})
      +both(s=>seam(side([[50,116],[88,192]],s))+seam(side([[92,158],[112,210]],s))+neon(side([[136,192],[112,211],[90,190]],s),1.2)),
    bridge:glass(sym([[0,92],[7,98],[12,112],[0,118]]),'M150 94V116'),
    comms:(lv)=>antenna([150,137],126,5+.6*lv),
    quarters:(n)=>cabins(n,169,23,5.8),
    cargo:(lv)=>hold(143,26,13+1.8*lv),
    pods:(lv)=>[-1,1,-1,1].map((s,i)=>i<2
      ?block(side([[52,142],[62,138],[76,160],[66,168]],s),150+s*64,153,lv[i],1)
      :block(side([[80,166],[90,162],[102,182],[92,188]],s),150+s*91,175,lv[i],1)),
  },

  // Corona: un anillo con radios en aspa, cuatro depósitos esféricos y el núcleo a popa
  halo:{
    podAt:[[92,77],[208,77],[92,191],[208,191]],
    antAt:[150,90],
    outline:'M150 10 L158 24 L161.7 42.8 A92 92 0 0 1 192.2 215.8 L196 220 L194 248 L178 258 L122 258 L106 248 L104 220 L107.8 215.8 A92 92 0 0 1 138.3 42.8 L142 24 Z M80 134 A70 70 0 1 1 220 134 A70 70 0 1 1 80 134 Z',
    under:beam([[88,72],[212,196]],9)+beam([[212,72],[88,196]],9)+ring(150,134,92,22),
    exh:(lv,big)=>flames(HALO_JETS,lv,big),
    engines:bells(HALO_JETS),
    hull:slab(sym([[0,10],[8,24],[15,60],[17,206],[0,214]]),{seed:91,rim:2})
      +slab(sym([[0,196],[28,200],[46,220],[44,248],[28,258],[0,258]]),{b:6,seed:92,rim:2})+core(150,232,9),
    bridge:glass(sym([[0,28],[5,36],[9,58],[0,64]]),'M143 46H157'),
    comms:(lv)=>antenna([150,90],78,5.5+.7*lv),
    quarters:(n)=>cabins(n,153,23),
    cargo:(lv)=>hold(100,20,14+3.6*lv),
    pods:(lv)=>[[92,77],[208,77],[92,191],[208,191]].map(([x,y],i)=>ball(x,y,14,lv[i])),
  },

  // Tonel: un cilindro con la boca encendida, dos cuernos y placas hexagonales
  bastion:{
    podAt:[[104,118],[196,118],[104,176],[196,176]],
    antAt:[150,119],
    outline:'M182.5 24 L191 8 L200 11 L192.5 39 L218 80 L218 196 L192 246 A42 7.1 0 0 1 108 246 L82 196 L82 80 L107.5 39 L100 11 L109 8 L117.5 24 A40 16.8 0 0 1 182.5 24 Z',
    exh:(lv,big)=>flames(BASTION_JETS,lv,big),
    engines:bells(BASTION_JETS),
    hull:both(s=>slab(side([[27,34],[41,8],[50,11],[42,42]],s),{b:2.6,h:2,t:2,rim:1.8}))
      +drum([[34,40],[80,68],[196,68],[246,42]],[80,138,196],3)+tunnel(34,40)
      +hazard([[126,224],[138,226.4],[150,227],[162,226.4],[174,224]],3.4),
    bridge:dome(74,12),
    comms:(lv)=>antenna([150,119],105,6.5+.7*lv),
    quarters:(n)=>cabins(n,157,40,7.4),
    cargo:(lv)=>hold(125,38,14+1.6*lv),
    pods:(lv)=>[[104,118],[196,118],[104,176],[196,176]].map(([x,y],i)=>block([[x-7.7,y-14],[x+7.7,y-14],[x+14,y],[x+7.7,y+14],[x-7.7,y+14],[x-14,y]],x,y,lv[i],2,1.4)),
  },

  tridente:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[87,120],[213,120],[87,200],[213,200]],
    outline:'M150 16 L176 64 L186 250 L114 250 L124 64 Z M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z M70 148 H230 V172 H70 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[82,264,9,20],[218,264,9,20],[137,282,11,22],[163,282,11,22]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    under:`<rect x="70" y="148" width="160" height="24" rx="4" fill="#132037" stroke="${A}" stroke-width="1.8"/>
  <path d="M108 150 L108 170 M192 150 L192 170" ${LINE}/>
  <g fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"><path d="M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z"/><path d="M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z"/></g>
  <path d="M86 70 L86 140 M214 70 L214 140" ${LINE}/>
  ${rivets([[88,80],[212,80],[88,120],[212,120],[78,184],[222,184],[80,222],[220,222]],1)}
  ${plate('M79 94 L91 94 L93 130 L79 130 Z')}${rivets([[83,101],[88,101],[83,118],[88,118]],1.1)}
  ${plate('M209 94 L221 94 L221 130 L207 130 Z')}${rivets([[212,101],[217,101],[212,118],[217,118]],1.1)}`,
    engines:`<g ${MOD} stroke-width="1.6"><rect x="76" y="232" width="13" height="18" rx="3"/><rect x="211" y="232" width="13" height="18" rx="3"/><rect x="127" y="246" width="20" height="22" rx="3"/><rect x="153" y="246" width="20" height="22" rx="3"/></g>${rivets([[82,240],[218,240],[137,256],[163,256]],.9)}`,
    hull:`<path d="M150 16 L176 64 L186 250 L114 250 L124 64 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M150 30 L150 54 M124 96 L176 96 M117 214 L183 214 M128 156 L124 240 M172 156 L176 240" fill="none" ${LINE}/>
  <g fill="${GLASS}" fill-opacity=".45">${[168,178,188,198].map(y=>`<rect x="120" y="${y}" width="4" height="3"/><rect x="176" y="${y}" width="4" height="3"/>`).join('')}</g>
  ${rivets([[126,110],[174,110],[120,140],[180,140],[122,190],[178,190],[126,236],[174,236],[150,60],[150,100]],1.1)}
  <path d="M124 118 L136 118 L136 128 L124 128 Z" fill="#182a42" fill-opacity=".7" stroke="#2a4c68" stroke-width=".9"/>${rivets([[128,121],[133,121],[128,125],[133,125]],.8)}
  <path d="M110 200 L118 200 M190 200 L182 200" stroke="#3f7f96" stroke-opacity=".6" stroke-width="1.4"/>`,
    bridge:`<path d="M136 56 L164 56 L170 88 L130 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M140 62 L160 62 L164 82 L136 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv,8),
    quarters:(n)=>`<rect x="130" y="176" width="40" height="${8+11*rows(n,3)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,3,140,10,184,11)}`,
    cargo:(lv)=>{ const h=16+3*lv; return `<rect x="128" y="122" width="44" height="${h}" rx="4" ${MOD} stroke-width="1.5"/><path d="M128 ${122+Math.round(h/2)} L172 ${122+Math.round(h/2)} M150 122 L150 ${122+h}" ${LINE}/>`; },
    pods:(lv)=>[[87,120],[213,120],[87,200],[213,200]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="10" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,2+lv[i])}`),
  },

  arca:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[115,131],[185,131],[106,203],[194,203]],
    outline:'M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[90,284,10,18],[114,284,10,18],[186,284,10,18],[210,284,10,18]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    // Carguero de trabajo: costillas a la vista, tuberías y chapa remachada por todas partes.
    under:`<g stroke="#3f7f96" stroke-width="4"><line x1="92" y1="116" x2="104" y2="116"/><line x1="92" y1="142" x2="104" y2="142"/><line x1="66" y1="192" x2="78" y2="192"/><line x1="66" y1="224" x2="78" y2="224"/><line x1="196" y1="116" x2="208" y2="116"/><line x1="196" y1="142" x2="208" y2="142"/><line x1="222" y1="192" x2="234" y2="192"/><line x1="222" y1="224" x2="234" y2="224"/></g>
  <g fill="url(#podG)" stroke="${A}" stroke-width="1.6"><rect x="72" y="100" width="22" height="58" rx="3"/><rect x="206" y="100" width="22" height="58" rx="3"/><rect x="46" y="176" width="22" height="66" rx="3"/><rect x="232" y="176" width="22" height="66" rx="3"/></g>
  <g fill="none" stroke="#3f7f96" stroke-width="1.6">
    <path d="M72 120 L94 120 M72 138 L94 138 M206 120 L228 120 M206 138 L228 138"/>
    <path d="M46 196 L68 196 M46 220 L68 220 M232 196 L254 196 M232 220 L254 220"/>
  </g>
  <g fill="#5c93ad" fill-opacity=".9">${[[76,110],[90,110],[210,110],[224,110],[50,186],[64,186],[236,186],[250,186],[50,232],[64,232],[236,232],[250,232]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
`,
    engines:`<g ${MOD} stroke-width="1.6"><rect x="80" y="248" width="20" height="24" rx="4"/><rect x="104" y="248" width="20" height="24" rx="4"/><rect x="176" y="248" width="20" height="24" rx="4"/><rect x="200" y="248" width="20" height="24" rx="4"/></g>
    <path d="M82 258 L98 258 M106 258 L122 258 M178 258 L194 258 M202 258 L218 258 M84 266 L96 266 M108 266 L120 266 M180 266 L192 266 M204 266 L216 266" stroke="#2a4c68" stroke-width="1"/>
    ${rivets([[84,254],[110,254],[180,254],[206,254],[84,268],[110,268],[180,268],[206,268]],1)}`,
    hull:`<path d="M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M128 90 L172 90 M102 160 L198 160 M76 176 L224 176 M76 236 L224 236" fill="none" ${LINE}/>
  <path d="M138 46 L162 46 L162 52 L138 52 Z" fill="#16273f" stroke="#2a4c68" stroke-width=".9"/>
  <path d="M88 176 L100 160 M212 176 L200 160" fill="none" stroke="#2a4c68" stroke-width="1.6"/>
  <path d="M80 180 L80 234 M86 180 L86 234 M214 180 L214 234 M220 180 L220 234" fill="none" stroke="#2a4c68" stroke-width="2"/>
  <path d="M90 186 L90 232 M210 186 L210 232" fill="none" stroke="#3f7f96" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M90 186 L90 232 M210 186 L210 232" fill="none" stroke="#7dd3fc" stroke-opacity=".22" stroke-width=".9"/>
  <path d="M104 158 L196 158 L196 170 L104 170 Z" fill="#0d1a2c" stroke="#2a4c68" stroke-width="1"/>
  <path d="M104 158 L112 170 M120 158 L112 170 M120 158 L128 170 M136 158 L128 170 M136 158 L144 170 M152 158 L144 170 M152 158 L160 170 M168 158 L160 170 M168 158 L176 170 M184 158 L176 170 M184 158 L192 170" stroke="#2a4c68" stroke-width=".8"/>
  ${vent(96,238,38,8,2)}${vent(166,238,38,8,2)}
  <path d="M142 252 L158 252 L155 264 L145 264 Z" fill="#16273f" stroke="${A}" stroke-width="1.4" stroke-linejoin="round"/>
  <g fill="${GLASS}" fill-opacity=".45">${[186,198,210].map(y=>`<rect x="92" y="${y}" width="5" height="3"/><rect x="203" y="${y}" width="5" height="3"/>`).join('')}<rect x="108" y="130" width="5" height="3"/><rect x="187" y="130" width="5" height="3"/></g>
  ${plate('M108 102 L126 102 L126 120 L108 120 Z')}${rivets([[112,106],[122,106],[112,116],[122,116]],1)}
  ${plate('M174 102 L192 102 L192 120 L174 120 Z')}${rivets([[178,106],[188,106],[178,116],[188,116]],1)}
  ${rivets([[110,126],[190,126],[110,150],[190,150],[80,180],[220,180],[80,236],[220,236],[110,246],[190,246],[150,62],[150,86],[112,162],[188,162],[150,166]],1.2)}
  <path d="M86 172 L86 178 M214 172 L214 178" stroke="#3f7f96" stroke-width="1.4"/>`,
    bridge:`<path d="M140 54 L160 54 L163 76 L137 76 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/>
      <path d="M144 59 L156 59 L158 71 L142 71 Z" fill="${GLASS}" fill-opacity=".3"/>
      <path d="M137 76 L133 82 M163 76 L167 82" stroke="#3f7f96" stroke-width="1.2"/>`,
    comms:(lv)=>mast(100)+ellDish(lv,9,98,4.5),
    quarters:(n)=>`<rect x="130" y="172" width="40" height="${10+10*rows(n,3)}" rx="3" ${MOD} stroke-width="1.5"/>${dots(n,3,140,10,182,10)}`,
    cargo:(lv)=>{ const h=18+3*lv; return `<rect x="128" y="122" width="44" height="${h}" rx="3" ${MOD} stroke-width="1.5"/><path d="M128 ${122+Math.round(h/2)} L172 ${122+Math.round(h/2)} M150 122 L150 ${122+h}" ${LINE}/>`; },
    pods:(lv)=>[[106,114,18,34,115,131],[176,114,18,34,185,131],[92,184,28,38,106,203],[180,184,28,38,194,203]]
      .map(([x,y,w,h,cx,cy],i)=>`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${MOD} stroke-width="1.6"/>
        <path d="M${x-1} ${y+h*.26} L${x+w+1} ${y+h*.26} M${x-1} ${y+h*.74} L${x+w+1} ${y+h*.74}" stroke="#3f7f96" stroke-width="2.2"/>
        <path d="M${x+2} ${y+h*.5} L${x+w-2} ${y+h*.5}" stroke="#2a4c68" stroke-width="1"/>
        ${LIGHT(cx,cy,3+lv[i])}</g>`),
  },

  mantis:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[98,150],[202,150],[110,214],[190,214]],
    outline:'M150 28 L176 54 L182 84 L150 94 L118 84 L124 54 Z M122 90 L178 90 L196 126 L196 176 L178 198 L122 198 L104 176 L104 126 Z M138 214 L162 214 L170 242 L160 268 L150 282 L140 268 L130 242 Z',
    wrap:[14,10,.9],
    exh:(lv,big)=>{ const f=exhScale(lv); return [[150,298,13*f,22*big],[130,286,7*f,14*big],[170,286,7*f,14*big]]; },
    engines:`<g ${MOD} stroke-width="1.6">
      <rect x="140" y="258" width="20" height="30" rx="5"/>
      <path d="M124 248 L118 258 L118 276 L134 280 L140 266 L140 252 Z"/>
      <path d="M176 248 L182 258 L182 276 L166 280 L160 266 L160 252 Z"/>
      <path d="M144 280 L156 280 M122 270 L132 270 M168 270 L178 270" stroke="#2a4c68" stroke-width="1"/>
    </g>
    <g fill="${A}" fill-opacity=".35">${[130,150,170].map(x=>`<rect x="${x-5}" y="${x===150?286:276}" width="10" height="3" rx="1.5"/>`).join('')}</g>`,
    under:`<g>
      <path d="M132 52 L104 24 L96 30 L120 66 Z" fill="#16273f" stroke="${A}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M168 52 L196 24 L204 30 L180 66 Z" fill="#16273f" stroke="${A}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M106 34 L116 50 M194 34 L184 50" stroke="#3f7f96" stroke-width="1.1"/>
      ${rivets([[108,36],[192,36],[118,56],[182,56]],1.1)}
      <path d="M118 120 L86 136 L82 146 L114 140 Z" fill="#132037" stroke="#3f7f96" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M182 120 L214 136 L218 146 L186 140 Z" fill="#132037" stroke="#3f7f96" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M116 196 L88 214 L90 226 L120 216 Z" fill="#132037" stroke="#3f7f96" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M184 196 L212 214 L210 226 L180 216 Z" fill="#132037" stroke="#3f7f96" stroke-width="1.4" stroke-linejoin="round"/>
      ${rivets([[94,140],[206,140],[96,218],[204,218]],1.2)}
    </g>`,
    hull:`<g>
      <path d="M150 28 L176 54 L182 84 L150 94 L118 84 L124 54 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M136 56 L164 56 L170 80 L150 88 L130 80 Z" fill="#1a304f" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M122 90 L178 90 L196 126 L196 176 L178 198 L122 198 L104 176 L104 126 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M128 98 L172 98 L184 128 L150 136 L116 128 Z" fill="#162a45" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M114 136 L186 136 L186 172 L150 180 L114 172 Z" fill="#152740" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M134 198 L166 198 L162 218 L138 218 Z" fill="#162a45" stroke="#2a4c68" stroke-width="1.2"/>
      <path d="M138 214 L162 214 L170 242 L160 268 L150 282 L140 268 L130 242 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M140 222 L160 222 L164 244 L150 256 L136 244 Z" fill="#1a2e48" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M150 42 L150 56 M122 90 L178 90 M108 150 L192 150 M134 198 L166 198 M140 242 L160 242" fill="none" ${LINE}/>
      <path d="M140 98 L138 136 M160 98 L162 136 M150 94 L150 136" fill="none" stroke="#2a4c68" stroke-width=".9"/>
      <path d="M140 136 L140 176 M160 136 L160 176" fill="none" stroke="#2a4c68" stroke-width=".9"/>
      <path d="M134 150 L126 174 L134 200 L140 220" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M134 150 L126 174 L134 200 L140 220" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M166 150 L174 174 L166 200 L160 220" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M166 150 L174 174 L166 200 L160 220" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M146 268 L150 292 L154 268" fill="#0e3a4a" stroke="${A}" stroke-width="1.2"/>
      <circle cx="150" cy="276" r="2" fill="${A}" fill-opacity=".5"/>
      ${vent(140,154,20,16,4)}
      <path d="M112 170 L124 170 M176 170 L188 170" stroke="#3f7f96" stroke-opacity=".6" stroke-width="1.4"/>
      ${rivets([[140,60],[160,60],[130,96],[170,96],[118,132],[182,132],[118,172],[182,172],[144,220],[156,220],[150,76],[150,118],[150,158]],1.1)}
      <g fill="${GLASS}" fill-opacity=".4">${[[124,150],[124,160],[176,150],[176,160]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
    </g>`,
    bridge:`<path d="M138 60 L162 60 L168 86 L132 86 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.4"/>
      <path d="M142 66 L158 66 L162 80 L138 80 Z" fill="${GLASS}" fill-opacity=".32"/>
      <path d="M144 74 L150 70 L156 74" fill="none" stroke="${GLASS}" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>`,
    comms:(lv)=>mast(100)+`<g ${DISH}><ellipse cx="150" cy="98" rx="${5+lv}" ry="3.5"/></g><line x1="150" y1="90" x2="164" y2="100" stroke="${A}" stroke-width=".8" stroke-opacity=".6"/><circle cx="164" cy="100" r="1.5" fill="${A}" fill-opacity=".7"/>`,
    quarters:(n)=>`<rect x="134" y="154" width="32" height="${10+8*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,142,16,162,8)}`,
    cargo:(lv)=>`<rect x="132" y="116" width="36" height="${12+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M132 ${126+Math.round((12+4*lv)/2)} L168 ${126+Math.round((12+4*lv)/2)}" ${LINE}/>${rivets([[136,120],[164,120]],1)}`,
    pods:(lv)=>[
      ['M120 134 L96 146 L96 162 L120 166 Z',98,150],
      ['M180 134 L204 146 L204 162 L180 166 Z',202,150],
      ['M128 200 L106 212 L108 224 L130 224 Z',110,214],
      ['M172 200 L194 212 L192 224 L170 224 Z',190,214],
    ].map(([d,x,y],i)=>`<g><path d="${d}" ${MOD} stroke-width="1.5"/>${LIGHT(x,y,2.6+0.5*lv[i])}</g>`),
  },

  // Flecha: cuerpo fino, aletas delante y detrás y una línea de neón en la quilla
  dardo:{
    podAt:[[125,146],[175,146],[125,200],[175,200]],
    antAt:[150,111],
    outline:path(sym([[0,4],[5,30],[12,70],[14,87],[34,110],[34,120],[17,115],[18,120],[20,196],[58,244],[62,276],[44,268],[18,251],[0,262]])),
    exh:(lv,big)=>flames(DARDO_JETS,lv,big),
    engines:bells(DARDO_JETS),
    hull:both(s=>slab(side([[14,190],[58,244],[62,276],[44,268],[16,250]],s),{b:4,seed:221,rim:2})+paint(side([[44,238],[52,246],[55,264],[46,260]],s),.55)+slab(side([[12,84],[34,110],[34,120],[14,114]],s),{b:2.8,t:2,rim:1.4}))
      +slab(sym([[0,4],[5,30],[12,70],[18,120],[20,200],[18,252],[0,262]]),{seed:222,rim:2})+neon([[150,206],[150,248]],2.4),
    bridge:glass(sym([[0,40],[4,50],[8,74],[0,86]]),'M143 66H157'),
    comms:(lv)=>antenna([150,111],100,5+.7*lv),
    quarters:(n)=>cabins(n,156,23,6.5),
    cargo:(lv)=>hold(117,20,12+2.8*lv),
    pods:(lv)=>[[125,146],[175,146],[125,200],[175,200]].map(([x,y],i)=>tube(x,y,13,38,lv[i])),
  },

  // Estibador: el bloque de carga delante, entre dos defensas, y el puente detrás
  mula:{
    podAt:[[87,92],[213,92],[86,196],[214,196]],
    antAt:[150,184],
    outline:path(sym([[0,16],[41,16],[42,10],[62,6],[76,20],[79,128],[92,152],[90,212],[70,244],[0,250]])),
    wrap:[12,12,.92],   // la más voluminosa: al 92 % pesa como las demás
    exh:(lv,big)=>flames(MULA_JETS,lv,big),
    engines:bells(MULA_JETS),
    hull:slab(cbox(150,70,82,108,4),{t:0})
      +`<path d="${[-30,-18,-6,6,18,30].map(x=>`M${150+x} 24V116`).join('')}" stroke="#040914" stroke-opacity=".6" stroke-width="2.4"/><path d="${[-29,-17,-5,7,19,31].map(x=>`M${150+x} 24V116`).join('')}" stroke="#8fc4da" stroke-opacity=".3"/>`
      +paint(cbox(150,70,74,16),.6,AMB)+beam([[106,40],[194,40]],5)+beam([[106,100],[194,100]],5)
      +both(s=>slab(side([[42,10],[62,6],[76,20],[80,150],[46,150],[46,34]],s),{h:3,seed:501,rim:2})+hazard(side([[62,22],[62,52]],s),5))
      +slab(sym([[0,124],[78,128],[92,152],[90,212],[70,244],[0,250]]),{b:8,seed:502,rim:2.2})
      +slab(sym([[0,130],[28,133],[40,150],[40,214],[28,238],[0,240]]),{b:5.5,h:5,t:2,seed:503}),
    bridge:glass(sym([[0,136],[19,138],[26,152],[0,157]]),'M141 137V155M159 137V155'),
    comms:(lv)=>antenna([150,184],170,6.5+.7*lv),
    quarters:(n)=>cabins(n,208,52,8,4),
    cargo:(lv)=>hold(187,46,11+1.4*lv),
    pods:(lv)=>[[87,92],[213,92],[86,196],[214,196]].map(([x,y],i)=>stud(x,y,lv[i])),
  },

  // Ascua: el yunque de hombros anchos, con el núcleo y las rajas al rojo
  yunque:{
    podAt:[[79,143],[221,143],[79,213],[221,213]],
    antAt:[150,91],
    outline:path(sym([[0,24],[43,24],[45,8],[56,8],[53,24],[96,24],[110,50],[118,50],[126,66],[84,84],[62,100],[36,102],[46,117],[74,122],[90,142],[90,214],[78,234],[44,238],[34,250],[0,252]])),
    wrap:[4,0,.973],   // más grande que el resto: premio de Aquerón
    exh:(lv,big)=>flames(YUNQUE_JETS,lv,big),
    engines:bells(YUNQUE_JETS),
    hull:both(s=>slab(side([[45,8],[56,8],[51,30],[40,30]],s),{b:2,h:2,t:2,rim:1.6})+`<circle cx="${150+s*50.5}" cy="14" r="4.6" fill="#0a1626" stroke="${AMB}" stroke-width="1.6"/><circle cx="${150+s*50.5}" cy="14" r="2" fill="${AMB}"/>`
        // los costados: las cápsulas van encima, a los dos lados de las rajas
        +slab(side([[40,116],[74,122],[90,142],[90,214],[78,234],[40,238]],s),{h:5,rim:2.1})+[168,177,186].map(y=>hot(side([[60,y],[82,y+6]],s),3)).join(''))
      +slab(sym([[0,88],[30,88],[38,112],[0,114]]),{b:4,t:0})+slab(sym([[0,104],[36,104],[50,124],[50,222],[34,250],[0,252]]),{b:7,seed:921,rim:2.3})
      +slab(sym([[0,50],[118,50],[126,66],[84,84],[62,100],[0,102]]),{b:7,seed:922,rim:2.3})+slab(sym([[0,24],[96,24],[110,50],[104,58],[0,60]]),{b:7,h:5,t:2,seed:923,rim:2.2})
      +both(s=>hazard(side([[36,42],[90,42]],s),3.8)+hot(side([[36,90],[58,90],[80,76],[114,66]],s),3.2)+hot(side([[40,136],[40,216]],s),3))
      +slab(sym([[0,32],[22,34],[30,84],[0,92]]),{b:4,h:4,t:2,seed:924})+core(150,122,14,true)+hot([[118,228],[130,239],[170,239],[182,228]],3.2),
    bridge:glass(sym([[0,40],[14,41],[20,60],[0,64]]),'M143 41V62M157 41V62'),
    comms:(lv)=>antenna([150,91],77,6.5+.7*lv),
    quarters:(n)=>cabins(n,185,40,8),
    cargo:(lv)=>hold(149,46,14+2.4*lv),
    pods:(lv)=>[-1,1,-1,1].map((s,i)=>i<2
      ?block(side([[54,122],[72,125],[86,143],[86,161],[54,153]],s),150+s*71,143,lv[i],2,1.4)
      :block(side([[54,196],[86,204],[86,213],[76,230],[54,234]],s),150+s*71,213,lv[i],2,1.4)),
  },
};
