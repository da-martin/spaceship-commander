/* Vista Spaceship: ilustración, sistemas, misión en curso, tablón y pestañas
 * del sistema en el que está la nave. */
import { ABILITIES, ABILITY_XP, AGE_BONUS, AREA_COLORS, CREW_LV, ROLES, DIFFS, ENGINE_PUSH, hasDeadline, HIT, HULL_START, HULLS, LEG_KINDS, THREATS, TRAITS, VEIN_PTS, WINDOW_MULT, isAway, MATS, MISSION_BY_ID, MODS, RES, SELFHEAL, SHIP_LV_MAX, SIZES, WAGE_CUT, XP_BONUS, YARD_CUT } from '../config.js';
import { abilitiesFor, badTraits, cooldownPts } from '../core/abilities.js';
import { chapterPts, isFinale, isGroup, missionTotal, nextChapter, perHead } from '../core/chapters.js';
import { crewUnlocked } from '../core/crew.js';
import { on } from '../core/events.js';
import { advanceDebt, advanceQuote, agedMc, hitOf, missionHint, missionsUnlocked, offerAge, rushMult, shieldGap, shieldReady, slotsUsed, suppressed, sweepCost } from '../core/missions.js';
import { SPEC_PCT, specFits, specMult } from '../core/hulls.js';
import { isRefit } from '../core/refit.js';
import { isJump } from '../core/travel.js';
import { eventOpts, legCount, legLenOf, legName, legPlan, pendingEvent, relegOpts } from '../core/route.js';
import { beatOpts, pendingBeat } from '../core/beats.js';
import { perk } from '../core/rewards.js';
import { nextStrike } from '../core/strikes.js';
import { baseSignal, berths, berthsUsable, boardCap, cargoMult, eff, here, herePrep, mod, msLeft, repDamaged, rewardText, signalRate } from '../core/ship.js';
import { buyLeft, buyPrice, canAfford, fmtCost, modCost, onSale, priceHistory, priceOf, priceStats, repairCost, repairQuote, sellOf, yardClosed } from '../core/shipyard.js';
import { SHIP_NAME_DEFAULT, areaName, state } from '../store.js';
import { sysOf, sysPrep } from '../systems.js';
import { abandonContract, acceptOffer, buildMod, buyMat, chooseBeat, chooseEvent, chooseLeg, discardOffer, offerDiscarding, offerSailing, payDebtNow, repairMod, sellMat, sweep, toggleShield, useCrewAbility } from './actions.js';
import { render } from './commander.js';
import { renderCrew, renderRank } from './crew-view.js';
import { dockOn, paintDockSheet, refitChip, refitStatus, renderDock, renderRefit } from './dock-view.js';
import { HULL_ART } from './hull-art.js';
import { sceneOf, shipCard } from '../core/card.js';
import { refitArt } from './dock-art.js';
import { renderReactor } from './reactor-view.js';
import { setMode, uiMode } from './mode.js';
import { addDays, dayParse, escapeHtml, fDate, fmtEf, todayStr } from '../util.js';

/* ---------- render: nave ---------- */
export const condColor=(c)=>c>=70?'#10b981':c>=35?'#f59e0b':'#ef4444';
export const condBar=(c)=>c>=70?'bg-emerald-400':c>=35?'bg-amber-400':'bg-red-400';
export const btnCls=(ok)=>'px-2 py-2 rounded-lg text-sm font-semibold '+(ok?'bg-cyan-800 hover:bg-cyan-700':'bg-slate-800 text-slate-400 cursor-not-allowed');
/* ---------- nave: ilustración y panel de sistemas ---------- */

// La nave no lleva ni una etiqueta encima: todo el texto vive en el panel de al
// lado. Por eso esta función se puede cambiar por un <img> el día que haya una
// ilustración de verdad, sin tocar nada más.
// Fondo según dónde esté la nave (`scene`):
//   'home'  — en el sistema: asoma el planeta del sistema por la esquina inferior izquierda.
//   'orbit' — capítulo de la historia de un sistema: el planeta del sistema, de cerca, ocupa todo el lateral izquierdo.
//   'away'  — en misión: no hay planeta y las estrellas pasan hacia abajo, como si la nave avanzara.
//   'jump'  — salto entre sistemas: las estrellas brotan de un núcleo de luz delante del morro y se abren hacia atrás.
export function shipBackdrop(scene,system=state.ship.system){
  if(scene==='jump') return JUMP_BACKDROP;
  if(scene==='orbit') return orbitBackdrop(system);
  if(scene==='home') return homeBackdrop(system);
  // Cada capa va dibujada dos veces (y, y-300) para que el bucle no tenga corte.
  // La cercana lleva trazos y va rápida; la lejana, puntos que van despacio.
  const twice=(f,pts)=>pts.map(([x,y])=>f(x,y)+f(x,y-300)).join('');
  const far=twice((x,y)=>`<circle cx="${x}" cy="${y}" r="1.1" fill="#7dd3fc" opacity=".45"/>`,[[38,40],[262,22],[88,150],[230,196],[24,250],[180,280]]);
  const near=twice((x,y)=>`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+12}" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`,[[56,90],[246,130],[20,198],[272,250],[70,284]]);
  return `<g class="warp far">${far}</g><g class="warp">${near}</g>`;
}

// Planeta grande, de cerca, con el aspecto del sistema en el que se está. Borde
// derecho en x=88, a un palmo de la nave. No se corre con --planet-x: en el
// recuadro alto taparía los módulos de babor.
//   g     — degradado del planeta, de la cara iluminada a la de sombra
//   atmo  — halo de la atmósfera; edge, el filo del disco
//   blots — manchas (continentes, hielo, dunas, humo) y su color
//   bands — trazos anchos: nubes, vetas, bandas de un gigante gaseoso
//   extra — algo propio (tormentas, el ojo del gigante)
//   far   — lo mismo para el planeta pequeño de la esquina (escena 'home'): su
//           degradado de tres paradas y sus manchas, trazos y extra
const PLANETS={
  // Sistema Madre: océano y continentes verdes
  madre:{ g:['#3a8db0','#1d5878','#0f2f49','#081422'], atmo:'#38bdf8', edge:'#7dd3fc', star:'#7dd3fc',
    blots:{fill:'#2f8f7a',op:.45,d:['M18 40 q22 -14 44 -4 q14 10 2 22 q-20 10 -38 2 q-16 -6 -8 -20Z','M-4 128 q26 -12 52 -2 q12 12 -4 22 q-26 10 -44 -2Z','M30 196 q18 -8 30 4 q2 12 -14 14 q-18 0 -16 -18Z','M-10 250 q30 -10 60 4 q8 12 -10 18 q-30 6 -50 -6Z']},
    bands:[{c:'#e0f2fe',op:.16,w:4,d:['M-20 84 q50 -10 104 6','M-20 176 q50 -8 108 4','M-20 232 q40 -6 96 2']}] ,
    far:{ g:['#2f7fa0','#174565','#0a1a2c'], blots:{fill:'#2f8f7a',op:.5,d:['M6 234 q14 -9 30 -3 q10 6 3 14 q-12 7 -23 2 q-14 -3 -10 -13Z','M48 260 q16 -7 31 2 q6 9 -6 13 q-15 4 -25 -5Z','M6 286 q11 -5 18 2 q-4 8 -18 4Z']},
      bands:[{c:'#e0f2fe',op:.18,w:3,d:['M-10 252 q40 -14 80 -2','M10 300 q36 -10 82 -4']}] } },
  // el Umbral: mar sin orillas y casquetes de hielo, azules celestes y claros
  umbral:{ g:['#c7ecff','#8fd0f2','#3f8fc0','#123553'], atmo:'#bae6fd', edge:'#e0f2fe', star:'#bae6fd',
    blots:{fill:'#f0f9ff',op:.6,d:['M-20 -6 q40 4 76 -2 q14 10 -2 20 q-40 8 -74 -2Z','M-20 290 q44 -10 80 0 q10 12 -8 18 l-72 0Z','M34 112 q12 -6 22 0 q4 8 -8 10 q-14 2 -14 -10Z']},
    bands:[{c:'#ffffff',op:.22,w:3,d:['M-20 70 q50 -8 104 6','M-20 150 q54 -6 108 2','M-20 214 q46 -8 100 4']},{c:'#e0f2fe',op:.14,w:7,d:['M-20 182 q50 -6 106 4']}] ,
    far:{ g:['#b4e4fb','#4f9fcc','#123553'], blots:{fill:'#f0f9ff',op:.65,d:['M-12 214 q30 -10 56 2 q6 10 -10 14 q-26 4 -46 -16Z','M54 268 q10 -5 18 1 q2 7 -8 8 q-10 1 -10 -9Z']},
      bands:[{c:'#ffffff',op:.25,w:2.4,d:['M-10 248 q40 -12 80 -2','M10 292 q36 -8 84 -4']}] } },
  // Canopo: desierto, todo arena, con dunas y sin una nube
  canopo:{ g:['#f2d39b','#d4a463','#8a5a2b','#2a1a0c'], atmo:'#fcd9a0', edge:'#fde5b8', star:'#fde68a',
    blots:{fill:'#a0692f',op:.4,d:['M10 50 q30 -10 56 2 q8 10 -10 14 q-30 4 -46 -16Z','M-10 140 q40 -8 70 4 q6 10 -14 14 q-36 4 -56 -18Z','M24 232 q24 -6 40 4 q0 10 -18 10 q-20 0 -22 -14Z']},
    bands:[{c:'#fff3d6',op:.22,w:1.6,d:['M-20 96 q20 -6 36 0 q20 6 40 0 q18 -5 34 2','M-20 108 q20 -6 36 0 q20 6 40 0 q18 -5 34 2','M-20 186 q22 -6 38 0 q20 6 40 0 q16 -4 32 2','M-20 198 q22 -6 38 0 q20 6 40 0 q16 -4 32 2','M-20 270 q24 -6 40 0 q18 5 36 0']}] ,
    far:{ g:['#eccb8e','#b07f45','#2a1a0c'], blots:{fill:'#9a6430',op:.45,d:['M8 236 q16 -8 30 -2 q8 8 -4 12 q-16 4 -26 -10Z','M50 268 q14 -6 26 2 q2 8 -10 10 q-14 2 -16 -12Z']},
      bands:[{c:'#fff3d6',op:.25,w:1.3,d:['M-10 256 q12 -5 24 0 q12 5 24 0 q12 -5 24 0 q10 4 20 0','M-10 264 q12 -5 24 0 q12 5 24 0 q12 -5 24 0 q10 4 20 0','M4 294 q12 -5 24 0 q12 5 24 0 q12 -5 24 0']}] } },
  // Zeta Reticuli: gris industrial con tintes verdosos, humo y tormentas
  zeta:{ g:['#9aa69a','#5f6b62','#2f3833','#101512'], atmo:'#a3b899', edge:'#c4d1bd', star:'#a7b5a4',
    blots:{fill:'#3a4a36',op:.55,d:['M0 30 q30 -8 52 4 q10 14 -12 18 q-28 4 -40 -22Z','M-14 120 q36 -12 64 2 q10 12 -10 18 q-36 6 -54 -20Z','M20 214 q26 -8 44 4 q4 12 -16 14 q-24 2 -28 -18Z']},
    bands:[{c:'#b5c98f',op:.2,w:6,d:['M-20 76 q50 -14 104 4','M-20 168 q46 -12 106 2','M-20 258 q40 -10 98 0']},{c:'#e2e8dc',op:.12,w:3,d:['M-20 92 q50 -10 100 6','M-20 186 q50 -8 104 6']}],
    extra:`<g fill="none" stroke="#d9e6c8" stroke-linecap="round"><path d="M44 132 q14 -8 20 4 q4 12 -10 14 q-16 0 -16 -14 q2 -20 26 -18" stroke-opacity=".3" stroke-width="2.4"/><path d="M14 280 q10 -6 16 2 q2 8 -8 10 q-12 0 -10 -12" stroke-opacity=".22" stroke-width="2"/></g>
      <path d="M58 44 l-6 12 l6 -2 l-5 12" fill="none" stroke="#d9f99d" stroke-opacity=".45" stroke-width="1.2" stroke-linejoin="round"/>` ,
    far:{ g:['#8e9a8e','#4a564d','#101512'], blots:{fill:'#34432f',op:.6,d:['M4 232 q16 -8 32 -1 q8 8 -6 12 q-18 4 -26 -11Z','M44 270 q16 -6 30 2 q2 9 -12 11 q-16 1 -18 -13Z']},
      bands:[{c:'#b5c98f',op:.24,w:4,d:['M-10 254 q40 -14 82 -2','M8 298 q36 -10 84 -4']}],
      extra:'<path d="M30 262 q8 -5 12 2 q2 7 -6 8 q-9 0 -9 -8 q1 -11 15 -10" fill="none" stroke="#d9e6c8" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>' } },
  // Betelgeuse: gigante gaseoso en rojos, con alguna banda naranja y un ojo de tormenta
  betelgeuse:{ g:['#f0715a','#c23b2b','#6e1818','#22070a'], atmo:'#f87171', edge:'#fca5a5', star:'#fca5a5',
    bands:[{c:'#7f1d1d',op:.55,w:16,d:['M-20 44 q50 -6 110 2','M-20 152 q50 -4 112 2','M-20 246 q50 -6 110 2']},{c:'#fb923c',op:.4,w:9,d:['M-20 92 q50 -6 112 2','M-20 206 q50 -4 112 2']},{c:'#fecaca',op:.16,w:3,d:['M-20 70 q50 -6 110 2','M-20 124 q50 -4 112 2','M-20 182 q50 -4 112 2','M-20 276 q50 -6 110 2']}],
    extra:'<ellipse cx="38" cy="228" rx="18" ry="8" fill="#fdba74" fill-opacity=".45" stroke="#fed7aa" stroke-opacity=".4" stroke-width="1.2"/><ellipse cx="38" cy="228" rx="9" ry="3.5" fill="#9a3412" fill-opacity=".5"/>' ,
    far:{ g:['#ec6a52','#a8321f','#22070a'],
      bands:[{c:'#7f1d1d',op:.55,w:10,d:['M-10 226 q50 -8 110 2','M-10 278 q50 -6 112 2']},{c:'#fb923c',op:.45,w:6,d:['M-10 250 q50 -6 112 2']},{c:'#fecaca',op:.18,w:2,d:['M-10 240 q50 -6 110 2','M-10 264 q50 -6 112 2','M-10 296 q50 -6 112 2']}],
      extra:'<ellipse cx="44" cy="268" rx="11" ry="5" fill="#fdba74" fill-opacity=".5" stroke="#fed7aa" stroke-opacity=".4" stroke-width="1"/><ellipse cx="44" cy="268" rx="5" ry="2.2" fill="#9a3412" fill-opacity=".55"/>' } },
  // Aquerón: no hay planeta, sino el hueco, una ausencia negra con un filo pálido,
  // cruzada por el río de polvo gris. Las pocas estrellas, apagadas.
  aqueron:{ g:['#1b1926','#110f19','#09080e','#040306'], atmo:'#a8a2c8', edge:'#a8a2c8', star:'#6f6a88',
    bands:[{c:'#a8a2c8',op:.16,w:12,d:['M-20 118 q60 -16 112 8','M-20 210 q56 -12 110 6']},{c:'#d4d0e6',op:.12,w:2,d:['M-20 108 q60 -16 112 8','M-20 130 q60 -14 110 8','M-20 222 q56 -12 110 6']}] ,
    far:{ g:['#1b1926','#0d0c14','#040306'],
      bands:[{c:'#a8a2c8',op:.2,w:8,d:['M-10 252 q46 -14 92 2']},{c:'#d4d0e6',op:.14,w:1.6,d:['M-10 244 q46 -14 92 2','M-10 262 q46 -12 92 2']}] } },
};
// Manchas, trazos y extra de un planeta (o de su versión lejana), para ir dentro del recorte del disco.
const surface=(P)=>(P.blots?`<g fill="${P.blots.fill}" opacity="${P.blots.op}">${P.blots.d.map(d=>`<path d="${d}"/>`).join('')}</g>`:'')
  +(P.bands||[]).map(b=>`<g fill="none" stroke="${b.c}" stroke-opacity="${b.op}" stroke-width="${b.w}" stroke-linecap="round">${b.d.map(d=>`<path d="${d}"/>`).join('')}</g>`).join('')
  +(P.extra||'');
