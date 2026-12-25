/* Los dibujos de los cascos (docs/plan-cascos-rediseno.md), sacados de los bocetos de
 * docs/bocetos/rediseno/ y montados con las piezas de ui/hull-kit.js. Cada casco dice dónde
 * y cómo van las suyas; shipArt() (ui/ship-art.js) las monta en este orden:
 *   under   — lo que va debajo de los motores (el anillo del Halo y las mandíbulas de la Mantis)
 *   motores — las estelas y las toberas
 *   hull    — el casco
 *   módulos — puente, antena, camarotes, bodega y las cuatro cápsulas
 *
 * `wrap`: [x, y, escala] si el casco lleva su propio encuadre (los más anchos).
 * `antAt`: [x, y] del pie del mástil de la antena, si no está en [150, 118]; de ahí sale su
 * línea discontinua en el muelle (ui/dock-art.js).
 * Como en el Faro, cada módulo crece con su nivel y se apaga con su estado
 * (el `op` que pasa shipArt). Las coordenadas son las del viewBox 300×300. */

import { A, AMB, antenna, ball, barrel, beam, bells, block, both, cabins, cbox, core, curve, dome, drum, glass, hazard, hold, hot, lamp, lit, neon, paint, path, ring, seam, side, slab, stud, sym, tube, tunnel } from './hull-kit.js';

