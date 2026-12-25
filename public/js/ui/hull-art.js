/* Los dibujos de los cascos (docs/plan-naves.md, fase 4), sacados de los bocetos
 * del lienzo «Diseños de nave». Cada casco dice dónde y cómo van sus piezas;
 * shipArt() (ui/ship-view.js) las monta en este orden:
 *   under   — lo que va debajo de los motores (anillo del Halo, proas laterales del Tridente…)
 *   motores — las estelas y las toberas (encima del casco si `top`)
 *   hull    — el casco
 *   módulos — puente, antena, camarotes, bodega y las cuatro cápsulas
 *
 * `wrap`: [x, y, escala] si el boceto lleva su propio encuadre (el Bastión).
 * `antAt`: [x, y] del pie del mástil de la antena, si no está en [150, 118]; de ahí sale su
 * línea discontinua en el muelle (ui/dock-art.js).
 * Como en el Faro, cada módulo crece con su nivel y se apaga con su estado
 * (el `op` que pasa shipArt). Las coordenadas son las del viewBox 300×300. */

const A='#4fd0e8';                 // borde del casco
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
const hex=(x0,x1,y,h,k=6)=>`M${x0} ${y} L${x1} ${y} L${x1+k} ${y+h/2} L${x1} ${y+h} L${x0} ${y+h} L${x0-k} ${y+h/2} Z`;

// Cápsulas del Faro (y del Halcón): un trapecio hacia fuera con su luz.
const faroPod=(x,y,lv)=>{ const d=x<150?-33:33, c=x+d/2;
  return `<path d="M${x} ${y} L${x+d} ${y+12} L${x+d} ${y+34} L${x} ${y+28} Z" ${MOD} stroke-width="1.6"/>${LIGHT(c,y+22,3+lv)}`; };
const FARO_PODS=[[116,110],[184,110],[117,166],[183,166]];