const planetOf=(sys)=>PLANETS[sys]?sys:'madre';
// En el sistema: el planeta se sale del dibujo y solo se ve el arco de arriba a la derecha.
const homeCache={};
export function homeBackdrop(sys){
  sys=planetOf(sys); if(homeCache[sys]) return homeCache[sys];
  const P=PLANETS[sys], F=P.far, C='cx="-20" cy="330" r="120"';
  return homeCache[sys]=`<defs>
    <radialGradient id="planetG-${sys}" cx=".78" cy=".15" r=".7">${[0,.5,1].map((o,i)=>`<stop offset="${o}" stop-color="${F.g[i]}"/>`).join('')}</radialGradient>
    <radialGradient id="atmoG-${sys}"><stop offset=".87" stop-color="${P.atmo}" stop-opacity="0"/><stop offset=".9" stop-color="${P.atmo}" stop-opacity=".3"/><stop offset="1" stop-color="${P.atmo}" stop-opacity="0"/></radialGradient>
    <clipPath id="planetC-${sys}"><circle ${C}/></clipPath>
  </defs>
  <circle cx="64" cy="58" r="1.6" fill="${P.star}" opacity=".6"/><circle cx="236" cy="86" r="1.2" fill="${P.star}" opacity=".45"/>
  <circle cx="212" cy="228" r="1.5" fill="${P.star}" opacity=".5"/><circle cx="262" cy="160" r="1.1" fill="${P.star}" opacity=".4"/>
  <g style="transform:translateX(var(--planet-x,0px))">
  <circle cx="-20" cy="330" r="134" fill="url(#atmoG-${sys})"/>
  <circle ${C} fill="url(#planetG-${sys})"/>
  <g clip-path="url(#planetC-${sys})">${surface(F)}</g>
  <circle ${C} fill="none" stroke="${P.edge}" stroke-opacity=".45" stroke-width="1.2"/>
  </g>`;
}
const orbitCache={};
export function orbitBackdrop(sys){
  sys=planetOf(sys); if(orbitCache[sys]) return orbitCache[sys];
  const P=PLANETS[sys], C='cx="-340" cy="150"', R=428;
  const star=([x,y])=>`<circle cx="${x}" cy="${y}" r="1.3" fill="${P.star}" opacity=".5"/>`;
  return orbitCache[sys]=`<defs>
    <radialGradient id="bigG-${sys}" cx="54" cy="90" r="492" gradientUnits="userSpaceOnUse">${[0,.22,.55,1].map((o,i)=>`<stop offset="${o}" stop-color="${P.g[i]}"/>`).join('')}</radialGradient>
    <radialGradient id="bigAtmo-${sys}" ${C} r="${R+22}" gradientUnits="userSpaceOnUse"><stop offset=".94" stop-color="${P.atmo}" stop-opacity="0"/><stop offset=".954" stop-color="${P.atmo}" stop-opacity=".35"/><stop offset="1" stop-color="${P.atmo}" stop-opacity="0"/></radialGradient>
    <clipPath id="bigC-${sys}"><circle ${C} r="${R}"/></clipPath>
  </defs>
  ${[[236,86],[212,238],[262,160],[150,26],[280,40],[196,276],[250,12],[290,210]].map(star).join('')}
  <circle ${C} r="${R+22}" fill="url(#bigAtmo-${sys})"/>
  <circle ${C} r="${R}" fill="url(#bigG-${sys})"/>
  <g clip-path="url(#bigC-${sys})">${surface(P)}</g>
  <circle ${C} r="${R}" fill="none" stroke="${P.edge}" stroke-opacity=".5" stroke-width="1.3"/>`;
}