// Las estelas: de nivel 0 a 5 de Motores, del 75 % al 125 % de ancho.
// El 5.º valor pide alargarlas hacia atrás en el salto, sin que el brillo suba por el casco.
const exhScale=(lv)=>0.75+0.1*lv;
// Las estelas de unas toberas [x, y de la boca, ancho]: el halo y, dentro, el núcleo de la llama.
const flames=(list,lv,big)=>{ const f=exhScale(lv); return list.flatMap(([x,y,w])=>[[x,y+w*.4,w*.55*f,w*big,true],[x,y+w*.35,w*.3*f,w*.85*big,true]]); };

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
  tridente:`<path d="M73 230 H87 L88 250 H72 Z M213 230 H227 L228 250 H212 Z M127 248 H145 L147 272 H125 Z M155 248 H173 L175 272 H153 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M72 250 h16 M212 250 h16 M125 272 h22 M153 272 h22" stroke="S" stroke-width="6"/>
    <path d="M212 24 L224 44 L236 72 L242 130 L240 190 L232 230 L218 242 L206 236 L200 200 L206 140 L208 90 L208 56 Z M88 24 L76 44 L64 72 L58 130 L60 190 L68 230 L82 242 L94 236 L100 200 L94 140 L92 90 L92 56 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 178 L206 166 L202 226 L184 240 L116 240 L98 226 L94 166 Z" fill="F" stroke="S" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 6 L157 30 L170 72 L176 120 L180 220 L174 252 L126 252 L120 220 L124 120 L130 72 L143 30 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 46 L162 80 L158 92 L142 92 L138 80 Z" fill="G" fill-opacity=".5"/><path d="M137 132 h26 v28 h-26 Z M138 190 h24" fill="none" stroke="L" stroke-width="4"/>
    <g fill="F" stroke="L" stroke-width="4"><rect x="70" y="96" width="16" height="40" rx="7"/><rect x="214" y="96" width="16" height="40" rx="7"/><rect x="70" y="176" width="16" height="40" rx="7"/><rect x="214" y="176" width="16" height="40" rx="7"/></g>`,
  arca:`<path d="M23 117 H53 L56 141 H20 Z M247 117 H277 L280 141 H244 Z M57 225 H91 L94 251 H54 Z M209 225 H243 L246 251 H206 Z M139 246 H161 L163 276 H137 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M20 141 h36 M244 141 h36 M54 251 h40 M206 251 h40 M137 276 h26" stroke="S" stroke-width="6"/>
    <path d="M180 70 L254 78 L254 100 L190 112 Z M120 70 L46 78 L46 100 L110 112 Z M186 172 L226 180 L226 206 L186 216 Z M114 172 L74 180 L74 206 L114 216 Z" fill="F" stroke="S" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 8 L170 12 L184 34 L188 66 L198 90 L200 204 L190 238 L172 252 L128 252 L110 238 L100 204 L102 90 L112 66 L116 34 L130 12 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <g fill="F" stroke="S" stroke-width="5"><rect x="19" y="58" width="38" height="64" rx="8"/><rect x="243" y="58" width="38" height="64" rx="8"/><rect x="53" y="160" width="42" height="70" rx="8"/><rect x="205" y="160" width="42" height="70" rx="8"/></g>
    <path d="M22 74 h32 M246 74 h32 M56 178 h36 M208 178 h36 M130 98 h40 v44 h-40 Z M130 190 h40" fill="none" stroke="L" stroke-width="4"/>
    <path d="M136 24 L164 24 L172 46 L150 51 L128 46 Z" fill="G" fill-opacity=".5"/><g fill="G" fill-opacity=".5"><circle cx="38" cy="97" r="7"/><circle cx="262" cy="97" r="7"/><circle cx="74" cy="202" r="7"/><circle cx="226" cy="202" r="7"/></g>`,
  mantis:`<path d="M117 228 H133 L134 258 H116 Z M167 228 H183 L184 258 H166 Z M142 258 H158 L160 284 H140 Z" fill="F" stroke="L" stroke-width="4" stroke-linejoin="round"/><path d="M116 258 h18 M166 258 h18 M140 284 h20" stroke="S" stroke-width="6"/>
    <path d="M168 60 L192 26 L202 31 L180 76 Z M132 60 L108 26 L98 31 L120 76 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M190 118 L220 122 L234 142 L216 142 L216 160 L190 164 Z M110 118 L80 122 L66 142 L84 142 L84 160 L110 164 Z M180 177 L200 178 L226 198 L230 218 L204 206 L184 206 Z M120 177 L100 178 L74 198 L70 218 L96 206 L116 206 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 180 L171 186 L187 204 L192 228 L188 244 L180 250 L164 250 L158 263 L142 263 L136 250 L120 250 L112 244 L108 228 L113 204 L129 186 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M122 84 L178 84 L196 118 L196 164 L178 188 L122 188 L104 164 L104 118 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 18 L175 46 L181 76 L172 88 L128 88 L119 76 L125 46 Z" fill="F" stroke="S" stroke-width="5" stroke-linejoin="round"/>
    <path d="M139 48 L161 48 L167 70 L150 75 L133 70 Z" fill="G" fill-opacity=".5"/><path d="M133 114 h34 v22 h-34 Z M133 156 h34 M112 226 Q150 236 188 226" fill="none" stroke="L" stroke-width="4"/>`,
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
  YUNQUE_JETS=[[84,262,22,34],[216,262,22,34],[120,284,24,34],[180,284,24,34],[150,288,26,44]],
  TRIDENTE_JETS=[[80,250,16,20],[220,250,16,20],[136,272,22,22],[164,272,22,22]], ARCA_JETS=[[38,141,36,24],[262,141,36,24],[74,251,40,26],[226,251,40,26],[150,276,26,30]],
  MANTIS_JETS=[[125,258,18,62],[175,258,18,62],[150,284,20,26]];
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

  // Neptuno abierto: la lanza central entre dos flotadores que se abren hacia fuera
  tridente:{
    podAt:[[78,116],[222,116],[78,196],[222,196]],
    antAt:[150,121],
    outline:path(sym([[0,6],[7,30],[20,72],[26,120],[28,172],[53,166],[56,140],[58,90],[58,56],[62,24],[74,44],[86,72],[92,130],[90,190],[82,230],[68,242],[56,236],[54.5,228],[34,240],[26,240.5],[24,250],[0,254]])),
    exh:(lv,big)=>flames(TRIDENTE_JETS,lv,big),
    engines:bells(TRIDENTE_JETS),
    hull:both(s=>slab(side([[62,24],[74,44],[86,72],[92,130],[90,190],[82,230],[68,242],[56,236],[50,200],[56,140],[58,90],[58,56]],s),{seed:231,rim:2})+neon(side([[65,40],[60,88]],s),1.8))
      +slab(sym([[0,178],[62,164],[72,194],[68,220],[34,240],[0,242]]),{t:0,seed:232,rim:1.6})
      +slab(sym([[0,6],[7,30],[20,72],[26,120],[30,220],[24,250],[0,254]]),{b:5.5,seed:233,rim:2})
      +slab(sym([[0,98],[12,102],[17,130],[20,218],[12,238],[0,240]]),{b:4,h:4,t:2,seed:234}),
    bridge:glass(sym([[0,46],[7,58],[12,80],[8,90],[0,92]]),'M140 70H160M150 47V91'),
    comms:(lv)=>antenna([150,121],108,6+.6*lv),
    quarters:(n)=>cabins(n,178),
    cargo:(lv)=>hold(132,26,14+2.8*lv),
    pods:(lv)=>[[78,116],[222,116],[78,196],[222,196]].map(([x,y],i)=>tube(x,y,17,40,lv[i])),
  },

  // Cuadriga: un cuerpo estrecho y cuatro módulos propulsores al final de sus brazos. El barril es
  // la cápsula; la campana es del casco, y el brazo llega hasta ella por debajo del barril.
  arca:{
    podAt:[[38,90],[262,90],[74,195],[226,195]],
    antAt:[150,87],
    outline:path(sym([[0,8],[20,12],[34,34],[39,71],[93,77],[93,62],[97,58],[127,58],[131,62],[131,122],[93,122],[93,102],[49,110],[50,174],[55,175],[55,164],[59,160],[93,160],[97,164],[97,230],[55,230],[55,211],[47.5,213],[40,238],[22,252],[0,254]])),
    wrap:[21,21,.86],   // la más ancha: así las cápsulas, separadas, caben en el anillo del muelle
    exh:(lv,big)=>flames(ARCA_JETS,lv,big),
    engines:bells(ARCA_JETS),
    hull:both(s=>slab(side([[88,80],[120,84],[125,92],[125,120],[99,120],[97,100],[88,100]],s),{b:3,t:0})+slab(side([[30,70],[95,77],[95,102],[40,112]],s),{b:4.6,seed:601,rim:1.8})
        +slab(side([[50,182],[84,182],[91,190],[91,227],[61,227],[59,206],[50,206]],s),{b:3,t:0})+slab(side([[36,172],[57,177],[57,210],[36,216]],s),{b:4.6,rim:1.8}))
      +slab(sym([[0,8],[20,12],[34,34],[38,66],[48,90],[50,204],[40,238],[22,252],[0,254]]),{b:7,seed:602,rim:2.2})
      +slab(sym([[0,70],[18,74],[28,98],[29,206],[18,232],[0,234]]),{h:4,t:2,seed:603}),
    bridge:glass(sym([[0,22],[15,25],[22,45],[0,51]]),'M142 24V48M158 24V48'),
    comms:(lv)=>antenna([150,87],72,6.5+.7*lv),
    quarters:(n)=>cabins(n,171,40,8),
    cargo:(lv)=>hold(98,40,20+5.6*lv),
    pods:(lv)=>[[38,90,38,64],[262,90,38,64],[74,195,42,70],[226,195,42,70]].map(([x,y,w,h],i)=>barrel(x,y,w,h,lv[i])),
  },

  // Centinela ancha: las mandíbulas delante, cuatro patas y un faldón que tapa los motores largos
  mantis:{
    podAt:[[93,142],[207,142],[102,194],[198,194]],
    antAt:[150,112],
    outline:path(sym([[0,18],[25,46],[25.6,49],[42,26],[52,31],[31,76],[23,84],[28,84],[46,118],[70,122],[84,142],[66,142],[66,160],[46,163],[37,176],[50,178],[76,198],[80,218],[54,206],[37.5,206],[42,228],[38,244],[30,250],[14,250],[8,263],[0,270]])),
    wrap:[15,10,.9],
    under:both(s=>slab(side([[18,60],[42,26],[52,31],[30,76]],s),{b:4.4,h:4,t:2,rim:2.1})+lit(side([[32,54],[44,35]],s),1.7)),
    exh:(lv,big)=>flames(MANTIS_JETS,lv,big),
    engines:bells(MANTIS_JETS),
    hull:slab(sym([[0,180],[21,186],[37,204],[42,228],[38,244],[30,250],[14,250],[8,263],[0,270]]),{b:5.5,seed:801,rim:2.2})
      +[[33,206,4],[38,226,4.5],[32,244,3]].map(([w,y,k])=>seam([[150-w,y],[150-w/2,y+k*.75],[150,y+k],[150+w/2,y+k*.75],[150+w,y]])).join('')
      +both(s=>lamp(150+s*30,222,3.8))+hazard([[143,251],[157,251]],3)
      +slab(sym([[0,82],[28,84],[46,118],[46,164],[28,188],[0,190]]),{b:7,seed:802,rim:2.2})+slab(sym([[0,88],[17,91],[25,116],[24,164],[15,182],[0,184]]),{b:4.6,h:4,t:2,seed:803})
      +slab(sym([[0,18],[25,46],[31,76],[22,85],[0,90]]),{b:5.5,t:2,seed:804,rim:2.2}),
    bridge:glass(sym([[0,47],[11,48],[17,70],[0,75]]),'M150 48V74M136 60H164'),
    comms:(lv)=>antenna([150,112],99,5.5+.6*lv),
    quarters:(n)=>cabins(n,146,34,7,3),
    cargo:(lv)=>hold(115,34,12+2.4*lv),
    pods:(lv)=>[-1,1,-1,1].map((s,i)=>i<2
      ?block(side([[46,119],[70,122],[84,142],[66,142],[66,160],[46,163]],s),150+s*57,142,lv[i],1,1.35,1.9)
      :block(side([[35,177],[50,178],[76,198],[80,218],[54,206],[38,206],[30,190]],s),150+s*48,194,lv[i],1,1.35,1.9)),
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