// Detalle industrial (remaches, rejillas, marcas). Usado por Dardo/Mula/Mantis/Yunque.
const RIVET=(x,y,r=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#5c93ad" fill-opacity=".9"/>`;
const rivets=(pts,r=1.5)=>pts.map(([x,y])=>RIVET(x,y,r)).join('');
// Placa soldada sobre el casco: el parche de taller que llevan las naves viejas.
const plate=(d,fill='#1b2c47',stroke='#3f7f96')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>`;
const vent=(x,y,w,h,n=4)=>`<g fill="#0a1220" stroke="#2a4c68" stroke-width=".6">${Array.from({length:n},(_,i)=>`<rect x="${x}" y="${y+i*(h/n)}" width="${w}" height="${Math.max(1,h/n-1.2)}" rx="1"/>`).join('')}</g>`;
const warn=(x,y,w)=>`<g fill="#f59e0b" fill-opacity=".6">${Array.from({length:Math.floor(w/8)},(_,i)=>`<rect x="${x+i*8}" y="${y}" width="4.5" height="4" rx=".7"/>`).join('')}</g>`;

/* Miniaturas de los cascos (ui/dock-view.js): la silueta de cada casco, con las
 * mismas letras de color que sustituye hullThumb(). Una por casco del catálogo. */
export const HULL_THUMB={
  faro:`<g transform="translate(150 150) scale(1.22) translate(-150 -144)">
    <path d="M104 206 L90 214 L90 246 L104 252 Z M196 206 L210 214 L210 246 L196 252 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M116 110 L83 122 L83 144 L116 138 Z M184 110 L217 122 L217 144 L184 138 Z M117 166 L84 178 L84 200 L117 194 Z M183 166 L216 178 L216 200 L183 194 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 92 L176 92 M116 162 L184 162 M110 214 L190 214" stroke="L" stroke-width="3"/>
    <path d="M138 62 L162 62 L168 88 L132 88 Z" fill="G" fill-opacity=".35"/>
    <path d="M132 146 L148 146 L148 158 L132 158 Z" stroke="L" stroke-width="3"/>
    <circle cx="122" cy="108" r="1.7" fill="L"/><circle cx="178" cy="108" r="1.7" fill="L"/><circle cx="118" cy="172" r="1.7" fill="L"/><circle cx="182" cy="172" r="1.7" fill="L"/><circle cx="116" cy="206" r="1.7" fill="L"/><circle cx="184" cy="206" r="1.7" fill="L"/></g>`,
  halcon:`<path d="M90 252 L90 214 L104 206 L104 262 Z M210 252 L210 214 L196 206 L196 262 Z" fill="F" stroke="L" stroke-width="4"/>
    <path d="M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 26 L168 78 L180 146 L268 236 M150 26 L132 78 L120 146 L32 236 M128 70 L172 70 M116 140 L184 140" fill="none" stroke="L" stroke-width="3"/>
    <path d="M138 62 L162 62 L168 88 L132 88 Z" fill="G" fill-opacity=".35"/>
    <path d="M76 212 L98 202 L104 212 L82 222 Z" stroke="L" stroke-width="3"/>
    <path d="M30 246 h10 M46 246 h10 M236 246 h10 M252 246 h10" stroke="L" stroke-width="2"/>
    <circle cx="150" cy="46" r="1.7" fill="L"/><circle cx="176" cy="86" r="1.7" fill="L"/><circle cx="124" cy="86" r="1.7" fill="L"/><circle cx="180" cy="150" r="1.7" fill="L"/><circle cx="120" cy="150" r="1.7" fill="L"/>`,
  sombra:`<path d="M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 10 L226 228 M150 10 L74 228 M110 112 L190 112 M74 228 L226 228" fill="none" stroke="L" stroke-width="3"/>
    <path d="M150 56 L164 88 L136 88 Z" fill="G" fill-opacity=".35"/>
    <path d="M206 192 L222 204 L216 212 L200 200 Z" stroke="L" stroke-width="3"/>
    <circle cx="214" cy="246" r="1.6" fill="L"/><circle cx="206" cy="256" r="1.6" fill="L"/><circle cx="86" cy="246" r="1.6" fill="L"/><circle cx="94" cy="256" r="1.6" fill="L"/><circle cx="150" cy="268" r="1.6" fill="L"/><circle cx="128" cy="98" r="1.6" fill="L"/><circle cx="172" cy="98" r="1.6" fill="L"/>`,
  halo:`<circle cx="150" cy="138" r="70" fill="none" stroke="F" stroke-width="18"/>
    <circle cx="150" cy="138" r="80" fill="none" stroke="S" stroke-width="5"/>
    <circle cx="150" cy="138" r="60" fill="none" stroke="L" stroke-width="3"/>
    <path d="M150 24 L166 64 L168 212 L132 212 L134 64 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M124 204 L176 204 L202 226 L202 262 L180 274 L120 274 L98 262 L98 226 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M141 50 L159 50 L163 86 L137 86 Z" fill="G" fill-opacity=".35"/>
    <circle cx="199" cy="86" r="1.7" fill="L"/><circle cx="101" cy="86" r="1.7" fill="L"/><circle cx="199" cy="190" r="1.7" fill="L"/><circle cx="101" cy="190" r="1.7" fill="L"/>
    <path d="M126 262 h8 M144 262 h8 M164 262 h8" stroke="L" stroke-width="3"/>
    <path d="M98 234 h10 M192 234 h10" stroke="L" stroke-width="2.5"/>`,
  bastion:`<g transform="translate(15 6) scale(.9)">
    <path d="M122 30 L110 4 L116 2 L134 24 Z M178 30 L190 4 L184 2 L166 24 Z" fill="F" stroke="S" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M88 88 L212 88 M84 150 L216 150 M84 210 L216 210" fill="none" stroke="L" stroke-width="3"/>
    <circle cx="150" cy="66" r="14" fill="G" fill-opacity=".35"/>
    <path d="M96 252 h10 M128 252 h10 M162 252 h10 M194 252 h10" stroke="L" stroke-width="3"/>
    <circle cx="96" cy="122" r="1.7" fill="L"/><circle cx="204" cy="122" r="1.7" fill="L"/><circle cx="96" cy="192" r="1.7" fill="L"/><circle cx="204" cy="192" r="1.7" fill="L"/></g>`,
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
  dardo:`<path d="M126 74 L98 118 L94 148 L118 150 L132 108 Z M174 74 L202 118 L206 148 L182 150 L168 108 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 10 L164 54 L176 104 L192 168 L184 238 L168 266 L150 276 L132 266 L116 238 L108 168 L124 104 L136 54 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 18 L150 56 M124 104 L176 104 M114 168 L186 168 M120 226 L180 226 M132 260 L168 260" fill="none" stroke="L" stroke-width="3"/>
    <path d="M140 56 L160 56 L166 86 L134 86 Z" fill="G" fill-opacity=".35"/>`,
  mula:`<path d="M96 88 L84 96 L84 248 L96 256 M204 88 L216 96 L216 248 L204 256" fill="none" stroke="L" stroke-width="4"/>
    <path d="M104 256 L132 256 L132 284 L104 284 Z M168 256 L196 256 L196 284 L168 284 Z" fill="F" stroke="L" stroke-width="3" stroke-linejoin="round"/>
    <path d="M126 30 L174 30 L184 56 L184 84 L116 84 L116 56 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M120 96 L180 96 L194 130 L194 228 L178 256 L122 256 L106 228 L106 130 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 56 L150 84 M106 150 L194 150 M112 210 L188 210" fill="none" stroke="L" stroke-width="3"/>
    <path d="M134 60 L166 60 L172 90 L128 90 Z" fill="G" fill-opacity=".35"/>`,
  yunque:`<path d="M38 54 L262 54 L274 86 L228 102 L214 120 L86 120 L72 102 L26 86 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M110 126 L190 126 L210 164 L210 232 L188 264 L112 264 L90 232 L90 164 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M72 102 L228 102 M86 120 L214 120 M90 164 L210 164 M96 222 L204 222" fill="none" stroke="L" stroke-width="3"/>
    <path d="M134 74 L166 74 L172 100 L128 100 Z" fill="G" fill-opacity=".35"/>`,
};

export const HULL_ART={
  faro:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[99.5,132],[200.5,132],[100.5,188],[199.5,188]],
    outline:'M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z',
    // las del Faro, como siempre: más anchas con cada nivel de Motores, centradas en la tobera
    exh:(lv,big)=>{ const r=8+2*lv; return [[150,268,r+4,30*big],[112,258,r,22*big],[188,258,r,22*big]]; },
    engines:`<path d="M104 206 L90 214 L90 246 L104 252 Z" ${MOD} stroke-width="1.6"/><path d="M196 206 L210 214 L210 246 L196 252 Z" ${MOD} stroke-width="1.6"/>${rivets([[99,222],[99,238],[201,222],[201,238]],.9)}`,
    hull:`<path d="M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M150 52 L168 98 L175 162 L186 224 L168 240 L132 240 L114 224 L125 162 L132 98 Z" fill="none" ${LINE}/>
  <path d="M124 92 L176 92 M116 162 L184 162 M110 214 L190 214" ${LINE}/>
  ${plate('M117 194 L129 194 L129 216 L117 212 Z')}
  ${rivets([[121,200],[126,200],[121,209],[126,208]],1.2)}
  ${vent(170,192,10,20,4)}
  ${rivets([[124,104],[176,104],[120,140],[180,140],[118,176],[182,176],[114,206],[186,206],[116,230],[184,230],[132,246],[168,246]],1)}
  <path d="M112 190 L120 190 M188 190 L180 190" stroke="#3f7f96" stroke-opacity=".7" stroke-width="1.2"/>`,
    bridge:`<path d="M138 62 L162 62 L168 88 L132 88 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.4"/><path d="M142 68 L158 68 L161 82 L139 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="135" y="171" width="30" height="${10+6*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,6)}`,
    cargo:(lv)=>`<rect x="131" y="124" width="38" height="${16+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M131 136 L169 136" ${LINE}/>`,
    pods:(lv)=>FARO_PODS.map(([x,y],i)=>faroPod(x,y,lv[i])),
  },

  halcon:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[99.5,132],[200.5,132],[100.5,188],[199.5,188]],
    outline:'M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z',
    wrap:[21,21,.86],   // las alas llegan casi al borde: al 86 %, centrado, pesa como las demás
    top:true,
    exh:(lv,big)=>{ const f=exhScale(lv); return [[136,290,8,16],[150,292,8,18],[164,290,8,16],[97,270,10,18],[203,270,10,18],[57,274,8,15],[243,274,8,15]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g ${MOD} stroke-width="1.6"><path d="M104 206 L90 214 L90 256 L104 262 Z"/><path d="M196 206 L210 214 L210 256 L196 262 Z"/><rect x="50" y="224" width="14" height="40" rx="3"/><rect x="236" y="224" width="14" height="40" rx="3"/><rect x="130" y="272" width="12" height="12" rx="3"/><rect x="144" y="274" width="12" height="12" rx="3"/><rect x="158" y="272" width="12" height="12" rx="3"/></g>${rivets([[96,222],[206,222],[56,240],[244,240]],.9)}`,
    hull:`<path d="M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M150 26 L150 56 M150 26 L168 78 L180 146 L268 236 M150 26 L132 78 L120 146 L32 236 M128 70 L172 70 M116 140 L184 140 M134 150 L128 270 M166 150 L172 270 M188 172 L250 236 M112 172 L50 236 M188 204 L222 240 M112 204 L78 240 M128 252 L172 252" fill="none" ${LINE}/>
  <path d="M284 236 L284 256 M16 236 L16 256" stroke="${A}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M142 36 L150 22 L158 36" fill="none" stroke="${A}" stroke-width="1.6" stroke-linejoin="round"/>
  <g fill="${GLASS}" fill-opacity=".5">${[[106,160],[94,172],[82,184],[70,196],[58,208],[46,220],[194,160],[206,172],[218,184],[230,196],[242,208],[254,220]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.3"/>`).join('')}${[212,224,236].map(y=>`<circle cx="138" cy="${y}" r="1.2"/><circle cx="162" cy="${y}" r="1.2"/>`).join('')}</g>
  ${rivets([[150,40],[150,50],[176,84],[124,84],[182,150],[118,150],[248,232],[52,232],[122,262],[178,262],[228,248],[72,248]],1.2)}
  ${plate('M66 206 L98 193 L106 208 L74 221 Z')}${rivets([[74,207],[82,204],[90,201],[98,198],[78,214],[86,211],[94,208]],1.1)}
  <path d="M118 202 L134 197 M166 197 L182 202" stroke="#5c93ad" stroke-opacity=".35" stroke-width="2"/>
  <path d="M206 216 L232 226 L228 236 L202 226 Z" fill="#182a42" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
  <path d="M30 246 L64 246 M236 246 L270 246" stroke="#3f7f96" stroke-opacity=".5" stroke-width="1.2"/>`,
    bridge:`<path d="M138 62 L162 62 L168 88 L132 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M142 68 L158 68 L161 82 L139 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="135" y="171" width="30" height="${10+6*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,6)}`,
    cargo:(lv)=>`<rect x="131" y="124" width="38" height="${16+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M131 136 L169 136" ${LINE}/>`,
    pods:(lv)=>FARO_PODS.map(([x,y],i)=>faroPod(x,y,lv[i])),
  },

  sombra:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[100,137],[200,137],[94,188],[206,188]],
    outline:'M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z',
    wrap:[21,21,.86],   // las alas llegan casi al borde: al 86 %, centrado, pesa como las demás
    top:true,
    exh:(lv,big)=>{ const f=exhScale(lv); return [[110,286,9,12],[134,276,9,14],[166,276,9,14],[190,286,9,12]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g ${MOD} stroke-width="1.4"><path d="M100 252 L120 246 L120 258 L102 264 Z"/><path d="M126 242 L142 238 L142 250 L126 254 Z"/><path d="M200 252 L180 246 L180 258 L198 264 Z"/><path d="M174 242 L158 238 L158 250 L174 254 Z"/></g>${rivets([[110,254],[190,254],[118,244],[182,244]],.8)}`,
    hull:`<path d="M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z" fill="url(#hullG)" stroke="${A}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M150 10 L150 56 M150 10 L226 228 M150 10 L74 228 M190 112 L200 276 M110 112 L100 276 M110 112 L190 112 M74 228 L226 228 M128 66 L172 66 M198 150 L262 210 M102 150 L38 210 M212 176 L248 214 M88 176 L52 214" fill="none" ${LINE}/>
  <path d="M284 214 L226 228 M16 214 L74 228" stroke="${A}" stroke-width="3" stroke-linecap="round"/>
  <g fill="${A}" fill-opacity=".75">${[[238,222],[252,219],[266,215],[57,222],[43,219],[29,215]].map(([x,y])=>`<rect x="${x}" y="${y}" width="5" height="1.6"/>`).join('')}</g>
  <g fill="${GLASS}" fill-opacity=".4">${[[132,204],[132,212],[132,220],[165,204],[165,212],[165,220],[196,160],[202,166],[101,160],[95,166]].map(([x,y])=>`<rect x="${x}" y="${y}" width="3" height="2"/>`).join('')}</g>
  <path d="M206 190 L222 202 L216 210 L200 198 Z" fill="#0f1b2e" fill-opacity=".8" stroke="#2a4c68" stroke-width=".8"/>
  ${plate('M54 204 L86 189 L94 204 L62 219 Z','#0a1322','#2a4c68')}${rivets([[62,205],[72,201],[82,197],[89,202]],1)}
  ${rivets([[214,244],[206,254],[86,244],[94,254],[150,268],[128,96],[172,96],[196,140],[104,140],[188,168],[112,168]],.9)}
  <path d="M118 128 L128 132 M182 128 L172 132" stroke="#2a4c68" stroke-width="1.2"/>`,
    bridge:`<path d="M150 56 L164 88 L136 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4" stroke-linejoin="round"/><path d="M150 66 L158 84 L142 84 Z" fill="${GLASS}" fill-opacity=".28"/>`,
    comms:(lv)=>{ const w=6+lv; return mast()+`<path d="M${150-w} 100 L150 96 L${150+w} 100 L150 104 Z" ${DISH}/>`; },
    quarters:(n)=>{ const b=170+8+8*rows(n,2);
      return `<path d="M138 170 L162 170 L166 ${b} L134 ${b} Z" ${MOD} stroke-width="1.5"/><g fill="${GLASS}" fill-opacity=".5">${Array.from({length:n},(_,i)=>`<rect x="${140+14*(i%2)}" y="${176+8*Math.floor(i/2)}" width="6" height="2"/>`).join('')}</g>`; },
    cargo:(lv)=>{ const b=124+14+4*lv; return `<path d="M134 124 L166 124 L170 ${b} L130 ${b} Z" ${MOD} stroke-width="1.5"/><path d="M132 135 L168 135" ${LINE}/>`; },
    pods:(lv)=>[['M116 112 L86 144 L92 152 L120 128 Z',100,137],['M184 112 L214 144 L208 152 L180 128 Z',200,137],['M114 166 L72 196 L80 204 L118 184 Z',94,188],['M186 166 L228 196 L220 204 L182 184 Z',206,188]]
      .map(([d,x,y],i)=>`<path d="${d}" ${MOD} stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${(1.6+0.5*lv[i]).toFixed(1)}" fill="${A}"/>`),
  },

  halo:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[100,88],[200,88],[100,188],[200,188]],
    outline:'M71 138 a79 79 0 1 0 158 0 a79 79 0 1 0 -158 0 M150 24 L166 64 L168 212 L132 212 L134 64 Z M124 204 L176 204 L202 226 L202 262 L180 274 L120 274 L98 262 L98 226 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[121,290,11,18],[150,292,12,20],[179,290,11,18]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    under:`<g stroke="#2a4c68" stroke-width="5"><line x1="150" y1="138" x2="100" y2="88"/><line x1="150" y1="138" x2="200" y2="88"/><line x1="150" y1="138" x2="100" y2="188"/><line x1="150" y1="138" x2="200" y2="188"/></g>
  <circle cx="150" cy="138" r="70" fill="none" stroke="#132037" stroke-width="16"/>
  <circle cx="150" cy="138" r="79" fill="none" stroke="${A}" stroke-width="2"/>
  <circle cx="150" cy="138" r="61" fill="none" stroke="${A}" stroke-width="1.4" stroke-opacity=".7"/>
  <circle cx="150" cy="138" r="70" fill="none" stroke="${GLASS}" stroke-opacity=".45" stroke-width="2.5" stroke-dasharray="2 8"/>
  <path d="M150 24 L166 64 L168 212 L132 212 L134 64 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M136 96 L164 96 M150 30 L150 50" ${LINE}/>
  <g fill="#16273f" stroke="${A}" stroke-width="1.8" stroke-linejoin="round"><path d="M98 232 L78 266 L98 260 Z"/><path d="M202 232 L222 266 L202 260 Z"/></g>`,
    engines:`<g ${MOD} stroke-width="1.6"><rect x="110" y="266" width="22" height="16" rx="4"/><rect x="139" y="268" width="22" height="16" rx="4"/><rect x="168" y="266" width="22" height="16" rx="4"/></g>${rivets([[114,272],[180,272]],.8)}`,
    hull:`<path d="M124 204 L176 204 L202 226 L202 262 L180 274 L120 274 L98 262 L98 226 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M100 244 L200 244 M124 204 L120 274 M176 204 L180 274" fill="none" ${LINE}/>
  <circle cx="150" cy="232" r="13" fill="#16273f" stroke="${A}" stroke-width="1.6"/>
  <circle cx="150" cy="232" r="6" fill="${A}" fill-opacity=".55"/>
  <g fill="${GLASS}" fill-opacity=".45"><rect x="104" y="250" width="10" height="3"/><rect x="104" y="256" width="10" height="3"/><rect x="186" y="250" width="10" height="3"/><rect x="186" y="256" width="10" height="3"/></g>
  <g fill="#5c93ad" fill-opacity=".9">${[[199.5,88.5],[100.5,88.5],[199.5,187.5],[100.5,187.5],[220,138],[80,138]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.9"/>`).join('')}</g>
  ${plate('M104 212 L119 212 L119 234 L104 234 Z')}${rivets([[108,217],[115,217],[108,228],[115,228]],1.1)}
  ${rivets([[143,112],[157,112],[143,180],[157,180],[143,196],[157,196]],.9)}
  <path d="M136 128 L136 150 M164 128 L164 150" stroke="#2a4c68" stroke-width="1"/>
  <path d="M112 264 L142 264 M158 264 L188 264" stroke="#3f7f96" stroke-opacity=".55" stroke-width="1.4"/>`,
    bridge:`<path d="M141 50 L159 50 L163 86 L137 86 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M144 56 L156 56 L159 80 L141 80 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="137" y="164" width="26" height="${6+8*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,144,12,172,8)}`,
    cargo:(lv)=>`<rect x="135" y="122" width="30" height="${14+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M135 135 L165 135" ${LINE}/>`,
    pods:(lv)=>[[100,88],[200,88],[100,188],[200,188]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="13" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+lv[i])}`),
  },

  bastion:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[108,120],[192,120],[108,191],[192,191]],
    outline:'M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z',
    wrap:[15,0,.9],   // translate(15 0) scale(.9)
    exh:(lv,big)=>{ const f=exhScale(lv); return [[119,304,14,22],[150,314,14,22],[181,304,14,22]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g fill="#16273f" stroke="${A}" stroke-width="1.8"><path d="M106 252 L132 252 L134 284 L130 290 L108 290 L104 284 Z"/><path d="M137 262 L163 262 L165 294 L161 300 L139 300 L135 294 Z"/><path d="M168 252 L194 252 L196 284 L192 290 L170 290 L166 284 Z"/></g>
  <path d="M106 278 L132 278 M137 288 L163 288 M168 278 L194 278" stroke="#3f7f96" stroke-width="1.4"/>
  <g fill="${A}" fill-opacity=".45"><rect x="110" y="283" width="18" height="4" rx="2"/><rect x="141" y="293" width="18" height="4" rx="2"/><rect x="172" y="283" width="18" height="4" rx="2"/></g>${rivets([[112,258],[188,258],[112,272],[188,272]],1)}`,
    under:`<path d="M122 30 L110 4 L116 2 L134 24 Z M178 30 L190 4 L184 2 L166 24 Z" fill="#16273f" stroke="${A}" stroke-width="1.6" stroke-linejoin="round"/>`,
    hull:`<path d="M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M150 14 L150 46 M150 248 L150 282 M88 88 L212 88 M84 150 L216 150 M84 210 L216 210 M97 244 L203 244 M104 40 L118 88 M196 40 L182 88 M84 214 L98 244 M216 214 L202 244" fill="none" stroke="#2a4c68" stroke-width="1.3"/>
  <g fill="#3f7f96" fill-opacity=".8">${[[92,100],[208,100],[92,140],[208,140],[92,160],[208,160],[92,200],[208,200],[100,222],[200,222],[110,254],[190,254]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
  <ellipse cx="150" cy="30" rx="26" ry="11" fill="#0a1220" stroke="${A}" stroke-width="1.8"/>
  <ellipse cx="150" cy="30" rx="20" ry="7.5" fill="none" stroke="${GLASS}" stroke-opacity=".8" stroke-width="3.5" stroke-dasharray="1.5 3"/>
  <ellipse cx="150" cy="30" rx="14" ry="4.5" fill="#05080f"/>
  <path d="M140 218 L160 218 L166 230 L160 242 L140 242 L134 230 Z" ${MOD} stroke-width="1.5"/>
  <circle cx="150" cy="230" r="6" fill="${A}" fill-opacity=".5"/>
  <path d="M120 106 L138 106 L138 120 L120 120 Z" fill="#20344f" stroke="#3f7f96" stroke-width=".9"/>
  <path d="M162 106 L180 106 L180 120 L162 120 Z" fill="#20344f" stroke="#3f7f96" stroke-width=".9"/>
  ${rivets([[124,110],[134,110],[124,116],[134,116],[166,110],[176,110],[166,116],[176,116]],.8)}
  ${plate('M98 164 L113 164 L113 186 L98 186 Z')}${rivets([[102,169],[109,169],[102,180],[109,180]],1.1)}
  ${plate('M202 164 L187 164 L187 186 L202 186 Z')}${rivets([[191,169],[198,169],[191,180],[198,180]],1.1)}
  ${rivets([[96,158],[204,158],[96,196],[204,196],[92,124],[208,124],[116,236],[184,236]],1.3)}
  <path d="M96 176 L108 176 M204 176 L192 176" stroke="#3f7f96" stroke-opacity=".6" stroke-width="1.6"/>
  <path d="M100 244 L116 244 M184 244 L200 244" stroke="#3f7f96" stroke-opacity=".5" stroke-width="1.4"/>`,
    bridge:`<circle cx="150" cy="66" r="16" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><circle cx="150" cy="66" r="11" fill="${GLASS}" fill-opacity=".3"/><path d="M142 60 C145 56 150 55 155 57" fill="none" stroke="${GLASS}" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<path d="${hex(138,162,170,8+8*rows(n,2))}" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,8)}`,
    cargo:(lv)=>{ const h=16+3*lv; return `<path d="${hex(134,166,122,h)}" ${MOD} stroke-width="1.5"/><path d="M128 ${122+h/2} L172 ${122+h/2}" ${LINE}/>`; },
    pods:(lv)=>[['M98 108 L118 104 L124 118 L118 134 L98 134 L92 120 Z',108,120],['M202 108 L182 104 L176 118 L182 134 L202 134 L208 120 Z',192,120],['M98 178 L118 176 L124 190 L118 206 L98 206 L92 192 Z',108,191],['M202 178 L182 176 L176 190 L182 206 L202 206 L208 192 Z',192,191]]
      .map(([d,x,y],i)=>`<path d="${d}" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+lv[i])}`),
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

  dardo:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[110,150],[190,150],[118,206],[182,206]],
    outline:'M150 10 L164 54 L176 104 L192 168 L184 238 L168 266 L150 276 L132 266 L116 238 L108 168 L124 104 L136 54 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[150,294,10*f,24*big],[132,284,6*f,15*big],[168,284,6*f,15*big],[150,286,4*f,10*big]]; },
    engines:`<g ${MOD} stroke-width="1.5">
      <path d="M124 242 L118 252 L118 276 L134 282 L140 270 L140 248 Z"/>
      <path d="M176 242 L182 252 L182 276 L166 282 L160 270 L160 248 Z"/>
      <rect x="142" y="250" width="16" height="32" rx="4"/>
      <path d="M142 266 L158 266 M142 274 L158 274" stroke="#2a4c68" stroke-width="1"/>
      <rect x="121" y="268" width="10" height="4" rx="1" fill="#0a1220" stroke="#3f7f96" stroke-width=".8"/>
      <rect x="169" y="268" width="10" height="4" rx="1" fill="#0a1220" stroke="#3f7f96" stroke-width=".8"/>
    </g>`,
    hull:`<g>
      <path d="M150 10 L164 54 L176 104 L192 168 L184 238 L168 266 L150 276 L132 266 L116 238 L108 168 L124 104 L136 54 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M150 22 L160 56 L150 64 L140 56 Z" fill="#182a42" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M136 60 L164 60 L170 92 L150 100 L130 92 Z" fill="#162a45" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M126 108 L174 108 L182 150 L150 158 L118 150 Z" fill="#182c49" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M118 160 L182 160 L178 210 L150 220 L122 210 Z" fill="#152740" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M150 18 L150 56 M136 54 L164 54 M124 104 L176 104 M114 168 L186 168 M120 226 L180 226 M132 260 L168 260" fill="none" ${LINE}/>
      <path d="M140 104 L140 160 M160 104 L160 160 M134 168 L132 224 M166 168 L168 224" fill="none" stroke="#2a4c68" stroke-width=".9"/>
      <path d="M126 74 L98 118 L94 148 L118 150 L132 108 Z" fill="#132037" stroke="${A}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M174 74 L202 118 L206 148 L182 150 L168 108 Z" fill="#132037" stroke="${A}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M106 122 L122 122 M102 134 L120 136" stroke="#3f7f96" stroke-width="1"/>
      <path d="M194 122 L178 122 M198 134 L180 136" stroke="#3f7f96" stroke-width="1"/>
      <path d="M150 10 L156 30 L150 38 L144 30 Z" fill="#0e3a4a" stroke="${A}" stroke-width="1.2"/>
      <path d="M144 44 L150 34 L156 44" fill="none" stroke="${A}" stroke-width="1.2"/>
      <path d="M142 154 L142 232 C142 244 146 248 150 248" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M142 154 L142 232 C142 244 146 248 150 248" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M158 154 L158 232 C158 244 154 248 150 248" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M158 154 L158 232 C158 244 154 248 150 248" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      ${rivets([[144,58],[156,58],[132,108],[168,108],[126,164],[174,164],[128,214],[172,214],[138,250],[162,250],[150,30],[104,128],[196,128],[100,142],[200,142]],1.1)}
      ${vent(143,194,14,18,5)}
      <path d="M126 228 L136 228 M164 228 L174 228" stroke="#3f7f96" stroke-opacity=".6" stroke-width="1.4"/>
      <g fill="${GLASS}" fill-opacity=".4">${[174,184,196,206].map(y=>`<circle cx="136" cy="${y}" r="1.1"/><circle cx="164" cy="${y}" r="1.1"/>`).join('')}</g>
    </g>`,
    bridge:`<path d="M140 56 L160 56 L166 86 L134 86 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.4"/>
      <path d="M144 62 L156 62 L160 80 L140 80 Z" fill="${GLASS}" fill-opacity=".3"/>
      <path d="M136 84 L128 92 M164 84 L172 92" stroke="#3f7f96" stroke-width="1.2"/>`,
    comms:(lv)=>mast(98)+ellDish(lv,6,96,3.5)+`<line x1="150" y1="96" x2="164" y2="108" stroke="${A}" stroke-width=".8" stroke-opacity=".7"/><circle cx="164" cy="108" r="1.5" fill="${A}" fill-opacity=".7"/>`,
    quarters:(n)=>`<rect x="136" y="176" width="28" height="${10+6*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,183,6)}`,
    cargo:(lv)=>`<rect x="133" y="124" width="34" height="${14+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M133 135 L167 135 M133 ${138+4*lv} L167 ${138+4*lv}" ${LINE}/><circle cx="137" cy="130" r="1" fill="#3f7f96"/><circle cx="163" cy="130" r="1" fill="#3f7f96"/>`,
    pods:(lv)=>[
      ['M124 130 L98 154 L104 168 L126 152 Z',110,150],
      ['M176 130 L202 154 L196 168 L174 152 Z',190,150],
      ['M126 188 L106 208 L112 220 L128 206 Z',118,206],
      ['M174 188 L194 208 L188 220 L172 206 Z',182,206],
    ].map(([d,x,y],i)=>`<g><path d="${d}" ${MOD} stroke-width="1.5"/><path d="${d}" fill="none" stroke="#2a4c68" stroke-width=".8" transform="translate(${x<150?-3:3} 2) scale(.85) translate(${-(x<150?-3:3)} -2)"/>${LIGHT(x,y,2.6+0.5*lv[i])}</g>`),
  },

  mula:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[98,140],[202,140],[98,206],[202,206]],
    outline:'M126 30 L174 30 L184 56 L184 84 L116 84 L116 56 Z M120 96 L180 96 L194 130 L194 228 L178 256 L122 256 L106 228 L106 130 Z',
    wrap:[12,8,.92],
    exh:(lv,big)=>{ const f=exhScale(lv); return [[118,296,13*f,20*big],[150,300,14*f,22*big],[182,296,13*f,20*big]]; },
    engines:`<g ${MOD} stroke-width="1.7">
      <rect x="104" y="256" width="28" height="28" rx="4"/>
      <rect x="136" y="260" width="28" height="30" rx="4"/>
      <rect x="168" y="256" width="28" height="28" rx="4"/>
      <path d="M108 276 L128 276 M140 282 L160 282 M172 276 L192 276" stroke="#2a4c68" stroke-width="1"/>
      ${rivets([[110,262],[126,262],[142,266],[158,266],[174,262],[190,262]],1)}
    </g>
    <g fill="${A}" fill-opacity=".35">${[118,150,182].map(x=>`<rect x="${x-6}" y="284" width="12" height="3" rx="1.5"/>`).join('')}</g>`,
    under:`<g>
      <path d="M96 88 L84 96 L84 248 L96 256 M204 88 L216 96 L216 248 L204 256" fill="none" stroke="#3f7f96" stroke-width="3" stroke-linecap="round"/>
      <path d="M84 120 L96 120 M84 150 L96 150 M84 180 L96 180 M84 210 L96 210 M84 240 L96 240" stroke="#2a4c68" stroke-width="2"/>
      <path d="M204 120 L216 120 M204 150 L216 150 M204 180 L216 180 M204 210 L216 210 M204 240 L216 240" stroke="#2a4c68" stroke-width="2"/>
      <path d="M84 110 L216 110 M84 232 L216 232" stroke="#2a4c68" stroke-width="1.4" stroke-dasharray="4 3"/>
      <rect x="66" y="158" width="18" height="40" rx="2" fill="#132037" stroke="#3f7f96" stroke-width="1.2"/>
      <rect x="216" y="158" width="18" height="40" rx="2" fill="#132037" stroke="#3f7f96" stroke-width="1.2"/>
      <path d="M66 168 L84 168 M66 188 L84 188 M216 168 L234 168 M216 188 L234 188" stroke="#2a4c68" stroke-width=".8"/>
      ${rivets([[72,164],[78,164],[72,194],[78,194],[222,164],[228,164],[222,194],[228,194]],1)}
    </g>`,
    hull:`<g>
      <path d="M126 30 L174 30 L184 56 L184 84 L116 84 L116 56 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M122 56 L178 56" ${LINE}/>
      <path d="M130 38 L170 38 L176 56 L124 56 Z" fill="#1a304f" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      ${rivets([[132,44],[150,44],[168,44],[124,72],[176,72]],1.1)}
      <path d="M128 84 L172 84 L176 100 L124 100 Z" fill="#162a45" stroke="#2a4c68" stroke-width="1"/>
      <path d="M120 96 L180 96 L194 130 L194 228 L178 256 L122 256 L106 228 L106 130 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M126 104 L174 104 L184 132 L150 140 L116 132 Z" fill="#1a304f" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M114 142 L186 142 L186 190 L150 198 L114 190 Z" fill="#162a45" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M114 198 L186 198 L176 236 L150 244 L124 236 Z" fill="#152740" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M150 56 L150 84 M124 100 L176 100 M106 150 L194 150 M112 210 L188 210 M128 244 L172 244" fill="none" ${LINE}/>
      <path d="M136 142 L136 228 M164 142 L164 228 M150 140 L150 244" fill="none" stroke="#2a4c68" stroke-width=".9"/>
      <path d="M128 106 L118 126 L118 230 L130 248" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M128 106 L118 126 L118 230 L130 248" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M172 106 L182 126 L182 230 L170 248" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M172 106 L182 126 L182 230 L170 248" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M150 244 L150 260" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M150 244 L150 260" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M150 96 L150 78 L164 72" fill="none" stroke="#3f7f96" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M164 72 L170 80 L164 82" fill="none" stroke="#3f7f96" stroke-width="1.4"/>
      <circle cx="150" cy="84" r="2.5" fill="#16273f" stroke="${A}" stroke-width="1"/>
      ${vent(138,164,24,20,5)}
      <path d="M110 224 L122 224 M178 224 L190 224" stroke="#3f7f96" stroke-opacity=".6" stroke-width="1.4"/>
      ${rivets([[132,60],[168,60],[128,104],[172,104],[118,146],[182,146],[118,200],[182,200],[136,246],[164,246],[150,124]],1.2)}
      <g fill="${GLASS}" fill-opacity=".35">${[162,172,182].map(y=>`<rect x="118" y="${y}" width="5" height="3" rx="1"/><rect x="177" y="${y}" width="5" height="3" rx="1"/>`).join('')}</g>
    </g>`,
    bridge:`<path d="M134 60 L166 60 L172 90 L128 90 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.5"/>
      <path d="M138 66 L162 66 L166 84 L134 84 Z" fill="${GLASS}" fill-opacity=".3"/>
      <path d="M140 74 L150 70 L160 74" fill="none" stroke="${GLASS}" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/>
      <rect x="146" y="78" width="8" height="2" rx="1" fill="#7dd3fc" fill-opacity=".35"/>`,
    comms:(lv)=>mast(102)+`<g ${DISH}><rect x="${141-lv}" y="96" width="${18+2*lv}" height="8" rx="2"/></g><path d="M${141-lv} 100 L${159+lv} 100" stroke="#2a4c68" stroke-width=".8"/><line x1="150" y1="91" x2="136" y2="100" stroke="${A}" stroke-width=".8" stroke-opacity=".6"/><circle cx="136" cy="100" r="1.6" fill="${A}" fill-opacity=".7"/>`,
    quarters:(n)=>`<rect x="132" y="176" width="36" height="${10+8*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,141,18,184,8,2.1)}`,
    cargo:(lv)=>`<rect x="126" y="120" width="48" height="${16+4*lv}" rx="4" ${MOD} stroke-width="1.6"/><path d="M126 ${130+Math.round((16+4*lv)/2)} L174 ${130+Math.round((16+4*lv)/2)} M150 120 L150 ${136+4*lv}" ${LINE}/>${rivets([[130,124],[170,124],[130,132+4*lv],[170,132+4*lv]],1)}`,
    pods:(lv)=>[
      ['M114 126 L90 136 L90 154 L114 158 L124 144 Z',98,140],
      ['M186 126 L210 136 L210 154 L186 158 L176 144 Z',202,140],
      ['M114 192 L90 202 L90 220 L114 224 L124 210 Z',98,206],
      ['M186 192 L210 202 L210 220 L186 224 L176 210 Z',202,206],
    ].map(([d,x,y],i)=>`<g><path d="${d}" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+0.5*lv[i])}${rivets([[x+(x<150?6:-6),y-10],[x+(x<150?6:-6),y+10]],1)}</g>`),
  },

  yunque:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula y la silueta
    podAt:[[80,148],[220,148],[86,214],[214,214]],
    outline:'M38 54 L262 54 L274 86 L228 102 L214 120 L86 120 L72 102 L26 86 Z M110 126 L190 126 L210 164 L210 232 L188 264 L112 264 L90 232 L90 164 Z',
    wrap:[4,0,.973],   // más grande que el resto: premio de Aquerón
    exh:(lv,big)=>{ const f=exhScale(lv); return [[118,298,14*f,20*big],[150,304,18*f,24*big],[182,298,14*f,20*big],[94,286,10*f,16*big],[206,286,10*f,16*big]]; },
    engines:`<g ${MOD} stroke-width="1.8">
      <rect x="80" y="254" width="28" height="24" rx="4"/>
      <rect x="104" y="258" width="28" height="30" rx="4"/>
      <rect x="136" y="262" width="28" height="32" rx="4"/>
      <rect x="168" y="258" width="28" height="30" rx="4"/>
      <rect x="192" y="254" width="28" height="24" rx="4"/>
      <path d="M84 272 L104 272 M108 280 L128 280 M140 286 L160 286 M172 280 L192 280 M196 272 L216 272" stroke="#2a4c68" stroke-width="1"/>
    </g>
    <g fill="${A}" fill-opacity=".35">${[94,118,150,182,206].map(x=>`<rect x="${x-6}" y="${x===150?292:282}" width="12" height="3" rx="1.5"/>`).join('')}</g>`,
    hull:`<g>
      <path d="M38 54 L262 54 L274 86 L228 102 L214 120 L86 120 L72 102 L26 86 Z" fill="#121e33" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M46 62 L254 62 L262 84 L226 98 L216 112 L84 112 L74 98 L38 84 Z" fill="#182a42" fill-opacity=".5" stroke="#2a4c68" stroke-width="1.1"/>
      <path d="M72 102 L228 102 M86 120 L214 120" fill="none" ${LINE}/>
      <path d="M26 86 L38 54 L60 54 L48 86 Z" fill="#16273f" stroke="#3f7f96" stroke-width="1.3"/>
      <path d="M274 86 L262 54 L240 54 L252 86 Z" fill="#16273f" stroke="#3f7f96" stroke-width="1.3"/>
      ${warn(108,66,84)}
      ${warn(60,76,24)}
      ${warn(216,76,24)}
      ${rivets([[56,72],[80,72],[104,72],[128,72],[150,72],[172,72],[196,72],[220,72],[244,72],[46,88],[254,88],[100,106],[150,106],[200,106],[70,96],[230,96]],1.4)}
      <path d="M90 54 L84 34 L96 34 L102 54 M210 54 L198 34 L210 34 L216 54" fill="#16273f" stroke="${A}" stroke-width="1.4"/>
      <circle cx="90" cy="40" r="4" fill="none" stroke="#f59e0b" stroke-opacity=".7" stroke-width="1.4"/>
      <circle cx="204" cy="40" r="4" fill="none" stroke="#f59e0b" stroke-opacity=".7" stroke-width="1.4"/>
      <circle cx="90" cy="40" r="1.5" fill="#f59e0b" fill-opacity=".4"/>
      <circle cx="204" cy="40" r="1.5" fill="#f59e0b" fill-opacity=".4"/>
      <path d="M122 112 L178 112 L186 132 L114 132 Z" fill="#162a45" stroke="#2a4c68" stroke-width="1.2"/>
      ${rivets([[130,122],[150,122],[170,122]],1.2)}
      <path d="M110 126 L190 126 L210 164 L210 232 L188 264 L112 264 L90 232 L90 164 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M118 134 L182 134 L196 164 L150 174 L104 164 Z" fill="#1a304f" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M100 174 L200 174 L200 222 L150 232 L100 222 Z" fill="#162a45" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M108 230 L192 230 L180 254 L150 260 L120 254 Z" fill="#152740" fill-opacity=".55" stroke="#2a4c68" stroke-width="1"/>
      <path d="M150 120 L150 140 M114 132 L186 132 M90 164 L210 164 M96 222 L204 222 M120 254 L180 254" fill="none" ${LINE}/>
      <path d="M130 174 L130 222 M170 174 L170 222 M150 174 L150 232" fill="none" stroke="#2a4c68" stroke-width="1"/>
      <path d="M112 190 L188 190" fill="none" stroke="#2a4c68" stroke-width=".8"/>
      <path d="M90 176 L70 194 L70 226 L90 236" fill="none" stroke="#3f7f96" stroke-width="3"/>
      <path d="M210 176 L230 194 L230 226 L210 236" fill="none" stroke="#3f7f96" stroke-width="3"/>
      <path d="M74 202 L90 202 M74 216 L90 216 M210 202 L226 202 M210 216 L226 216" stroke="#2a4c68" stroke-width="1.4"/>
      ${rivets([[76,194],[76,226],[224,194],[224,226]],1.4)}
      <path d="M96 138 L110 138 L110 158 L96 158 Z" fill="#20344f" stroke="#3f7f96" stroke-width=".9"/>
      <path d="M190 138 L204 138 L204 158 L190 158 Z" fill="#20344f" stroke="#3f7f96" stroke-width=".9"/>
      ${rivets([[100,142],[106,142],[100,154],[106,154],[194,142],[200,142],[194,154],[200,154]],.9)}
      <path d="M126 168 L114 186 L114 236 L128 252" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M126 168 L114 186 L114 236 L128 252" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M174 168 L186 186 L186 236 L172 252" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M174 168 L186 186 L186 236 L172 252" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      <path d="M150 232 L150 262" fill="none" stroke="#3f7f96" stroke-width="2" stroke-linecap="round"/><path d="M150 232 L150 262" fill="none" stroke="#7dd3fc" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      ${vent(136,184,28,24,6)}
      <rect x="108" y="240" width="14" height="8" rx="2" fill="#0a1220" stroke="#2a4c68" stroke-width=".8"/>
      <rect x="178" y="240" width="14" height="8" rx="2" fill="#0a1220" stroke="#2a4c68" stroke-width=".8"/>
      ${warn(126,250,48)}
      <path d="M100 230 L116 230 M184 230 L200 230" stroke="#f59e0b" stroke-opacity=".5" stroke-width="1.6"/>
      <path d="M96 176 L104 184 M200 210 L192 218" stroke="#3f7f96" stroke-opacity=".25" stroke-width="1.5"/>
      ${rivets([[128,136],[172,136],[118,168],[182,168],[104,222],[196,222],[132,256],[168,256],[150,128],[150,154],[78,196],[222,196]],1.3)}
      <g fill="${GLASS}" fill-opacity=".35">${[182,192,204].map(y=>`<rect x="108" y="${y}" width="7" height="3.5" rx="1"/><rect x="185" y="${y}" width="7" height="3.5" rx="1"/>`).join('')}</g>
    </g>`,
    bridge:`<path d="M134 70 L166 70 L172 100 L128 100 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.6"/>
      <path d="M138 76 L162 76 L166 94 L134 94 Z" fill="${GLASS}" fill-opacity=".28"/>
      <path d="M130 96 L120 106 M170 96 L180 106" stroke="#3f7f96" stroke-width="1.2"/>
      <rect x="144" y="84" width="12" height="2.5" rx="1" fill="#7dd3fc" fill-opacity=".35"/>`,
    comms:(lv)=>mast(100)+`<g ${DISH}><rect x="${140-lv}" y="94" width="${20+2*lv}" height="10" rx="2"/></g><path d="M${140-lv} 99 L${160+lv} 99" stroke="#2a4c68" stroke-width=".8"/><line x1="150" y1="89" x2="168" y2="100" stroke="${A}" stroke-width=".8" stroke-opacity=".6"/><circle cx="168" cy="100" r="1.8" fill="${A}" fill-opacity=".7"/>`,
    quarters:(n)=>`<rect x="130" y="180" width="40" height="${10+8*rows(n,2)}" rx="4" ${MOD} stroke-width="1.6"/>${dots(n,2,140,20,188,8,2.2)}`,
    cargo:(lv)=>`<rect x="124" y="130" width="52" height="${18+4*lv}" rx="4" ${MOD} stroke-width="1.7"/><path d="M124 ${140+Math.round((18+4*lv)/2)} L176 ${140+Math.round((18+4*lv)/2)} M150 130 L150 ${148+4*lv}" ${LINE}/>${rivets([[128,134],[172,134],[128,144+4*lv],[172,144+4*lv]],1.1)}`,
    pods:(lv)=>[
      ['M100 132 L70 144 L68 164 L98 170 L112 154 Z',80,148],
      ['M200 132 L230 144 L232 164 L202 170 L188 154 Z',220,148],
      ['M104 196 L76 208 L76 230 L104 234 L116 218 Z',86,214],
      ['M196 196 L224 208 L224 230 L196 234 L184 218 Z',214,214],
    ].map(([d,x,y],i)=>`<g><path d="${d}" ${MOD} stroke-width="1.7"/><path d="M${x<150?x+12:x-12} ${y-12} L${x<150?x+12:x-12} ${y+12}" stroke="#2a4c68" stroke-width=".9"/>${LIGHT(x,y,3.4+0.5*lv[i])}${rivets([[x+(x<150?8:-8),y-16],[x+(x<150?8:-8),y+16]],1.1)}</g>`),
  },
};