// Túnel del salto («hiperespacio»): la nave se ve desde arriba, así que el túnel no
// se dibuja de frente. Las estrellas nacen en un núcleo blanco delante del morro y se
// abren solo hacia atrás, acelerando: una capa fina y abierta y otra gruesa y rápida.
// Cada estela es un rectángulo de 1 de largo que la animación (.tun, en index.html)
// lleva hacia fuera y estira. Se calcula una vez, con un azar fijo: el dibujo solo se
// repinta si cambia, y sería distinto cada vez.
const JUMP_BACKDROP=(()=>{
  const VX=150, VY=16, cols=['#ffffff','#a5f3fc','#c7d2fe'], f=(v)=>v.toFixed(1);
  let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // n estelas en un abanico de ±spread grados hacia atrás, con duración y grosor al azar
  const fan=(n,spread,cls,[d0,d1],[w0,w1],op='')=>Array.from({length:n},(_,i)=>{
    const a=90+(rnd()*2-1)*spread, d=d0+rnd()*(d1-d0), w=w0+rnd()*(w1-w0);
    return `<g transform="translate(${VX} ${VY}) rotate(${f(a)})"${op}><rect class="${cls}" x="0" y="${f(-w/2)}" width="1" height="${f(w)}" fill="url(#tunS${i%3})" style="animation-duration:${f(d)}s;animation-delay:${f(-rnd()*d)}s"/></g>`;
  }).join('');
  const stops=[[0,'#ffffff',.75],[.05,'#e0e7ff',.5],[.13,'#a78bfa',.38],[.4,'#4c1d95',.18],[1,'#0b1120',0]];
  return `<defs><radialGradient id="tunG" cx="${VX}" cy="${VY}" r="240" gradientUnits="userSpaceOnUse">${stops.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>
    ${cols.map((c,i)=>`<linearGradient id="tunS${i}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs>
    <rect width="300" height="300" fill="url(#tunG)"/>${fan(70,78,'tun',[1.2,2],[.6,1.1],' opacity=".7"')}${fan(22,55,'tun fast',[.7,1],[1.6,2.6])}
    <circle cx="${VX}" cy="${VY}" r="7" fill="#ffffff" class="jcore"/><circle cx="${VX}" cy="${VY}" r="14" fill="none" stroke="#c4b5fd" stroke-opacity=".6" class="jcore"/>`;
})();

// La nave ocupa solo parte del dibujo: deja espacio alrededor (y margen para
// naves más grandes algún día). Escala sobre el centro del lienzo de 300.
export const SHIP_SCALE = 0.65;
// Dónde está la nave para el dibujo (core/card.js): en el sistema, en órbita (capítulo
// de la historia de un sistema), en misión, saltando o en el muelle orbital (ui/dock-art.js).
export const shipScene=(c=state.ship.contract)=>sceneOf(c);
// Se dibuja a partir de la tarjeta de la nave (core/card.js): sin nada, la tuya, con el
// progreso del muelle en centésimas; con la de otro miembro, la suya (ui/alliance-view.js).
export function shipArt(V=shipCard(Date.now(),0.01)){
  const scene=V.scene, m=Object.fromEntries(Object.entries(V.mods).map(([k,[lv,cond]])=>[k,{lv,cond}]));
  if(scene==='refit') return refitArt(V);
  const tot=Object.values(m).reduce((a,x)=>a+x.lv,0), where=sysPrep(sysOf(V.system),'en');
  // Todos los módulos existen desde el día uno: una nave necesita puente y
  // motores para volar. El nivel solo decide cuánto crece cada pieza.
  // El estado solo atenúa; el dato exacto lo da el panel.
  const op=k=>(0.45+0.55*m[k].cond/100).toFixed(2);

  // El casco (ui/hull-art.js): su silueta y dónde va cada módulo.
  const id=Object.hasOwn(HULL_ART,V.hull)?V.hull:HULL_START, H=HULL_ART[id];
  let s=`<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" class="block w-full h-auto sm:h-full" role="img" aria-label="Nave ${HULLS[id].name} de nivel ${tot} de ${SHIP_LV_MAX}, ${scene==='home'?where:scene==='jump'?'saltando a otro sistema':scene==='orbit'?'en órbita, '+where:'en misión'}">
  <defs>
    <linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
    <linearGradient id="podG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a1220"/><stop offset=".35" stop-color="#22385a"/><stop offset="1" stop-color="#0a1220"/></linearGradient>
    <radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset=".4" stop-color="#22d3ee" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
    <radialGradient id="skyG"><stop offset="0" stop-color="#1b3a52" stop-opacity=".45"/><stop offset="1" stop-color="#1b3a52" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="150" cy="150" r="128" fill="url(#skyG)"/>${shipBackdrop(scene,V.system)}
  <g transform="translate(150 150) scale(${SHIP_SCALE}) translate(-150 -150)">`;

  // Cada sistema construido añade una pieza visible. Eso sí se nota, a
  // diferencia del 12 % de escala que crecía el casco antes.
  // En el sistema los motores están apagados: la nave espera a que hagas algo.
  // En el salto, a tope: la estela se alarga.
  const big=scene==='jump'?1.65:1, n1=(v)=>+v.toFixed(1);
  const exh=scene==='home'?'':H.exh(m.engines.lv,big).map(([x,y,rx,ry,back])=>`<ellipse cx="${x}" cy="${n1(back?y+ry-ry/big:y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="url(#exhG)"/>`).join('');
  const eng=`<g opacity="${op('engines')}">${exh}${H.engines}</g>`;
  s+=(H.wrap?`<g transform="translate(${H.wrap[0]} ${H.wrap[1]}) scale(${H.wrap[2]})">`:'<g>')+(H.under||'')+(H.top?'':eng)+H.hull+(H.top?eng:'');
  s+=`<g opacity="${op('bridge')}">${H.bridge}</g>`;
  s+=`<g opacity="${op('comms')}">${H.comms(m.comms.lv)}</g>`;
  // Camarotes: un ojo de buey por litera, las de serie incluidas
  s+=`<g opacity="${op('quarters')}">${H.quarters(V.berths)}</g>`;
  s+=`<g opacity="${op('cargo')}">${H.cargo(m.cargo.lv)}</g>`;
  s+=H.pods(PODS.map(k=>m[k].lv)).map((p,i)=>`<g opacity="${op(PODS[i])}">${p}</g>`).join('');
  return s+'</g></g></svg>';
}
const PODS=['spirit','social','craft','health'];   // arriba a babor, arriba a estribor, abajo a babor, abajo a estribor
// La nave de otro miembro en la misma página que la tuya: sus degradados y recortes llevan
// un sufijo propio, porque con el mismo id un url(#…) podría acabar en el de otra nave.
export function shipArtFor(card,sfx){
  const svg=shipArt(card), ids=[...new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]))];
  return ids.reduce((s,id)=>s.split(`id="${id}"`).join(`id="${id}-${sfx}"`).split(`url(#${id})`).join(`url(#${id}-${sfx})`),svg);
}

export const SYS_ORDER=['bridge','engines','cargo','comms','quarters','spirit','social','craft','health'];
export function shipSystems(){
  const m=state.ship.modules;
  // Siempre en el orden de la nave: el desgaste se lee en la barra de cada fila.
  // Cada fila abre la ficha del módulo; la llave inglesa marca los que piden reparación.
  return SYS_ORDER.map(k=>{
    const x=m[k], up=x.lv>0, col=condColor(x.cond), hurt=up&&x.cond<100;
    const pips=[0,1,2,3,4].map(i=>`<i class="block w-2.5 h-1.5 rounded-sm ${i<x.lv?'bg-cyan-300':'bg-slate-700'}"></i>`).join('');
    const label=(up?`${MODS[k].name}, nivel ${x.lv} de 5, estado ${x.cond} por ciento${hurt?', necesita reparación':''}`:`${MODS[k].name}, sin mejoras`)+'. Abrir ficha';
    return `<button type="button" data-slot="${k}" aria-label="${label}" class="flex items-center gap-2.5 pl-2.5 pr-1.5 py-1.5 min-h-[44px] rounded-lg border border-[#1f2a3d] bg-[#0f1729] hover:border-cyan-700 text-left">
      <span class="flex-1 min-w-0 text-sm truncate ${up?'text-slate-100':'text-slate-400'}">${MODS[k].name}</span>
      <span class="flex gap-0.5 shrink-0" aria-hidden="true">${pips}</span>
      ${up?`<span class="flex items-center gap-1.5 w-[86px] shrink-0" aria-hidden="true">
        <span class="flex-1 h-1.5 rounded-full bg-slate-700 overflow-hidden"><i class="block h-full rounded-full" style="width:${x.cond}%;background:${col}"></i></span>
        <span class="mono text-[11px] text-slate-400 w-5 text-right">${x.cond}</span>
      </span>`:`<span class="mono text-[11px] text-slate-400 w-[86px] shrink-0 text-right" aria-hidden="true">sin mejoras</span>`}
      <span class="w-7 h-7 shrink-0 grid place-items-center rounded-md ${hurt?condTone(x.cond):'text-slate-500'}" aria-hidden="true">${hurt?WRENCH:'<span class="mono text-sm">›</span>'}</span>
    </button>`;
  }).join('');
}
// Llave inglesa: marca en el esquema los módulos dañados y va en el botón de reparar.
const WRENCH='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>';
const condTone=(c)=>'border '+(c>=70?'border-emerald-700 bg-emerald-950/40 text-emerald-300':c>=35?'border-amber-600 bg-amber-950/40 text-amber-300':'border-red-700 bg-red-950/40 text-red-300');

