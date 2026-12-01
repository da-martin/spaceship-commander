/* Los dibujos de los cascos (docs/plan-naves.md, fase 4), sacados de los bocetos
 * del lienzo «Diseños de nave». Cada casco dice dónde y cómo van sus piezas;
 * shipArt() (ui/ship-view.js) las monta en este orden:
 *   under   — lo que va debajo de los motores (anillo del Halo, proas laterales del Tridente…)
 *   motores — las estelas y las toberas (encima del casco si `top`)
 *   hull    — el casco
 *   módulos — puente, antena, camarotes, bodega y las cuatro cápsulas
 *
 * `wrap`: [x, y, escala] si el boceto lleva su propio encuadre (el Bastión).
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

export const HULL_ART={
  faro:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[99.5,132],[200.5,132],[100.5,188],[199.5,188]], bridgeY:75,
    outline:'M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z',
    // las del Faro, como siempre: más anchas con cada nivel de Motores, centradas en la tobera
    exh:(lv,big)=>{ const r=8+2*lv; return [[150,268,r+4,30*big],[112,258,r,22*big],[188,258,r,22*big]]; },
    engines:`<path d="M104 206 L90 214 L90 246 L104 252 Z" ${MOD} stroke-width="1.6"/><path d="M196 206 L210 214 L210 246 L196 252 Z" ${MOD} stroke-width="1.6"/>`,
    hull:`<path d="M150 34 L176 92 L184 162 L198 232 L172 254 L128 254 L102 232 L116 162 L124 92 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M150 52 L168 98 L175 162 L186 224 L168 240 L132 240 L114 224 L125 162 L132 98 Z" fill="none" ${LINE}/>
  <path d="M124 92 L176 92 M116 162 L184 162 M110 214 L190 214" ${LINE}/>`,
    bridge:`<path d="M138 62 L162 62 L168 88 L132 88 Z" fill="#0e3a4a" stroke="#7dd3fc" stroke-width="1.4"/><path d="M142 68 L158 68 L161 82 L139 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="135" y="171" width="30" height="${10+6*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,6)}`,
    cargo:(lv)=>`<rect x="131" y="124" width="38" height="${16+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M131 136 L169 136" ${LINE}/>`,
    pods:(lv)=>FARO_PODS.map(([x,y],i)=>faroPod(x,y,lv[i])),
  },

  halcon:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[99.5,132],[200.5,132],[100.5,188],[199.5,188]], bridgeY:75,
    outline:'M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z',
    wrap:[21,21,.86],   // las alas llegan casi al borde: al 86 %, centrado, pesa como las demás
    top:true,
    exh:(lv,big)=>{ const f=exhScale(lv); return [[136,290,8,16],[150,292,8,18],[164,290,8,16],[97,270,10,18],[203,270,10,18],[57,274,8,15],[243,274,8,15]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g ${MOD} stroke-width="1.6"><path d="M104 206 L90 214 L90 256 L104 262 Z"/><path d="M196 206 L210 214 L210 256 L196 262 Z"/><rect x="50" y="224" width="14" height="40" rx="3"/><rect x="236" y="224" width="14" height="40" rx="3"/><rect x="130" y="272" width="12" height="12" rx="3"/><rect x="144" y="274" width="12" height="12" rx="3"/><rect x="158" y="272" width="12" height="12" rx="3"/></g>`,
    hull:`<path d="M150 8 L172 70 L186 140 L284 236 L284 256 L210 252 L186 278 L114 278 L90 252 L16 256 L16 236 L114 140 L128 70 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M150 26 L150 56 M150 26 L168 78 L180 146 L268 236 M150 26 L132 78 L120 146 L32 236 M128 70 L172 70 M116 140 L184 140 M134 150 L128 270 M166 150 L172 270 M188 172 L250 236 M112 172 L50 236 M188 204 L222 240 M112 204 L78 240 M128 252 L172 252" fill="none" ${LINE}/>
  <path d="M284 236 L284 256 M16 236 L16 256" stroke="${A}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M142 36 L150 22 L158 36" fill="none" stroke="${A}" stroke-width="1.6" stroke-linejoin="round"/>
  <g fill="${GLASS}" fill-opacity=".5">${[[106,160],[94,172],[82,184],[70,196],[58,208],[46,220],[194,160],[206,172],[218,184],[230,196],[242,208],[254,220]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.3"/>`).join('')}${[212,224,236].map(y=>`<circle cx="138" cy="${y}" r="1.2"/><circle cx="162" cy="${y}" r="1.2"/>`).join('')}</g>`,
    bridge:`<path d="M138 62 L162 62 L168 88 L132 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M142 68 L158 68 L161 82 L139 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="135" y="171" width="30" height="${10+6*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,6)}`,
    cargo:(lv)=>`<rect x="131" y="124" width="38" height="${16+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M131 136 L169 136" ${LINE}/>`,
    pods:(lv)=>FARO_PODS.map(([x,y],i)=>faroPod(x,y,lv[i])),
  },

  sombra:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[100,137],[200,137],[94,188],[206,188]], bridgeY:76,
    outline:'M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z',
    wrap:[21,21,.86],   // las alas llegan casi al borde: al 86 %, centrado, pesa como las demás
    top:true,
    exh:(lv,big)=>{ const f=exhScale(lv); return [[110,286,9,12],[134,276,9,14],[166,276,9,14],[190,286,9,12]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g ${MOD} stroke-width="1.4"><path d="M100 252 L120 246 L120 258 L102 264 Z"/><path d="M126 242 L142 238 L142 250 L126 254 Z"/><path d="M200 252 L180 246 L180 258 L198 264 Z"/><path d="M174 242 L158 238 L158 250 L174 254 Z"/></g>`,
    hull:`<path d="M150 10 L190 112 L284 214 L226 228 L200 276 L150 254 L100 276 L74 228 L16 214 L110 112 Z" fill="url(#hullG)" stroke="${A}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M150 10 L150 56 M150 10 L226 228 M150 10 L74 228 M190 112 L200 276 M110 112 L100 276 M110 112 L190 112 M74 228 L226 228 M128 66 L172 66 M198 150 L262 210 M102 150 L38 210 M212 176 L248 214 M88 176 L52 214" fill="none" ${LINE}/>
  <path d="M284 214 L226 228 M16 214 L74 228" stroke="${A}" stroke-width="3" stroke-linecap="round"/>
  <g fill="${A}" fill-opacity=".75">${[[238,222],[252,219],[266,215],[57,222],[43,219],[29,215]].map(([x,y])=>`<rect x="${x}" y="${y}" width="5" height="1.6"/>`).join('')}</g>
  <g fill="${GLASS}" fill-opacity=".4">${[[132,204],[132,212],[132,220],[165,204],[165,212],[165,220],[196,160],[202,166],[101,160],[95,166]].map(([x,y])=>`<rect x="${x}" y="${y}" width="3" height="2"/>`).join('')}</g>`,
    bridge:`<path d="M150 56 L164 88 L136 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4" stroke-linejoin="round"/><path d="M150 66 L158 84 L142 84 Z" fill="${GLASS}" fill-opacity=".28"/>`,
    comms:(lv)=>{ const w=6+lv; return mast()+`<path d="M${150-w} 100 L150 96 L${150+w} 100 L150 104 Z" ${DISH}/>`; },
    quarters:(n)=>{ const b=170+8+8*rows(n,2);
      return `<path d="M138 170 L162 170 L166 ${b} L134 ${b} Z" ${MOD} stroke-width="1.5"/><g fill="${GLASS}" fill-opacity=".5">${Array.from({length:n},(_,i)=>`<rect x="${140+14*(i%2)}" y="${176+8*Math.floor(i/2)}" width="6" height="2"/>`).join('')}</g>`; },
    cargo:(lv)=>{ const b=124+14+4*lv; return `<path d="M134 124 L166 124 L170 ${b} L130 ${b} Z" ${MOD} stroke-width="1.5"/><path d="M132 135 L168 135" ${LINE}/>`; },
    pods:(lv)=>[['M116 112 L86 144 L92 152 L120 128 Z',100,137],['M184 112 L214 144 L208 152 L180 128 Z',200,137],['M114 166 L72 196 L80 204 L118 184 Z',94,188],['M186 166 L228 196 L220 204 L182 184 Z',206,188]]
      .map(([d,x,y],i)=>`<path d="${d}" ${MOD} stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${(1.6+0.5*lv[i]).toFixed(1)}" fill="${A}"/>`),
  },

  halo:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[100,88],[200,88],[100,188],[200,188]], bridgeY:68,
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
    engines:`<g ${MOD} stroke-width="1.6"><rect x="110" y="266" width="22" height="16" rx="4"/><rect x="139" y="268" width="22" height="16" rx="4"/><rect x="168" y="266" width="22" height="16" rx="4"/></g>`,
    hull:`<path d="M124 204 L176 204 L202 226 L202 262 L180 274 L120 274 L98 262 L98 226 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M100 244 L200 244 M124 204 L120 274 M176 204 L180 274" fill="none" ${LINE}/>
  <circle cx="150" cy="232" r="13" fill="#16273f" stroke="${A}" stroke-width="1.6"/>
  <circle cx="150" cy="232" r="6" fill="${A}" fill-opacity=".55"/>
  <g fill="${GLASS}" fill-opacity=".45"><rect x="104" y="250" width="10" height="3"/><rect x="104" y="256" width="10" height="3"/><rect x="186" y="250" width="10" height="3"/><rect x="186" y="256" width="10" height="3"/></g>`,
    bridge:`<path d="M141 50 L159 50 L163 86 L137 86 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M144 56 L156 56 L159 80 L141 80 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<rect x="137" y="164" width="26" height="${6+8*rows(n,2)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,2,144,12,172,8)}`,
    cargo:(lv)=>`<rect x="135" y="122" width="30" height="${14+4*lv}" rx="4" ${MOD} stroke-width="1.5"/><path d="M135 135 L165 135" ${LINE}/>`,
    pods:(lv)=>[[100,88],[200,88],[100,188],[200,188]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="13" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+lv[i])}`),
  },

  bastion:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[108,120],[192,120],[108,191],[192,191]], bridgeY:66,
    outline:'M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z',
    wrap:[15,0,.9],   // translate(15 0) scale(.9)
    exh:(lv,big)=>{ const f=exhScale(lv); return [[119,304,14,22],[150,314,14,22],[181,304,14,22]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    engines:`<g fill="#16273f" stroke="${A}" stroke-width="1.8"><path d="M106 252 L132 252 L134 284 L130 290 L108 290 L104 284 Z"/><path d="M137 262 L163 262 L165 294 L161 300 L139 300 L135 294 Z"/><path d="M168 252 L194 252 L196 284 L192 290 L170 290 L166 284 Z"/></g>
  <path d="M106 278 L132 278 M137 288 L163 288 M168 278 L194 278" stroke="#3f7f96" stroke-width="1.4"/>
  <g fill="${A}" fill-opacity=".45"><rect x="110" y="283" width="18" height="4" rx="2"/><rect x="141" y="293" width="18" height="4" rx="2"/><rect x="172" y="283" width="18" height="4" rx="2"/></g>`,
    under:`<path d="M122 30 L110 4 L116 2 L134 24 Z M178 30 L190 4 L184 2 L166 24 Z" fill="#16273f" stroke="${A}" stroke-width="1.6" stroke-linejoin="round"/>`,
    hull:`<path d="M150 14 L196 40 L216 100 L216 214 L194 266 L150 282 L106 266 L84 214 L84 100 L104 40 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M150 14 L150 46 M150 248 L150 282 M88 88 L212 88 M84 150 L216 150 M84 210 L216 210 M97 244 L203 244 M104 40 L118 88 M196 40 L182 88 M84 214 L98 244 M216 214 L202 244" fill="none" stroke="#2a4c68" stroke-width="1.3"/>
  <g fill="#3f7f96" fill-opacity=".8">${[[92,100],[208,100],[92,140],[208,140],[92,160],[208,160],[92,200],[208,200],[100,222],[200,222],[110,254],[190,254]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
  <ellipse cx="150" cy="30" rx="26" ry="11" fill="#0a1220" stroke="${A}" stroke-width="1.8"/>
  <ellipse cx="150" cy="30" rx="20" ry="7.5" fill="none" stroke="${GLASS}" stroke-opacity=".8" stroke-width="3.5" stroke-dasharray="1.5 3"/>
  <ellipse cx="150" cy="30" rx="14" ry="4.5" fill="#05080f"/>
  <path d="M140 218 L160 218 L166 230 L160 242 L140 242 L134 230 Z" ${MOD} stroke-width="1.5"/>
  <circle cx="150" cy="230" r="6" fill="${A}" fill-opacity=".5"/>`,
    bridge:`<circle cx="150" cy="66" r="16" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><circle cx="150" cy="66" r="11" fill="${GLASS}" fill-opacity=".3"/><path d="M142 60 C145 56 150 55 155 57" fill="none" stroke="${GLASS}" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`,
    comms:(lv)=>mast()+ellDish(lv),
    quarters:(n)=>`<path d="${hex(138,162,170,8+8*rows(n,2))}" ${MOD} stroke-width="1.5"/>${dots(n,2,143,14,178,8)}`,
    cargo:(lv)=>{ const h=16+3*lv; return `<path d="${hex(134,166,122,h)}" ${MOD} stroke-width="1.5"/><path d="M128 ${122+h/2} L172 ${122+h/2}" ${LINE}/>`; },
    pods:(lv)=>[['M98 108 L118 104 L124 118 L118 134 L98 134 L92 120 Z',108,120],['M202 108 L182 104 L176 118 L182 134 L202 134 L208 120 Z',192,120],['M98 178 L118 176 L124 190 L118 206 L98 206 L92 192 Z',108,191],['M202 178 L182 176 L176 190 L182 206 L202 206 L208 192 Z',192,191]]
      .map(([d,x,y],i)=>`<path d="${d}" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,3+lv[i])}`),
  },

  tridente:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[87,120],[213,120],[87,200],[213,200]], bridgeY:72,
    outline:'M150 16 L176 64 L186 250 L114 250 L124 64 Z M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z M70 148 H230 V172 H70 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[82,264,9,20],[218,264,9,20],[137,282,11,22],[163,282,11,22]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    under:`<rect x="70" y="148" width="160" height="24" rx="4" fill="#132037" stroke="${A}" stroke-width="1.8"/>
  <path d="M108 150 L108 170 M192 150 L192 170" ${LINE}/>
  <g fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"><path d="M88 40 L98 56 L104 160 L100 232 L74 238 L70 160 Z"/><path d="M212 40 L202 56 L196 160 L200 232 L226 238 L230 160 Z"/></g>
  <path d="M86 70 L86 140 M214 70 L214 140" ${LINE}/>`,
    engines:`<g ${MOD} stroke-width="1.6"><rect x="76" y="232" width="13" height="18" rx="3"/><rect x="211" y="232" width="13" height="18" rx="3"/><rect x="127" y="246" width="20" height="22" rx="3"/><rect x="153" y="246" width="20" height="22" rx="3"/></g>`,
    hull:`<path d="M150 16 L176 64 L186 250 L114 250 L124 64 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M150 30 L150 54 M124 96 L176 96 M117 214 L183 214 M128 156 L124 240 M172 156 L176 240" fill="none" ${LINE}/>
  <g fill="${GLASS}" fill-opacity=".45">${[168,178,188,198].map(y=>`<rect x="120" y="${y}" width="4" height="3"/><rect x="176" y="${y}" width="4" height="3"/>`).join('')}</g>`,
    bridge:`<path d="M136 56 L164 56 L170 88 L130 88 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M140 62 L160 62 L164 82 L136 82 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast()+ellDish(lv,8),
    quarters:(n)=>`<rect x="130" y="176" width="40" height="${8+11*rows(n,3)}" rx="4" ${MOD} stroke-width="1.5"/>${dots(n,3,140,10,184,11)}`,
    cargo:(lv)=>{ const h=16+3*lv; return `<rect x="128" y="122" width="44" height="${h}" rx="4" ${MOD} stroke-width="1.5"/><path d="M128 ${122+Math.round(h/2)} L172 ${122+Math.round(h/2)} M150 122 L150 ${122+h}" ${LINE}/>`; },
    pods:(lv)=>[[87,120],[213,120],[87,200],[213,200]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="10" ${MOD} stroke-width="1.6"/>${LIGHT(x,y,2+lv[i])}`),
  },

  arca:{
    // muelle orbital (ui/dock-art.js): centro de cada cápsula, del puente y la silueta
    podAt:[[115,131],[185,131],[106,203],[194,203]], bridgeY:67,
    outline:'M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z',
    exh:(lv,big)=>{ const f=exhScale(lv); return [[90,284,10,18],[114,284,10,18],[186,284,10,18],[210,284,10,18]].map(([x,y,rx,ry])=>[x,y,rx*f,ry*big,true]); },
    under:`<g stroke="#3f7f96" stroke-width="4"><line x1="92" y1="116" x2="104" y2="116"/><line x1="92" y1="142" x2="104" y2="142"/><line x1="66" y1="192" x2="78" y2="192"/><line x1="66" y1="224" x2="78" y2="224"/><line x1="196" y1="116" x2="208" y2="116"/><line x1="196" y1="142" x2="208" y2="142"/><line x1="222" y1="192" x2="234" y2="192"/><line x1="222" y1="224" x2="234" y2="224"/></g>
  <g fill="url(#podG)" stroke="${A}" stroke-width="1.6"><rect x="72" y="100" width="22" height="58" rx="11"/><rect x="206" y="100" width="22" height="58" rx="11"/><rect x="46" y="176" width="22" height="66" rx="11"/><rect x="232" y="176" width="22" height="66" rx="11"/></g>
  <path d="M74 120 L92 120 M74 138 L92 138 M208 120 L226 120 M208 138 L226 138 M48 198 L66 198 M48 220 L66 220 M234 198 L252 198 M234 220 L252 220" ${LINE}/>`,
    engines:`<g ${MOD} stroke-width="1.6"><rect x="80" y="248" width="20" height="24" rx="4"/><rect x="104" y="248" width="20" height="24" rx="4"/><rect x="176" y="248" width="20" height="24" rx="4"/><rect x="200" y="248" width="20" height="24" rx="4"/></g>`,
    hull:`<path d="M134 44 L166 44 L172 90 L198 100 L198 160 L224 176 L224 252 L76 252 L76 176 L102 160 L102 100 L128 90 Z" fill="url(#hullG)" stroke="${A}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M128 90 L172 90 M102 160 L198 160 M76 236 L224 236" fill="none" ${LINE}/>
  <path d="M142 252 L158 252 L155 264 L145 264 Z" fill="#16273f" stroke="${A}" stroke-width="1.4" stroke-linejoin="round"/>
  <g fill="${GLASS}" fill-opacity=".5">${[182,192,202,212,222].map(y=>`<rect x="82" y="${y}" width="6" height="3"/><rect x="212" y="${y}" width="6" height="3"/>`).join('')}<rect x="108" y="106" width="5" height="3"/><rect x="187" y="106" width="5" height="3"/><rect x="108" y="152" width="5" height="3"/><rect x="187" y="152" width="5" height="3"/></g>`,
    bridge:`<path d="M138 50 L162 50 L166 84 L134 84 Z" fill="#0e3a4a" stroke="${GLASS}" stroke-width="1.4"/><path d="M142 56 L158 56 L161 78 L139 78 Z" fill="${GLASS}" fill-opacity=".3"/>`,
    comms:(lv)=>mast(100)+ellDish(lv,9,98,4.5),
    quarters:(n)=>`<rect x="130" y="172" width="40" height="${10+10*rows(n,3)}" rx="3" ${MOD} stroke-width="1.5"/>${dots(n,3,140,10,182,10)}`,
    cargo:(lv)=>{ const h=18+3*lv; return `<rect x="128" y="122" width="44" height="${h}" rx="3" ${MOD} stroke-width="1.5"/><path d="M128 ${122+Math.round(h/2)} L172 ${122+Math.round(h/2)} M150 122 L150 ${122+h}" ${LINE}/>`; },
    pods:(lv)=>[[106,114,18,34,115,131],[176,114,18,34,185,131],[92,184,28,38,106,203],[180,184,28,38,194,203]]
      .map(([x,y,w,h,cx,cy],i)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${MOD} stroke-width="1.6"/>${LIGHT(cx,cy,3+lv[i])}`),
  },
};