/* ---------- ficha del módulo (#modSheet) ---------- */
// La abre cualquier fila del esquema. Aquí se repara (en casa o en misión: reparar
// no depende de dónde esté la nave) y desde aquí se va a mejorar al astillero.
let sheetMod=null;
export function openModSheet(k){
  sheetMod=k; paintModSheet();
  document.getElementById('modSheet').classList.remove('hidden');
  document.getElementById('msClose').focus();
}
function closeModSheet(){
  if(!sheetMod) return;
  const k=sheetMod; sheetMod=null;
  document.getElementById('modSheet').classList.add('hidden');
  document.querySelector(`#shipSystems [data-slot="${k}"]`)?.focus();
}
function paintModSheet(){
  const k=sheetMod; if(!k) return;
  const def=MODS[k], m=mod(k), up=m.lv>0, hurt=up&&m.cond<100, c=state.ship.contract, away=isAway(c);
  document.getElementById('msTitle').textContent=def.name;
  document.getElementById('msMeta').innerHTML=`
    <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${def.kind==='area'?AREA_COLORS[def.area]:'border-slate-600 text-slate-300'}">${def.kind==='area'?escapeHtml(areaName(def.area)):'GENERAL'}</span>
    <span class="mono text-[11px] ${m.lv>=5?'text-emerald-300':'text-slate-400'}">${'●'.repeat(m.lv)}${'○'.repeat(5-m.lv)} ${up?`nivel ${m.lv}`:'sin construir'}</span>`;

  let state_='';
  if(!up) state_=`<p class="mono text-[11px] text-slate-400 mt-2">Aún no está construido.</p>`;
  else{
    const q=repairQuote(k), miss=100-m.cond, rc=repairCost(k), ok=q.pts>0, after=m.cond+q.pts;
    state_=`
      <div class="flex items-center gap-2"><span class="sys-label">Estado</span>
        <span class="mono text-sm text-slate-200 ml-auto">${m.cond}%${hurt&&ok?` <span class="text-cyan-300">→ ${after}%</span>`:''}</span></div>
      <div class="flex h-2.5 mt-2 rounded-full bg-slate-800 overflow-hidden" role="progressbar" aria-label="Estado de ${def.name}" aria-valuenow="${m.cond}" aria-valuemin="0" aria-valuemax="100">
        <div class="h-full ${condBar(m.cond)}" style="width:${m.cond}%"></div>${hurt&&ok?`<div class="h-full bg-cyan-300/60" style="width:${q.pts}%"></div>`:''}
      </div>
      ${hurt?`<p class="mono text-[11px] text-slate-400 mt-2.5 leading-relaxed">El desgaste reduce su bonus. Faltan ${miss} puntos: ${rc} ¢ para dejarlo al 100%.${ok&&q.pts<miss?` <span class="text-amber-300">Con tu saldo llegas al ${after}%.</span>`:''}</p>
        <button type="button" data-ms-repair class="${btnCls(ok)} w-full mt-3 min-h-[48px] flex items-center justify-center gap-2" ${ok?'':'disabled'}>${WRENCH}<span>${!ok?`Reparar · ${rc} ¢`:q.pts<miss?`Reparar +${q.pts}% · ${q.mc} ¢`:`Reparar · ${q.mc} ¢`}</span></button>`
      :'<p class="mono text-[11px] text-emerald-300 mt-2.5">En perfecto estado.</p>'}`;
  }

  // Mejorar: solo en el astillero, que no está abierto lejos de casa.
  const closed=yardClosed(k);
  const yard=m.lv>=5?'<p class="mono text-[11px] text-emerald-300 mt-3 text-center">Nivel máximo</p>'
    :away?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">Para ${up?'mejorarlo':'construirlo'}, el astillero vuelve al terminar ${isJump(c)?'el salto':isRefit(c)?'el cambio de casco':'la misión'}.</p>`
    :!here().port?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">${escapeHtml(herePrep('En'))} no hay astillero: para ${up?'mejorarlo':'construirlo'}, hay que volver al Sistema Madre.</p>`
    :closed?`<p class="mono text-[11px] text-slate-400 mt-3 text-center">No se mejora ${escapeHtml(herePrep('en'))}.</p>`
    :`<button type="button" data-ms-yard class="w-full mt-3 min-h-[48px] rounded-lg bg-slate-800 border border-slate-700 hover:border-cyan-600 text-sm font-medium text-slate-100">${up?'Mejorar':'Construir'} en el astillero · ${fmtCost(modCost(k))} ›</button>`;

  const body=document.getElementById('msBody');
  body.innerHTML=`
    ${up?`<p class="mono text-xs text-cyan-200 mt-3">Ahora: ${effNow(k)}</p>`:''}
    <p class="mono text-[11px] text-slate-400 mt-1 leading-relaxed">${def.desc}${def.kind==='area'?' · opcional':''}</p>
    <div class="mt-4 rounded-xl border border-[#1f2a3d] bg-[#0b1322] p-3.5">${state_}</div>
    ${yard}`;
  body.querySelector('[data-ms-repair]:not([disabled])')?.addEventListener('click',()=>repairMod(k));
  body.querySelector('[data-ms-yard]')?.addEventListener('click',()=>{
    closeModSheet(); showHomeTab('yard',false);
    document.getElementById('mod-'+k)?.scrollIntoView({behavior:'smooth',block:'center'});
  });
}
// Lo que da el módulo ahora mismo, con su nivel y su desgaste.
function effNow(k){
  return {bridge:`${boardCap()} huecos en el tablón`,engines:`+${Math.round(ENGINE_PUSH*eff(k)*100)}% de avance en misión`,cargo:`+${Math.round(eff(k)*10)}% ¢ en misiones`,comms:`${fmtNum(baseSignal())} misiones/día`,
    quarters:`${berths()} literas`+(berthsUsable()<berths()?` · ${berths()-berthsUsable()} dañada${berths()-berthsUsable()>1?'s':''}`:''),
    spirit:`+${Math.round(XP_BONUS*eff(k)*100)}% de méritos`,social:`−${Math.round(WAGE_CUT*eff(k)*100)}% en los sueldos`,
    craft:`−${Math.round(YARD_CUT*eff(k)*100)}% en el astillero`,health:`+${Math.round(SELFHEAL*eff(k))} de estado al día`}[k];
}
export function init(){
  document.getElementById('msClose').onclick=closeModSheet;
  document.getElementById('modSheet').addEventListener('click',e=>{ if(e.target.id==='modSheet') closeModSheet(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModSheet(); });
}
// pestañas del Sistema Madre: se recuerda la última abierta
export const HOMEKEY='spaceship-commander:home';
export const HOME_TABS=['yard','market','missions','crew','dock'];   // dock: el Muelle, solo con los cascos (ui/dock-view.js)
export let homeTab=(()=>{ try{ const t=localStorage.getItem(HOMEKEY); return HOME_TABS.includes(t)?t:'yard'; }catch{ return 'yard'; } })();
export function showHomeTab(t,scroll=true){
  homeTab=t; try{ localStorage.setItem(HOMEKEY,t); }catch{}
  render();
  if(scroll) document.getElementById('homePanel').scrollIntoView({behavior:'smooth',block:'start'});
}
// Con espacios duros: «quedan 2 h» salta de línea entero, nunca deja la «h» sola abajo.
export function missionLeftTxt(c){
  const ms=Math.max(0,msLeft(c)), h=Math.ceil(ms/36e5), m=Math.max(1,Math.ceil(ms/6e4));
  const t=h>48?`quedan ${Math.round(h/24)} días`:m>=60?`quedan ${h} h`:`quedan ${m} min`;   // 59 min 30 s: «quedan 1 h», no «60 min»
  return t.replaceAll(' ','\u00a0');
}
// un material que no se compra ni se vende en este sistema
/* ---------- mercado: historial de precios ---------- */
// Días que enseña el gráfico; cada uno lo elige para sí (no va en la partida).
const MRANGEKEY='spaceship-commander:mrange', MRANGES=[7,14,30];
let mRange=14;
try{ const v=+localStorage.getItem(MRANGEKEY); if(MRANGES.includes(v)) mRange=v; }catch{}
const PRICE_TAG={low:['barato hoy','text-emerald-300 bg-emerald-950/60'],mid:['precio normal','text-slate-300 bg-slate-800'],high:['caro hoy','text-orange-300 bg-orange-950/60']};
// Línea de los precios con su área, la media discontinua, mín y máx marcados y hoy, más grande.
function sparkline(h,color){
  const W=300,H=64,P=6, min=Math.min(...h), max=Math.max(...h), avg=h.reduce((a,b)=>a+b,0)/h.length;
  const y=(v)=>(P+(max===min?0.5:(max-v)/(max-min))*(H-2*P)).toFixed(1), x=(i)=>(i*W/(h.length-1)).toFixed(1);
  const pts=h.map((v,i)=>x(i)+','+y(v)).join(' '), iMin=h.lastIndexOf(min), iMax=h.lastIndexOf(max);
  const dot=(i,v)=>`<circle cx="${x(i)}" cy="${y(v)}" r="2.5" fill="#0a0f1a" stroke="#94a3b8" stroke-width="1.25"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" aria-hidden="true" style="display:block;overflow:visible">
    <line x1="0" x2="${W}" y1="${y(avg)}" y2="${y(avg)}" stroke="#334155" stroke-dasharray="3 4"/>
    <polygon points="0,${H} ${pts} ${W},${H}" fill="${color}" fill-opacity="0.12"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>
    ${dot(iMin,min)}${dot(iMax,max)}
    <circle cx="${W}" cy="${y(h[h.length-1])}" r="4" fill="${color}" stroke="#0a0f1a" stroke-width="2"/></svg>`;
}
function paintMarketRange(){
  const g=document.getElementById('marketRange');
  g.innerHTML=MRANGES.map(d=>`<button type="button" data-days="${d}" aria-pressed="${d===mRange}" class="mono h-9 rounded-md text-xs ${d===mRange?'bg-cyan-700 text-white font-semibold':'text-slate-300 hover:text-white'}">${d} días</button>`).join('');
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ mRange=+b.dataset.days; try{ localStorage.setItem(MRANGEKEY,String(mRange)); }catch{} renderShip(); });
}

function offSale(k,w){
  const r=RES[k], el=document.createElement('div');
  el.className='rounded-xl border border-dashed border-slate-700 bg-slate-900/70 p-3';
  el.innerHTML=`
    <div class="flex items-center gap-2">
      <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${r.chip}">${r.sym} ${r.name}</span>
      <span class="mono text-[11px] text-slate-400 ml-auto">tienes ${w[k]}</span>
    </div>
    <div class="text-sm text-slate-400 mt-2">No se comercia ${herePrep('en')}</div>`;
  return el;
}
export const atTxt=(ms)=>{ const d=new Date(ms); return `${fDate(todayStr(d))}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
export const missionEndTxt=(c)=>'hasta '+atTxt(c.endsAt);
// Misiones sin plazo con tamaño: «media · sin plazo»
const openTag=(o)=>o.group?'en grupo · sin plazo':(SIZES[o.size]?SIZES[o.size].name.toLowerCase()+' · ':'')+'sin plazo';
// Amenaza y escudo (fase B): el próximo impacto se conoce antes, para decidir cuándo usar el escudo.
// Llega a mitad de cada tramo (core/strikes.js): se dice cuántos puntos de barra faltan.
const impTxt=(n)=>`${n} ${n===1?'impacto':'impactos'}`;
function threatBox(c){
  const T=THREATS[c.threat]; if(!T||!c.shield) return '';
  const sh=c.shield, ready=shieldReady(c), next=nextStrike(c), heavy=!!c.heavy&&!!next;
  const dmg=Math.round(hitOf(c)*(1-perk('engineer')));
  const stTxt=sh.armed?'<span class="text-cyan-300">Escudo activo: bloqueará el próximo impacto</span>'
    :ready?'Escudo listo':`Escudo recargando: listo dentro de ${impTxt(sh.wait)}`;
  const btn=sh.armed?'<button data-shield class="ml-auto text-sm px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:border-slate-500 text-slate-300">Desactivar</button>'
    :`<button data-shield class="${btnCls(ready&&!!next)} ml-auto" ${ready&&next?'':'disabled'}>Activar escudo</button>`;
  const nextTxt=!next?'Ya no quedan impactos en esta misión'
    :`Próximo impacto: a mitad del tramo ${next.k+1} de ${next.n}, dentro de ${fmtEf(next.left)} ${next.left===1?'punto':'puntos'}${c.group?' de la barra de la alianza':''} · ${heavy?'FUERTE':'normal'} · −${dmg} % a un módulo`;
  return `<div class="rounded-lg border ${heavy&&!sh.armed?'border-red-800':'border-slate-700'} p-3 mt-4">
      <div class="flex flex-wrap items-center gap-2">
        <span class="sys-label">Amenaza</span><span class="font-semibold text-sm">${T.name}</span>
        <span class="mono text-[11px] text-slate-400 ml-auto">${impTxt(c.hits)} · ${c.blocked} ${c.blocked===1?'bloqueado':'bloqueados'}</span>
      </div>
      <div class="mono text-[11px] mt-1.5 ${heavy?'text-red-300':'text-slate-300'}">${nextTxt}</div>
      <div class="flex flex-wrap items-center gap-2 mt-2">
        <span class="text-sm text-slate-400">${stTxt}</span>${btn}
      </div>
      <div class="mono text-[11px] text-slate-500 mt-1.5">Un impacto a mitad de cada tramo${c.group?', con lo que avancéis entre todos':''}. El escudo bloquea uno y después deja pasar ${shieldGap(c)} antes de poder usarlo otra vez.</div>
    </div>`;
}
// Rasgos (fase C): chip con el nombre y lo que hace. En la misión en curso, Ventana de
// lanzamiento avisa si lo próximo de hoy aún cuenta doble.
const TRAIT_CHIP={good:'border-emerald-600 text-emerald-300',mid:'border-slate-600 text-slate-300',bad:'border-red-600 text-red-300',story:'border-violet-600 text-violet-300'};
// Lo que dice un rasgo en la misión en curso: Ventana de lanzamiento, si lo próximo de hoy aún
// cuenta doble; Contra reloj, cuánto cuenta hoy y mañana; Veta rica, cuánto falta para el próximo material.
function liveTrait(c,t){
  if(t==='window') return c.daily?.[todayStr()]>0?' · ya usada hoy':` · <span class="text-emerald-300">lo próximo de hoy cuenta ×${WINDOW_MULT}</span>`;
  if(t==='rush'){ const a=rushMult(c), b=rushMult(c,addDays(todayStr(),1)), x=(v)=>String(v).replace('.',','); return ` · <span class="${a>=1?'text-emerald-300':'text-amber-300'}">hoy cuenta ×${x(a)}</span>${b<a?` · mañana ×${x(b)}`:''}`; }
  if(t==='vein'){ const left=Math.round((((c.vein||0)+1)*VEIN_PTS-(+c.progress||0))*100)/100; return ` · próximo material en ${fmtEf(Math.max(0,left))} ${left===1?'punto':'puntos'}`; }
  return '';
}
function traitList(o,live=false){
  const ts=(o.traits||[]).filter(k=>TRAITS[k]); if(!ts.length) return '';
  return `<div class="flex flex-col gap-1 mt-2">${ts.map(k=>{ const T=TRAITS[k];
    const now=live?liveTrait(o,T.as||k):'';
    const off=live&&suppressed(o,k);   // Moral alta (fase E)
    return `<div class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="mono text-[11px] px-1.5 py-0.5 rounded border ${TRAIT_CHIP[T.kind]}${off?' line-through opacity-60':''}">${T.name.toUpperCase()}</span><span class="mono text-[11px] text-slate-400">${off?`<span class="line-through">${T.desc}</span> · <span class="text-cyan-300">anulado hasta llevar ${fmtEf(o.suppress.until)} puntos</span>`:T.desc+now}</span></div>`; }).join('')}</div>`;
}
// Una carta del punto de ruta: cuánto mide el tramo, lo que da o cuesta respecto a Directo (lo
// que acorta suma al avance; lo que alarga es más por hacer) y en cuánto queda la misión, y aparte
// lo que hace al completarse.
function legCard(c,k){
  const L=LEG_KINDS[k], l=c.route.legs[c.route.at];
  const {len,gain}=legPlan(l,k), d=Math.round((len-legLenOf(l,'direct'))*2)/2, total=Math.round((c.quota-l.len+len)*2)/2;
  const diff=gain?` · <span class="text-emerald-300">+${fmtEf(gain)} de avance</span>`:d>0?` · <span class="text-amber-300">${fmtEf(d)} más por hacer</span>`:'';
  return `<button data-leg="${k}" class="text-left rounded-lg border border-slate-700 hover:border-cyan-400 bg-slate-900 p-2">
    <div class="font-semibold text-sm">${L.name}${k==='direct'?' <span class="mono text-[11px] font-normal text-slate-400">· si no eliges</span>':''}</div>
    <div class="mono text-[11px] text-slate-300 mt-0.5">Tramo de ${fmtEf(len)} puntos${diff} · misión de ${fmtEf(total)}</div>
    <div class="text-[13px] text-slate-400 mt-0.5">${!c.shield&&L.calm||L.desc}</div></button>`;
}
// Rutas por etapas (fase D): la tira de tramos y, en un punto de ruta, las cartas del siguiente.
function routeBox(c){
  const r=c.route; if(!r) return '';
  const n=r.legs.length, compact=n>4;
  const strip=r.legs.map((l,i)=>{
    const cls=l.done?'border-emerald-800 text-emerald-300':i===r.at?'border-cyan-600 text-cyan-200':'border-slate-700 text-slate-400';
    // El tramo que se está eligiendo no repite nombre ni puntos: eso está en las cartas de abajo.
    const choosing=r.pick&&i===r.at;
    const name=choosing?'Por elegir ↓':l.kind?legName(l.kind):'Por decidir';
    // Con más de 4 tramos (la larga tiene 6) no caben los nombres en un móvil: solo número y
    // puntos, y el tramo en curso se cuenta en la línea de debajo.
    if(compact) return `<div class="flex-1 min-w-0 rounded border ${choosing?'border-amber-600 text-amber-300':cls} px-1 py-1 text-center" title="${i+1}. ${name} · ${fmtEf(l.len)} pts"><div class="mono text-[11px] truncate">${l.done?'✓':''}${i+1}</div><div class="mono text-[11px] text-slate-400">${choosing?'?':fmtEf(l.len)}</div></div>`;
    return `<div class="flex-1 min-w-0 rounded border ${choosing?'border-amber-600 text-amber-300':cls} px-1.5 py-1"><div class="mono text-[11px] truncate">${l.done?'✓ ':''}${i+1}. ${name}</div><div class="mono text-[11px] text-slate-400">${choosing?'elige abajo':`${fmtEf(l.len)} pts`}</div></div>`;
  }).join('');
  const cur=r.legs[r.at];
  const curLine=compact?`<div class="mono text-[11px] text-slate-400 mt-1">Tramo ${r.at+1} de ${n}: ${r.pick?'<span class="text-amber-300">por elegir ↓</span>':`${cur.kind?legName(cur.kind):'Por decidir'} · ${fmtEf(cur.len)} pts`}</div>`:'';
  const cards=r.pick?`<div class="rounded-lg border border-amber-600 p-3 mt-3">
      <div class="sys-label">Punto de ruta</div>
      <div class="text-sm text-slate-300 mt-1">Elige cómo será el tramo ${r.at+1} de ${n}. Lo que hagas mientras tanto ya cuenta; si no eliges, irá directo. Toca dos veces para confirmar.</div>
      <div class="mono text-[11px] text-slate-400 mt-1">Los puntos son de esfuerzo, lo que llena la barra: 1 punto = 1 tarea normal (fácil 0,5 · difícil 2).</div>
      <div class="grid sm:grid-cols-3 gap-2 mt-2">${r.pick.map(k=>legCard(c,k)).join('')}</div>
    </div>`:'';
  return `<div class="sys-label mt-3 mb-1">Ruta · ${n} tramos</div><div class="flex gap-1" aria-label="Ruta de la misión">${strip}</div>${curLine}${cards}${eventBox(c)}`;
}
// Evento del punto de ruta (fase D2): el texto y una opción por botón. No se dice qué hace cada
// una; las de rol sin nadie que las haga salen apagadas, y las de suerte, con su probabilidad.
const eventBox=(c)=>choiceBox(pendingEvent(c),eventOpts(c),'event','Señal en el punto de ruta','Si el tramo termina sin respuesta, la señal se pierde.');
// Señal del capítulo (core/beats.js): igual, pero sin tramos.
const beatBox=(c)=>choiceBox(pendingBeat(c),beatOpts(c),'beat','Señal en el capítulo',`Cada uno elige para su nave. Si el capítulo termina sin respuesta, la señal se pierde.`);
function choiceBox(e,opts,kind,label,note){
  if(!e) return '';
  return `<div class="rounded-lg border border-violet-600 p-3 mt-3">
    <div class="sys-label">${label}</div>
    <div class="font-semibold text-sm mt-1">${e.title}</div>
    <div class="text-sm text-slate-300 mt-1">${e.text}</div>
    <div class="mono text-[11px] text-slate-400 mt-1">${note}</div>
    <div class="flex flex-col gap-2 mt-2">${opts.map(o=>`<button data-${kind}="${o.i}" class="text-left rounded-lg border ${o.ok?'border-slate-700 hover:border-violet-400 text-slate-100':'border-slate-800 text-slate-500 cursor-not-allowed'} bg-slate-900 p-2" ${o.ok?'':'disabled'}>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="text-sm">${o.label}</span>${o.role?`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-slate-600 text-slate-300">${ROLES[o.role].code}</span>`:''}${o.p!=null?`<span class="mono text-[11px] text-slate-400">${Math.round(o.p*100)} %</span>`:''}</div>
      ${o.why?`<div class="mono text-[11px] text-slate-500 mt-0.5">${o.why}</div>`:''}</button>`).join('')}</div>
  </div>`;
}
// Recalcular rumbo: el tramo en curso y un botón por cada tipo al que puede pasar, con lo que deja.
const relegTxt=(c)=>{ const r=c.route, l=r.legs[r.at]; return `Tramo ${r.at+1}: ${legName(l.kind)}, ${fmtEf(l.len)} puntos. Cámbialo por:`; };
function relegBtn(c,o){
  const l=c.route.legs[c.route.at];
  const what=o.gain?`+${fmtEf(o.gain)} de avance${c.shield?' · el próximo impacto será fuerte':''}`:`el tramo pasa de ${fmtEf(l.len)} a ${fmtEf(o.len)} puntos`;
  return `<button data-ability="navigator" data-opt="${o.kind}" class="text-left rounded-lg border border-slate-700 hover:border-cyan-400 bg-slate-900 px-2 py-1.5 text-sm">${LEG_KINDS[o.kind].name} <span class="mono text-[11px] text-slate-400">· ${what}</span></button>`;
}
// Anticipo: lo que adelanta y lo que se descontará, antes de usarlo.
const advanceTxt=(c)=>{ const q=advanceQuote(c); return `Te adelantan ${q.mc} ¢ · al cobrar se descuentan ${q.due} ¢`; };
// Habilidades de la tripulación (fase E): una tarjeta por rol a bordo. Las apagadas y las ya
// gastadas en esta misión, más tenues.
function abilityBox(c){
  const list=abilitiesFor(c); if(!list.length) return '';
  const cards=list.map(a=>{
    const A=ABILITIES[a.role], ready=a.state==='ready';
    const st=ready?'<span class="text-emerald-300">Lista</span>':a.state==='cooldown'?`Recargando · faltan ${fmtEf(a.left)} ${a.left===1?'punto':'puntos'} de avance`:a.state==='used'?'Usada en esta misión':escapeHtml(a.why);
    const bad=ready&&a.role==='instructor'?badTraits(c):[], rel=ready&&a.role==='navigator'?relegOpts(c):[];
    const btns=!ready?'':rel.length?'':bad.length>1?bad.map(k=>`<button data-ability="${a.role}" data-opt="${k}" class="${btnCls(true)} px-3">Anular ${TRAITS[k].name}</button>`).join('')
      :`<button data-ability="${a.role}" class="${btnCls(true)} px-3">Usar</button>`;
    return `<div class="rounded-lg border ${ready?'border-cyan-800':'border-slate-700'} bg-slate-900/70 p-2.5${a.state==='off'||a.state==='used'?' opacity-60':''}">
      <div class="flex flex-wrap items-center gap-x-2"><span class="mono text-[11px] font-bold text-cyan-300">${ROLES[a.role].code}</span><span class="font-semibold text-sm">${A.name}</span><span class="mono text-[11px] text-slate-400 ml-auto">${A.once?'1 por misión':`recarga ${cooldownPts(a.m)} puntos`}</span></div>
      <div class="mono text-[11px] text-slate-400 mt-0.5">${escapeHtml(a.m.name)} · ${CREW_LV[a.m.lv-1].name}</div>
      <div class="text-sm text-slate-300 mt-1">${a.role==='trader'&&ready?advanceTxt(c):rel.length?relegTxt(c):A.desc}</div>
      <div class="flex flex-wrap items-center gap-2 mt-2"><span class="mono text-[11px] text-slate-400">${st}</span><span class="ml-auto flex flex-wrap gap-1.5">${btns}</span></div>
      ${rel.length?`<div class="flex flex-col gap-1.5 mt-2">${rel.map(o=>relegBtn(c,o)).join('')}</div>`:''}
    </div>`; }).join('');
  return `<div class="mt-4"><div class="sys-label mb-2">Tripulación en misión</div>
    <div class="grid sm:grid-cols-2 gap-2">${cards}</div>
    <div class="mono text-[11px] text-slate-500 mt-1.5">Cada uso da +${ABILITY_XP} XP a quien la usa. El nivel acorta la recarga.</div></div>`;
}
export const shortLeft=(c)=>{ const ms=Math.max(0,msLeft(c)), h=Math.ceil(ms/36e5); return h>48?`${Math.round(h/24)}d`:ms>=36e5?`${h}h`:'<1h'; };
export const leftTone=(c)=>msLeft(c)<864e5?'text-amber-300':'text-slate-400';
// Lo que dice la línea de estado y el chip de la cabecera: el salto no tiene puntos.
export const jumpTxt=(c)=>'Salto '+sysPrep(sysOf(c.to),'a');
// El «·» va pegado a lo de antes: si la línea se parte, queda al final y no abre la siguiente.
export const statusTxt=(c)=>(isJump(c)?`▶ ${jumpTxt(c)} · ${missionLeftTxt(c)}`:isRefit(c)?`▶ ${refitStatus(c)} · ${missionLeftTxt(c)}`:`▶ En misión · ${fmtEf(missionTotal(c))}/${c.quota} · ${hasDeadline(c)?missionLeftTxt(c):isGroup(c)?'en grupo':'sin plazo'}`).replaceAll(' · ','\u00a0· ');
const chipTxt=(c)=>isJump(c)?jumpTxt(c):isRefit(c)?refitChip(c):`${c.topic} ${fmtEf(missionTotal(c))}/${c.quota}`;
// repinta cada minuto el tiempo que queda, sin volver a pintar toda la pantalla
export function paintMissionLeft(){
  const c=state.ship.contract; if(!hasDeadline(c)) return;
  for(const el of document.querySelectorAll('[data-mission-left]')){
    const k=el.dataset.missionLeft;
    el.textContent=k==='chip'?shortLeft(c):k==='status'?statusTxt(c):`${missionLeftTxt(c)} · ${missionEndTxt(c)}`;
    if(k==='panel') el.className=`mono text-[11px] ${leftTone(c)}`;
  }
  // en el muelle orbital, el anillo avanza con el reloj (solo se repinta si ha cambiado)
  if(isRefit(c)&&uiMode==='ship') paintShipArt();
}
function paintShipArt(){
  const art=shipArt();
  if(art!==lastShipArt){ document.getElementById('shipArt').innerHTML=art; lastShipArt=art; }
}
// El salto: sin cuota ni recompensa, con barra de tiempo y sin botón de abandonar.
function renderJump(c,el){
  const pct=Math.min(100,Math.max(0,Math.round((Date.now()-c.acceptedAt)/(c.endsAt-c.acceptedAt)*100)));
  el.innerHTML=`
    <div class="sys-label">Situación táctica</div>
    <h2 class="text-lg font-bold mt-1">Salto</h2>
    <div class="flex flex-wrap items-center gap-2 mt-1">
      <h3 class="font-semibold text-violet-200">Rumbo ${escapeHtml(sysPrep(sysOf(c.to),'a'))}</h3>
      <span data-mission-left="panel" class="mono text-[11px] ${leftTone(c)}">${missionLeftTxt(c)} · ${missionEndTxt(c)}</span>
    </div>
    <div class="flex items-center gap-2 mt-3">
      <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Progreso del salto" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-violet-400 rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-sm text-violet-200">${pct}%</span>
    </div>
    <p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-4">Durante el salto no hay tablón, mercado ni astillero, y el salto no se puede interrumpir. Las tareas y los hábitos pagan como siempre${crewUnlocked()?', y la tripulación sigue cobrando su sueldo':''}. Para reparar, toca un módulo en el esquema de la nave.</p>`;
}
export function renderMission(c){
  if(isJump(c)){ renderJump(c,document.getElementById('homeMission')); return; }
  if(isRefit(c)){ renderRefit(c,document.getElementById('homeMission')); return; }
  const w=state.wallet, total=missionTotal(c), pct=Math.min(100,Math.round(total/c.quota*100)), ch=c.story&&MISSION_BY_ID[c.mid];
  const el=document.getElementById('homeMission');
  el.innerHTML=`
    <div class="sys-label">Situación táctica</div>
    <h2 class="text-lg font-bold mt-1">En misión</h2>
    <div class="flex flex-wrap items-center gap-2 mt-1">
      ${ch?`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${ch.chapter}${isGroup(c)?' · EN GRUPO':''}</span>`:''}
      <h3 class="font-semibold text-cyan-100">${ch?escapeHtml(ch.title):c.topic}</h3>${diffChip(c.diff)}
      ${hasDeadline(c)?`<span data-mission-left="panel" class="mono text-[11px] ${leftTone(c)}">${missionLeftTxt(c)} · ${missionEndTxt(c)}</span>`:`<span class="mono text-[11px] text-slate-400">${openTag(c)}</span>`}
    </div>
    <div class="text-slate-200 mt-1">${c.flavor}</div>
    <div class="flex items-center gap-2 mt-3">
      ${THREATS[c.threat]?`<span class="mono text-[11px] text-slate-400">${THREATS[c.threat].bar}</span>`:''}
      <div class="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="${THREATS[c.threat]?.bar||'Progreso de la misión'}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full bg-cyan-400 rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-sm text-cyan-200">${fmtEf(total)}/${c.quota}</span>
    </div>
    ${groupBox(c)}
    ${c.boost?'<div class="mono text-[11px] text-cyan-300 mt-1">Doble turno: lo próximo que completes cuenta ×2 para la misión</div>':''}
    ${c.advance?`<div class="mono text-[11px] text-amber-300 mt-1">Anticipo cobrado: al terminar se descuentan ${c.advance.due} ¢</div>`:''}
    ${routeBox(c)}
    ${beatBox(c)}
    ${traitList(c,true)}
    <div class="mono text-[11px] text-slate-400 mt-1.5">${(t=>t?t+'recompensa':'Recompensa')([c.route?.pick?'':'Puntos de esfuerzo: fácil 0,5 · normal 1 · difícil 2 · de 10 en 10 al día valen un 20 % menos',c.size&&eff('engines')>0?`<span class="text-cyan-300">+${Math.round(ENGINE_PUSH*eff('engines')*100)} % de avance por Motores</span>`:''].filter(Boolean).map(t=>t+' · ').join(''))} <span class="text-amber-300">${rewardText({mc:Math.floor(c.reward.mc*cargoMult()*specMult(c)),mats:c.reward.mats})}${c.advance?` · −${c.advance.due} ¢ de anticipo`:''}</span>${specFits(c)?` <span class="text-cyan-300">+${SPEC_PCT} % ¢ por ${escapeHtml(HULLS[state.ship.hull].the)}</span>`:''} · ${hasDeadline(c)?'si expira, cobro parcial':'sin plazo: termina al reunir la cuota'}</div>
    ${threatBox(c)}
    ${abilityBox(c)}
    <p class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 mt-4">Estás fuera ${herePrep('de')}: misiones, ${crewUnlocked()?'tripulantes, ':''}mercado y astillero vuelven a estar disponibles al terminar la misión. ${crewUnlocked()?'La tripulación sigue a bordo y cobra su sueldo cada semana, y el':'El'} tablón sigue recibiendo transmisiones. Para reparar, toca un módulo en el esquema de la nave.
      <span class="block mono text-[11px] text-slate-300 mt-2">${boardLine()}</span></p>
    <div class="flex mt-5"><button data-act="abandon" class="ml-auto text-sm px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-red-500 text-slate-300">Abandonar misión</button></div>`;
  const shb=el.querySelector('[data-shield]'); if(shb&&!shb.disabled) shb.onclick=toggleShield;
  el.querySelectorAll('[data-leg]').forEach(bt=>wireConfirm(bt,'Toca otra vez para confirmar',()=>chooseLeg(bt.dataset.leg),['ring-2','ring-amber-400'],true));
  el.querySelectorAll('[data-event]').forEach(bt=>{ if(!bt.disabled) wireConfirm(bt,'¿Seguro? Toca otra vez',()=>chooseEvent(+bt.dataset.event),['ring-2','ring-violet-400']); });
  el.querySelectorAll('[data-beat]').forEach(bt=>{ if(!bt.disabled) wireConfirm(bt,'¿Seguro? Toca otra vez',()=>chooseBeat(+bt.dataset.beat),['ring-2','ring-violet-400']); });
  el.querySelectorAll('[data-ability]').forEach(bt=>wireConfirm(bt,'¿Usar? Toca otra vez',()=>useCrewAbility(bt.dataset.ability,bt.dataset.opt),['ring-2','ring-amber-400']));
  const adv=c.advance?` · devuelves ${c.advance.due} ¢ del anticipo${state.wallet.mc<c.advance.due?', deuda y mala reputación':''}`:'';
  wireAbandon(el.querySelector('[data-act="abandon"]'),(isGroup(c)?'¿Seguro? Sin pago · lo tuyo sigue contando':'¿Seguro? Sin pago')+adv);
}
// Capítulo en grupo: lo que lleva cada uno (de la última foto de la alianza; lo tuyo, de tu partida).
function groupBox(c){
  if(!isGroup(c)) return '';
  const crew=c.crew?.length?c.crew:[{name:'Tú',points:0,left:false,me:true}];
  return `<ul class="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1">${crew.map(m=>`<li class="flex items-center gap-2 mono text-[11px] ${m.left?'text-slate-500':'text-slate-300'}"><span class="truncate">${escapeHtml(m.name)}${m.me?' (tú)':''}</span><span class="ml-auto">${fmtEf(m.me?c.progress:m.points)}${m.left?' · abandonó':''}</span></li>`).join('')}</ul>
    <div class="mono text-[11px] text-slate-400 mt-1">${missionTotal(c)>=c.quota?'Cuota reunida: esperando a que la alianza lo confirme.':`Una sola barra para todos: ${perHead(c)} puntos por cada uno${isFinale(here().id,c.chapter)?' (capítulo final)':''}. Termina para todos a la vez.`}</div>`;
}
// Un botón que pide un segundo toque en 3 s: «Abandonar misión», las habilidades de la tripulación,
// las opciones de un evento y las cartas de un punto de ruta. Guarda el contenido (puede llevar etiquetas) para devolverlo.
// Con `keep`, el contenido se queda y el aviso se añade debajo (las cartas de ruta, para no perder sus datos).
// Solo un botón espera confirmación a la vez: tocar otro devuelve el anterior a su estado normal,
// y volver a él pide otra vez los dos toques.
let armed=null;   // {bt, reset} del botón que espera el segundo toque
function wireConfirm(bt,sure,fn,cls,keep=false){
  const label=bt.innerHTML;
  let timer=0;
  const reset=()=>{ clearTimeout(timer); if(armed?.bt===bt) armed=null;
    if(bt.isConnected&&bt.dataset.sure){ delete bt.dataset.sure; bt.innerHTML=label; bt.classList.remove(...cls); } };
  bt.onclick=()=>{ if(bt.dataset.sure){ reset(); fn(); return; }
    if(armed&&armed.bt!==bt) armed.reset();
    bt.dataset.sure='1'; bt.classList.add(...cls); armed={bt,reset};
    if(keep) bt.insertAdjacentHTML('beforeend',`<div class="text-sm font-semibold text-amber-300 mt-1.5">${sure}</div>`); else bt.textContent=sure;
    timer=setTimeout(reset,3000); };
}
const wireAbandon=(ab,sure)=>wireConfirm(ab,sure,abandonContract,['text-red-300','border-red-700']);

export const diffChip=(d)=>{ const D=DIFFS[d]||DIFFS.normal; return `<span class="mono text-[11px] px-1.5 py-0.5 rounded border ${D.chip}">${D.name.toUpperCase()}</span>`; };
export const fmtNum=(v)=>String(Math.round(v*10)/10).replace('.',',');
export const dayDiff=(s)=>Math.round((dayParse(s)-dayParse(todayStr()))/864e5);
export const expiryTxt=(o)=>{ const l=dayDiff(o.expiresOn); return l<=0?'caduca hoy':l===1?'caduca mañana':`caduca en ${l} días`; };
export const repLeftTxt=()=>{ const l=dayDiff(state.ship.board.repUntil)+1; return l<=1?'último día':`${l} días`; };
export function signalEta(){ const h=(1-state.ship.board.signal)/signalRate(todayStr())*24; return h<1?'menos de 1 h':`~${Math.ceil(h)} h`; }
// línea de solo lectura del tablón para la vista de misión
export function boardLine(){
  const b=state.ship.board, hoy=b.offers.filter(o=>o.expiresOn<=todayStr()).length;
  return `Tablón: ${slotsUsed(b)}/${boardCap()}${hoy?` · ${hoy} ${hoy===1?'caduca':'caducan'} hoy`:''} · señal ${Math.floor(b.signal*100)}%${repDamaged()?` · reputación dañada (${repLeftTxt()})`:''}${advanceDebt()?` · deuda de ${advanceDebt()} ¢`:''}`;
}
// barra de señal y barrido (se repinta sola cada minuto)
export function paintSignal(){
  const el=document.getElementById('signalBox');
  // No se borra el marcado: esta función también corre sola desde el
  // temporizador de cada minuto, y un id ausente reventaría cada 60 s.
  if(!missionsUnlocked()){ el.innerHTML=`<p class="mono text-[11px] text-slate-400 text-center py-1">${missionHint()}</p>`; return; }
  const b=state.ship.board, cap=boardCap(), full=slotsUsed(b)>=cap, pct=Math.floor(b.signal*100), cost=sweepCost(), ok=!full&&state.wallet.mc>=cost, rep=repDamaged();
  const debt=advanceDebt(), payable=Math.min(debt,state.wallet.mc);
  el.innerHTML=`
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span class="sys-label">Señal</span>
      <span class="mono text-[11px] text-slate-300">Tablón ${slotsUsed(b)}/${cap}</span>
      <span class="mono text-[11px] ${full?'text-amber-300':'text-slate-400'} ml-auto">${full?'Tablón lleno · descarta o acepta una misión':`Próxima transmisión en ${signalEta()}`}</span>
    </div>
    <div class="flex items-center gap-2 mt-2">
      <div class="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden" role="progressbar" aria-label="Señal hasta la próxima transmisión" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="h-full ${rep?'bg-amber-400':'bg-cyan-400'} rounded-full transition-all" style="width:${pct}%"></div></div>
      <span class="mono text-[11px] text-slate-300 w-9 text-right">${pct}%</span>
    </div>
    ${rep?`<p class="mono text-[11px] text-amber-300 mt-2">Reputación dañada · ${repLeftTxt()}: la señal llega a la mitad.</p>`:''}
    ${debt?`<div class="flex flex-wrap items-center gap-2 mt-2 rounded-lg border border-red-800 bg-red-950/30 p-2">
      <span class="mono text-[11px] text-red-300 flex-1 min-w-[10rem]">Deuda del anticipo: ${debt} ¢. Hasta saldarla no puedes aceptar misiones.</span>
      <button id="btnDebt" class="${btnCls(payable>0)} px-3" ${payable>0?'':'disabled'}>${payable>=debt?`Saldar · ${debt} ¢`:payable>0?`Pagar ${payable} ¢`:'Sin ¢'}</button></div>`:''}
    <div class="flex flex-wrap items-center gap-2 mt-2.5">
      <span class="mono text-[11px] text-slate-400 flex-1 min-w-[10rem]">${fmtNum(signalRate(todayStr()))} misiones al día · el barrido adelanta la próxima pagando lo que le falta a la barra</span>
      <button id="btnSweep" class="${btnCls(ok)} px-3" ${ok?'':'disabled'}>${full?'Tablón lleno':`⌁ Barrido de señal · ${cost} ¢`}</button>
    </div>`;
  if(ok) document.getElementById('btnSweep').onclick=sweep;
  if(debt&&payable>0) document.getElementById('btnDebt').onclick=payDebtNow;
}

export let lastShipArt='', shipArtRO=null;
export function renderShip(){
  const sh=state.ship, c=sh.contract, w=state.wallet;
  // El saldo y la misión solo se enseñan en la nave: fuera, la cabecera queda limpia.
  const chipEl=document.getElementById('shipChip');
  chipEl.style.display=uiMode==='ship'?'':'none';
  chipEl.innerHTML=`¢ ${w.mc}${c?`<span class="hidden sm:inline text-cyan-300"> · ${escapeHtml(chipTxt(c))} · ${hasDeadline(c)?`<span data-mission-left="chip">${shortLeft(c)}</span>`:'sin plazo'}</span>`:''}`;
  if(uiMode!=='ship') return;

  // Cada material con su barra (core/material.js): 5 segmentos de 0,2.
  const bar=(k)=>{ const f=sh.fill?.[k]||0, n=Math.floor(f*5+1e-9); return ` <span class="tracking-tighter" title="Barra de ${RES[k].name}: ${f.toLocaleString('es-ES',{maximumFractionDigits:2})}/1" aria-label="barra ${Math.round(f*100)} %">${'▰'.repeat(n)}<span class="text-slate-600">${'▱'.repeat(5-n)}</span></span>`; };
  document.getElementById('walletBar').innerHTML=Object.entries(RES).map(([k,r])=>`<span class="mono text-xs px-2 py-1 rounded border ${r.chip}">${r.sym} ${w[k]} <span class="text-slate-400">${r.name}</span>${k==='mc'?'':bar(k)}</span>`).join('');
  renderReactor();

  const titleEl=document.getElementById('shipTitle'); titleEl.textContent=sh.name||SHIP_NAME_DEFAULT; titleEl.title=titleEl.textContent;

  renderRank();
  renderCrew();

  // estado: en el Sistema Madre o en misión
  const ss=document.getElementById('shipStatus');
  const away=isAway(c);
  ss.className='ml-auto mono text-[11px] px-2 py-1 rounded-md border '+(away?'border-cyan-600 text-cyan-200 bg-cyan-950/40 hover:border-cyan-400':'border-emerald-700 text-emerald-300 bg-emerald-950/30 hover:border-emerald-500');
  ss.textContent=away?statusTxt(c):'⌂ '+herePrep('En');
  if(away&&hasDeadline(c)) ss.dataset.missionLeft='status'; else delete ss.dataset.missionLeft;
  ss.onclick=()=>document.getElementById('homePanel').scrollIntoView({behavior:'smooth',block:'start'});

  // esquema: tocar un módulo abre su ficha (reparar y, en casa, ir a mejorarlo)
  const tot=Object.values(sh.modules).reduce((a,m)=>a+m.lv,0);
  document.getElementById('shipLevel').textContent=`Nv. total ${tot}/${SHIP_LV_MAX}`;
  // Solo se repinta si cambia: rehacerla en cada render reiniciaría las estrellas.
  paintShipArt();
  if(!shipArtRO){
    // En sm+ el recuadro es más alto que ancho y el dibujo (slice) recorta los
    // lados: el planeta se corre lo recortado para seguir asomando igual.
    shipArtRO=new ResizeObserver(([e])=>{ const {width:w,height:h}=e.contentRect;
      e.target.style.setProperty('--planet-x',(h>w&&w>0?(150-150*w/h).toFixed(1):0)+'px'); });
    shipArtRO.observe(document.getElementById('shipArt'));
  }
  const sc=document.getElementById('shipSystems'); sc.innerHTML=shipSystems();
  sc.querySelectorAll('[data-slot]').forEach(g=>g.onclick=()=>openModSheet(g.dataset.slot));
  paintModSheet();   // la ficha abierta sigue al día: tras reparar, al zarpar o al volver

  // el sistema o la misión en curso
  const sys=here();
  document.getElementById('homeTitle').textContent='En '+sys.name;
  document.getElementById('homeTabs').setAttribute('aria-label',sys.name);
  document.querySelectorAll('[data-sys]').forEach(e=>{ e.textContent=sys.art+sys.name; });
  document.getElementById('homeDock').classList.toggle('hidden',away);
  document.getElementById('homeMission').classList.toggle('hidden',!away);
  if(away) renderMission(c);
  // el Muelle: una pestaña más, solo en el Sistema Madre y con los cascos encendidos
  const dock=dockOn(), tabs=document.getElementById('homeTabs');
  if(homeTab==='dock'&&!dock) homeTab='yard';
  tabs.classList.toggle('grid-cols-2',!dock); tabs.classList.toggle('grid-cols-3',dock);
  tabs.querySelector('[data-tab="dock"]').classList.toggle('hidden',!dock);
  if(dock&&!away) renderDock();
  paintDockSheet();
  // Sin muelles (Aquerón): solo el tablón, sin pestañas, y una nota que lo explica.
  // No se recuerda: al volver a puerto sigue la pestaña de antes.
  const tab=sys.port?homeTab:'missions';
  tabs.classList.toggle('hidden',!sys.port);
  document.getElementById('homeNote').classList.toggle('hidden',sys.port);
  document.querySelectorAll('#homeTabs [data-tab]').forEach(t=>{ const on=t.dataset.tab===tab; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1; t.onclick=()=>showHomeTab(t.dataset.tab,false); });
  document.querySelectorAll('#homeDock [data-pane]').forEach(p=>p.classList.toggle('hidden',p.dataset.pane!==tab));

  // misiones
  const b=sh.board;
  paintSignal();
  const ol=document.getElementById('offerList'); ol.innerHTML='';
  const offers=missionsUnlocked()?b.offers:[];   // bloqueado: la pista ya está en #signalBox
  const debt=advanceDebt();                       // con deuda del Anticipo no se acepta nada (el aviso, en #signalBox)
  const nc=missionsUnlocked()&&nextChapter();     // la historia ya no llega al tablón: se propone en la alianza
  if(nc){
    const el=document.createElement('div');
    el.className='rounded-xl border border-violet-800 bg-violet-950/20 p-3 sm:col-span-2';
    el.innerHTML=`<div class="flex flex-wrap items-center gap-2"><span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${nc.chapter}</span>${isFinale(here().id,nc.chapter)?'<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-amber-600 text-amber-300">CAPÍTULO FINAL</span>':''}</div>
      <div class="text-sm font-semibold text-violet-100 mt-1.5">${escapeHtml(nc.title)}</div>
      <div class="text-sm mt-1">${nc.flavor}</div>
      <div class="flex flex-wrap items-center gap-2 mt-2"><span class="mono text-[11px] text-slate-400 flex-1 min-w-[12rem]">Los capítulos de la historia son de toda la alianza: se proponen y se votan en la vista de alianza.</span>
        <button data-goally class="py-1.5 px-3 rounded-lg text-sm font-semibold bg-violet-800 hover:bg-violet-700 text-white">Ir a la alianza</button></div>`;
    el.querySelector('[data-goally]').onclick=()=>setMode('alliance');
    ol.appendChild(el);
  }
  if(missionsUnlocked()&&!offers.length) ol.insertAdjacentHTML('beforeend','<div class="text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg p-3 text-center sm:col-span-2">No hay misiones en el tablón. Espera la próxima transmisión o haz un barrido de señal.</div>');
  offers.forEach(o=>{
    const sure=offerSailing===o.id, drop=offerDiscarding===o.id, age=hasDeadline(o)?offerAge(o):0, open=!hasDeadline(o), ch=o.story&&MISSION_BY_ID[o.mid], el=document.createElement('div');
    el.className='rounded-xl border '+(ch?'border-violet-700':'border-slate-700')+' bg-slate-900/70 p-3';
    el.innerHTML=`
      <div class="flex items-center gap-2">
        ${ch?`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-violet-600 text-violet-300">HISTORIA · CAPÍTULO ${ch.chapter}</span>`:`<span class="mono text-[11px] px-1.5 py-0.5 rounded border border-slate-600 text-slate-300">${o.topic.toUpperCase()}</span>`}${diffChip(o.diff)}
        <span class="mono text-[11px] text-slate-400">${open?openTag(o):`${o.days} ${o.days===1?'día':'días'}`}</span>
        ${ch?'':`<button data-drop="${o.id}" aria-label="Descartar misión" class="ml-auto mono text-[11px] px-1.5 py-0.5 rounded border ${drop?'border-red-700 text-red-300':'border-transparent text-slate-400 hover:text-red-300'}">${drop?'¿Descartar?':'✕'}</button>`}
      </div>
      ${ch?`<div class="text-sm font-semibold text-violet-100 mt-1.5">${escapeHtml(ch.title)}</div>`:''}
      <div class="text-sm font-medium mt-1.5">${o.flavor}</div>
      <div class="mono text-[11px] text-slate-400 mt-1">${open?`Reúne ${o.quota} puntos de esfuerzo${SIZES[o.size]&&!o.story?` en ${legCount(o.quota)} tramos`:''}, sin plazo`:`Reúne ${o.quota} puntos de esfuerzo en ${o.days===1?'1 día':o.days+' días'}`}</div>
      ${THREATS[o.threat]?`<div class="mono text-[11px] text-slate-400 mt-1">Amenaza: ${THREATS[o.threat].name} · un impacto a mitad de cada tramo, −${HIT[o.diff]||HIT.normal} % a un módulo</div>`:''}
      ${traitList(o)}
      ${ch?'':`<div class="mono text-[11px] mt-1 ${o.expiresOn<=todayStr()?'text-amber-300':'text-slate-400'}">${expiryTxt(o)}${age?` · <span class="text-emerald-300">+${Math.round(AGE_BONUS*age*100)}% por espera</span>`:''}</div>`}
      ${specFits(o)?`<div class="mono text-[11px] text-cyan-300 mt-1">Ideal para tu ${escapeHtml(HULLS[state.ship.hull].name)} · +${SPEC_PCT} % ¢</div>`:''}
      <div class="flex flex-wrap items-center gap-2 mt-2">
        <span class="mono text-xs text-amber-300">${rewardText({mc:Math.floor(agedMc(o)*cargoMult()*specMult(o)),mats:o.reward.mats})}</span>
        ${debt?'<button disabled class="ml-auto py-1.5 px-3 rounded-lg text-sm font-semibold bg-slate-800 text-slate-500 cursor-not-allowed">Deuda pendiente</button>'
          :`<button data-offer="${o.id}" class="ml-auto py-1.5 px-3 rounded-lg text-sm font-semibold ${sure?'bg-cyan-500 text-slate-950 hover:bg-cyan-400':'bg-cyan-700 hover:bg-cyan-600 text-white'}">${sure?'¿Zarpar? Confirmar':'Aceptar y zarpar'}</button>`}
      </div>`;
    const ob=el.querySelector('[data-offer]'); if(ob) ob.onclick=()=>acceptOffer(o.id);
    const dr=el.querySelector('[data-drop]'); if(dr) dr.onclick=()=>discardOffer(o.id);
    ol.appendChild(el);
  });

  // módulos
  const ml=document.getElementById('modList'); ml.innerHTML='';
  for(const [k,def] of Object.entries(MODS)){
    const m=mod(k), up=m.lv>0, closed=yardClosed(k), cost=modCost(k), ok=!closed&&cost&&canAfford(cost), effTxt=effNow(k);
    const el=document.createElement('div'); el.id='mod-'+k;
    el.className='rounded-xl border p-3 bg-slate-900/70 '+(!up?'border-slate-700':m.cond>=70?'border-emerald-800':m.cond>=35?'border-amber-700':'border-red-800');
    el.innerHTML=`
      <div class="flex items-center gap-2">
        <span class="font-semibold text-sm">${def.name}</span>
        <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${def.kind==='area'?AREA_COLORS[def.area]:'border-slate-600 text-slate-300'}">${def.kind==='area'?escapeHtml(areaName(def.area)):'GENERAL'}</span>
        <span class="mono text-[11px] ${m.lv>=5?'text-emerald-300':'text-slate-400'} ml-auto">${'●'.repeat(m.lv)}${'○'.repeat(5-m.lv)}</span>
      </div>
      <div class="mono text-[11px] text-slate-400 mt-1.5">${def.desc}${def.kind==='area'?' · opcional':''}</div>
      ${up?`<div class="flex items-center gap-2 mt-2">
        <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden"><div class="h-full ${condBar(m.cond)} rounded-full" style="width:${m.cond}%"></div></div>
        <span class="mono text-[11px] text-slate-300">${m.cond}%</span>
      </div>
      <div class="mono text-[11px] text-cyan-200 mt-1">Ahora: ${effTxt}</div>`:''}
      <div class="flex flex-col gap-1.5 mt-2.5">
        ${m.lv<5&&closed?`<button data-act="build" class="${btnCls(false)}" disabled>No se mejora ${herePrep('en')}</button>`
          :`<button data-act="build" class="${m.lv>=5?'px-2 py-2 rounded-lg text-sm font-semibold bg-emerald-900/40 text-emerald-300 cursor-default':btnCls(ok)}" ${m.lv>=5||!ok?'disabled':''}>${m.lv>=5?'MAX':`Mejorar · ${fmtCost(cost)}`}</button>`}
      </div>`;
    if(m.lv<5&&ok) el.querySelector('[data-act="build"]').onclick=()=>buildMod(k);
    ml.appendChild(el);
  }

  // mercado
  const mk=document.getElementById('marketList'); mk.innerHTML='';
  const y=addDays(todayStr(),-1);
  paintMarketRange();
  for(const k of MATS){
    if(!onSale(k)){ mk.appendChild(offSale(k,w)); continue; }
    const r=RES[k], p0=priceOf(k), p=buyPrice(k), py=priceOf(k,y), sp=sellOf(k), left=buyLeft(k), can=(n)=>left>=n&&w.mc>=p*n;
    const h=priceHistory(k,mRange+1), st=priceStats(h), [tagTxt,tagCls]=PRICE_TAG[st.tag];
    const el=document.createElement('div');
    el.className='rounded-xl border border-slate-700 bg-slate-900/70 p-3';
    el.innerHTML=`
      <div class="flex items-center gap-2">
        <span class="mono text-[11px] px-1.5 py-0.5 rounded border ${r.chip}">${r.sym} ${r.name}</span>
        <span class="mono text-[11px] text-slate-400 ml-auto">tienes ${w[k]}</span>
      </div>
      <div class="flex items-baseline gap-1.5 mt-1.5"><span class="text-xl font-bold">${p} ¢</span>${p<p0?`<span class="mono text-xs text-slate-400 line-through">${p0} ¢</span>`:''}<span class="mono text-xs ${p0>py?'text-red-300':p0<py?'text-emerald-300':'text-slate-400'}">${p0>py?'▲':p0<py?'▼':'='}</span><span class="mono text-[11px] ml-auto px-1.5 py-0.5 rounded-full ${tagCls}">${tagTxt}</span></div>
      <div class="mono text-[11px] text-slate-400">ayer ${py} ¢ · venta ${sp} ¢ · <span class="${left?'':'text-amber-300'}">${left?`quedan ${left} hoy`:'agotado hoy'}</span></div>
      <figure class="mt-2.5 rounded-lg border border-slate-800 bg-[#0a0f1a] px-2 pt-2 pb-1.5" role="img" aria-label="${r.name}: ${p0} ¢ hoy; en los últimos ${mRange} días, entre ${st.min} y ${st.max} ¢, media ${st.avg} ¢">
        ${sparkline(h,r.hex)}
        <figcaption class="mono text-[11px] text-slate-400 flex justify-between mt-1" aria-hidden="true"><span>hace ${mRange} días</span><span>hoy</span></figcaption>
      </figure>
      <div class="mono text-[11px] text-slate-300 flex justify-between mt-1.5"><span>mín ${st.min} ¢</span><span>media ${st.avg} ¢</span><span>máx ${st.max} ¢</span></div>
      <div class="grid grid-cols-3 gap-1.5 mt-2">
        <button data-act="b1" class="${btnCls(can(1))} px-1" ${can(1)?'':'disabled'}>+1</button>
        <button data-act="b5" class="${btnCls(can(5))} px-1" ${can(5)?'':'disabled'}>+5</button>
        <button data-act="s1" class="px-1 py-2 rounded-lg text-sm font-semibold ${w[k]>=1?'bg-slate-800 border border-slate-600 hover:border-amber-500':'bg-slate-800 text-slate-400 cursor-not-allowed'}" ${w[k]>=1?'':'disabled'}>Vender</button>
      </div>`;
    el.querySelector('[data-act="b1"]').onclick=()=>buyMat(k,1);
    el.querySelector('[data-act="b5"]').onclick=()=>buyMat(k,5);
    el.querySelector('[data-act="s1"]').onclick=()=>sellMat(k);
    mk.appendChild(el);
  }
}
