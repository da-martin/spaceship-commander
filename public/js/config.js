/* Tablas y constantes del juego: recursos, módulos, rangos, roles, dificultades.
 * Solo datos (y funciones de una línea sobre ellos): no importa nada de la app. */
import { MISSIONS } from './missions.js';
import { fmtN, pctTxt } from './util.js';

export const AREAS = ['Spirit','Social','Craft','Health'];
// Las áreas eran cuatro bordes de color compitiendo con el ámbar de la
// prioridad y el cian de la acción. Ahora son etiqueta gris con un punto: se
// siguen distinguiendo y dejan de pedir turno. AREA_COLORS se queda para el
// astillero, donde la pastilla del módulo sí es el único color de la tarjeta.
export const AREA_COLORS = {Spirit:'border-violet-700 text-violet-300',Social:'border-pink-700 text-pink-300',Craft:'border-cyan-700 text-cyan-300',Health:'border-emerald-700 text-emerald-300'};
export const AREA_DOT = {Spirit:'#8b5cf6',Social:'#ec4899',Craft:'#06b6d4',Health:'#10b981'};

/* ---------- gamificación: recursos ---------- */
export const RES = {
  mc:  {name:'Megacréditos', sym:'¢', chip:'border-amber-700 text-amber-300'},
  ecos:{name:'Ecos',         sym:'∿', chip:'border-violet-700 text-violet-300', hex:'#c4b5fd', area:'Spirit'},
  nexos:{name:'Nexos',       sym:'⋈', chip:'border-pink-700 text-pink-300', hex:'#f9a8d4', area:'Social'},
  ale: {name:'Aleaciones',   sym:'⎔', chip:'border-cyan-700 text-cyan-300', hex:'#67e8f9', area:'Craft'},
  bio: {name:'Biomasa',      sym:'❀', chip:'border-emerald-700 text-emerald-300', hex:'#6ee7b7', area:'Health'}
};
export const AREA_RES = {Spirit:'ecos',Social:'nexos',Craft:'ale',Health:'bio'};
export const MATS = ['ecos','nexos','ale','bio'];

/* ---------- nave: módulos y contratos (todos los números ajustables) ---------- */
// Los generales niveles 1–2 se pagan solo con ¢ para no cerrar lo esencial (el
// Puente abre la tripulación; la Antena, las misiones); a partir del nivel 3 piden
// materiales, igual que los de área, que los piden en todos sus niveles.
export const MODS = {
  bridge:  {name:'Puente',      the:'el Puente',      kind:'gen',  mcMult:1.2, desc:'+1 hueco en el tablón de misiones por nivel'},
  engines: {name:'Motores',     the:'los Motores',    kind:'gen',  desc:'+8% de avance en misión por nivel'},
  cargo:   {name:'Bodega',      the:'la Bodega',      kind:'gen',  desc:'+8% ¢ en recompensas de misión por nivel'},
  comms:   {name:'Antena',      the:'la Antena',      kind:'gen',  mcMult:0.5, desc:'+0,5 misiones al día en el tablón y +4% de paga en ofertas nuevas por nivel'},
  quarters:{name:'Camarotes',   the:'los Camarotes',  kind:'gen',  desc:'+1 litera para la tripulación por nivel'},
  spirit:  {name:'Observatorio', the:'el Observatorio', kind:'area', area:'Spirit', res:'ecos',  desc:'+8% de méritos por nivel'},
  social:  {name:'Salón',       the:'el Salón',       kind:'area', area:'Social', res:'nexos', desc:'−8% en los sueldos de la tripulación por nivel'},
  craft:   {name:'Taller',      the:'el Taller',      kind:'area', area:'Craft',  res:'ale',   desc:'−8% en el coste ¢ del astillero por nivel (no abarata sus mejoras)'},
  health:  {name:'Enfermería',  the:'la Enfermería',  kind:'area', area:'Health', res:'bio',   desc:'+2 puntos de estado al día por nivel en el módulo más dañado'}
};
export const SHIP_LV_MAX = Object.keys(MODS).length*5;   // nivel total de la nave con todo al máximo
// Sigue haciendo falta para repartir desgaste y reparación, no para ganar material.
export const AREA_MOD = {Spirit:'spirit',Social:'social',Craft:'craft',Health:'health'};
// Coste de subir cada nivel (0→1 … 4→5): los niveles altos concentran el gasto.
export const MOD_MC = [60,125,280,650,1500], MOD_MAT = [1,2,4,8,16];
// Niveles 3–5 de los generales: 4/8/16 uds. en total (2+2, 4+4, 8+8), repartidas
// entre sus dos materiales temáticos. `GEN_MAT[lv]` es lo que pide cada uno.
export const GEN_MATS = {
  bridge:['ecos','nexos'], engines:['ale','bio'], cargo:['nexos','ale'],
  comms:['ecos','bio'], quarters:['nexos','bio']
};
export const GEN_MAT = [0,0,2,4,8];
export const REPAIR_MC = 2, HEAL = 2, WEAR_HABIT = 5, WEAR_TASK = 2;
// Lo que desgasta posponer o saltar un hábito, respecto a fallarlo.
export const PUT_OFF_WEAR = 0.5;
// Cada caída de un hábito negativo (× puntos de esfuerzo). Menos que fallar un
// hábito diario: se puede caer varias veces el mismo día.
export const WEAR_NEG = 3;
// Sobrecarga de la nave (core/overload.js): el avance de misión de un día pasa
// de crucero. El primer golpe llega a CRUISE_PTS + OVERLOAD_PTS (20) pts de avance
// en misión/día; después, uno cada OVERLOAD_PTS. Cada golpe quita OVERLOAD_WEAR %
// (reducido por Ingeniería) a un módulo general construido, con rotación.
export const CRUISE_PTS = 10, OVERLOAD_PTS = 10, OVERLOAD_WEAR = 5;
export const NOTES_MAX = 4000;   // notas de tareas y hábitos (texto plano)
export const HABIT_TYPES = ['daily','weekly','monthly','free','neg'];
// ventajas de los módulos de área, por nivel efectivo
export const XP_BONUS = 0.08, WAGE_CUT = 0.08, YARD_CUT = 0.08, SELFHEAL = 2;
// tablón: las misiones llegan con la señal y esperan hasta que caducan (días contando el de llegada)
export const BOARD_BASE = 3, SIGNAL_DAY = 1, SIGNAL_LV = 0.5, SWEEP_MC = 15, OFFER_TTL = [3,6], AGE_BONUS = 0.05;
// Antena: paga extra en las ofertas nuevas por nivel efectivo (+4 %/nivel, +20 % a nivel 5).
export const OFFER_PAY = 0.04;
// Tipos de contrato. `away`: mientras dura estás fuera del sistema (sin tablón, mercado ni astillero; salvo `port`).
// `deadline`: vence a una hora (endsAt); sin plazo, termina solo al reunir la cuota o al abandonarla.
// `quota:false`: sin cuota (el salto y el cambio de casco en el muelle orbital): no suma avance,
// no tiene habilidades, no se abandona y el tablón espera congelado.
// `port:true`: aunque cuente como fuera, el puerto sigue abierto para el mercado y la
// tripulación (el cambio de casco: la nave está en el muelle orbital del propio sistema).
export const CONTRACT_KINDS = {run:{away:true,deadline:true}, open:{away:true,deadline:false}, jump:{away:true,deadline:true,quota:false}, refit:{away:true,deadline:true,quota:false,port:true}};
export const isAway=(c)=>!!c&&CONTRACT_KINDS[c.kind]?.away!==false;          // sin tipo conocido: fuera, por si acaso
// El mercado y la tripulación siguen abiertos: atracado, o con un contrato que deja el puerto abierto.
export const portKept=(c)=>!isAway(c)||CONTRACT_KINDS[c.kind]?.port===true;
export const hasDeadline=(c)=>!!c&&CONTRACT_KINDS[c.kind]?.deadline!==false;
export const hasQuota=(c)=>!!c&&CONTRACT_KINDS[c.kind]?.quota!==false;
// Misiones sin plazo (docs/plan-misiones.md): todas las del tablón. Su distancia
// es fija en puntos según el tamaño, no depende del ritmo: hacer más no agranda las
// siguientes. Calibradas a 10 puntos al día: a ese ritmo se llega justo en `days`. Esos
// días son su `window`: la experiencia de la tripulación no pasa de ellos (core/crew.js).
// Ya no hay bonificación de rapidez (docs/plan-sin-urgentes.md). Eran 20/40/60 puntos; desde
// diciembre de 2026, 30/60/90 (docs/plan-misiones.md).
export const SIZES = {
  short:{name:'Corta', pts:30, days:3, w:0.35},
  mid:  {name:'Media', pts:60, days:6, w:0.45},
  long: {name:'Larga', pts:90, days:9, w:0.20},
};
// Capítulos de historia en grupo (docs/plan-viajes.md, fase 6): puntos de la
// cuota por cada participante y sus días (`window`, el tope de la experiencia de la
// tripulación). El último capítulo de cada historia, el final, pide más.
// Desde diciembre de 2026, una misión media (60) y el final una larga (90); eran 50 y 75.
export const STORY_PTS = 60, STORY_WINDOW = 6;
export const STORY_FINAL_PTS = 90, STORY_FINAL_WINDOW = 9;
export const ENGINE_PUSH = 0.08;   // Motores: avance extra en misión por nivel efectivo
export const CARGO_PUSH = 0.08;    // Bodega: ¢ extra al cobrar misiones por nivel efectivo
// Amenazas de las misiones sin plazo (fase B; docs/plan-impactos-tramos.md): un impacto de daño
// fijo a mitad de cada tramo (HIT, puntos de estado según la dificultad; ×2 si es fuerte) en un
// módulo general. Cada misión recibe tantos impactos como tramos tiene, vaya rápida o lenta.
// `bar`: lo que mide la barra de progreso; `hit`: la frase del impacto en la bitácora.
// `hits`: frases del impacto, con {m} = el módulo dañado con su artículo; `blocks`: las del escudo.
// `inhabited`: la amenaza supone otras personas en la zona, así que solo sale en sistemas
// habitados. En uno deshabitado, su tema sortea una de las que no lo llevan.
export const THREATS = {
  pirates:  {name:'Piratas', bar:'Casco enemigo', hit:'Los piratas abren fuego contra la nave', topics:['Escolta','Patrulla'], inhabited:true, hits:[
    'Un misil pirata estalla junto a {m}.',
    'Una corbeta pirata sale de detrás de un asteroide y dispara contra {m}.',
    'Dos cazas piratas pasan rozando el casco y ametrallan {m}.',
    'La tripulación rechaza un abordaje pirata, pero los asaltantes dejan cargas de corte en {m}.',
  ], blocks:[
    'Los piratas abren fuego, pero el escudo desvía cada disparo.',
    'Un misil pirata estalla contra el escudo sin llegar a tocar el casco.',
  ]},
  asteroids:{name:'Lluvia de asteroides', bar:'Mineral extraído', hit:'Una lluvia de asteroides golpea la nave', topics:['Minería'], hits:[
    'Una roca del tamaño de un carguero roza el casco y golpea {m}.',
    'Una lluvia de fragmentos repiquetea durante horas sobre {m}.',
    'Un asteroide se parte en dos delante de la proa y un trozo alcanza {m}.',
    'El campo de escombros se cierra de golpe y una piedra atraviesa el blindaje cerca de {m}.',
  ], blocks:[
    'Las rocas rebotan contra el escudo como granizo.',
    'Un asteroide se deshace en polvo al chocar con el escudo.',
  ]},
  radiation:{name:'Radiación', bar:'Distancia', hit:'Una tormenta de radiación azota la nave', topics:['Exploración','Reconocimiento'], hits:[
    'Una tormenta de radiación azota la nave y fríe los circuitos de {m}.',
    'Un pulso de partículas atraviesa el blindaje y deja sin energía {m}.',
    'La radiación sube de golpe y satura los sensores de {m}.',
    'Una llamarada estelar barre el casco y castiga {m}.',
  ], blocks:[
    'El escudo absorbe la tormenta de radiación.',
    'La llamarada choca contra el escudo y se disipa.',
  ]},
  structure:{name:'Fallos estructurales', bar:'Rescate', hit:'Un fallo estructural sacude la nave', topics:['Rescate'], hits:[
    'Un mamparo cede con un crujido cerca de {m}.',
    'Una vibración recorre la nave y abre una grieta junto a {m}.',
    'Se suelta un soporte del casco y golpea {m}.',
    'Al maniobrar, los restos de la nave rescatada chocan contra {m}.',
  ], blocks:[
    'El campo del escudo sujeta el casco justo cuando un mamparo empieza a ceder.',
    'El escudo mantiene la presión mientras la tripulación sella una grieta.',
  ]},
  saboteurs:{name:'Saboteadores', bar:'Distancia', hit:'Los saboteadores dañan la nave', topics:['Transporte','Chárter'], inhabited:true, hits:[
    'Alguien ha manipulado los conductos de {m}.',
    'Un bulto de la carga resulta ser un explosivo y estalla junto a {m}.',
    'Un pasajero desaparece después de cortar los cables de {m}.',
    'Un virus en el ordenador de a bordo desajusta {m}.',
  ], blocks:[
    'Los sensores del escudo detectan el sabotaje a tiempo y aíslan la zona.',
    'El escudo contiene la explosión de una carga trampa.',
  ]},
};
// Amenaza para el tema `topic` en un sistema habitado. En uno deshabitado (`inhabited` false),
// si la del tema supone gente (Piratas, Saboteadores), se sortea una de las que no.
export const threatFor = (topic, inhabited = true) => {
  const k=Object.keys(THREATS).find(k=>THREATS[k].topics.includes(topic))||'radiation';
  if(inhabited||!THREATS[k].inhabited) return k;
  const any=Object.keys(THREATS).filter(k=>!THREATS[k].inhabited);
  return any[Math.floor(Math.random()*any.length)];
};
export const HIT = {easy:6, normal:9, hard:12};   // antes 4/6/8 (docs/plan-impactos-tramos.md, fase 3)
export const HEAVY_P = 0.3;     // probabilidad de que el siguiente impacto sea fuerte (se avisa antes)
export const SHIELD_GAP = 3;    // tras bloquear, impactos que pasan antes de poder volver a usar el escudo
// Rasgos de las misiones sin plazo (fase C): cambian cuánto cuenta el esfuerzo PARA LA MISIÓN
// (¢, méritos y material no cambian). `kind`: good (favorable), mid (neutro) o bad (adverso).
// `inhabited`: el rasgo supone otras personas en la zona; solo sale en sistemas habitados
// (los rasgos de historia no lo llevan: son fijos de su capítulo).
export const TRAITS = {
  solar:    {name:'Viento solar',           kind:'good', desc:'Lo Difícil y lo Épico cuenta ×1,5'},
  window:   {name:'Ventana de lanzamiento', kind:'good', desc:'Lo primero que completas cada día cuenta ×2'},
  habits:   {name:'Ruta de hábitos',        kind:'mid',  desc:'Los hábitos cuentan ×1,5 y las tareas ×0,5'},
  errands:  {name:'Ruta de encargos',       kind:'mid',  desc:'Las tareas cuentan ×1,5 y los hábitos ×0,5'},
  armored:  {name:'Blindado',               kind:'bad',  desc:'Lo Micro y lo Fácil cuenta ×0,5'},
  regen:    {name:'Regenerativo',           kind:'bad',  desc:'Una noche sin avance o con una caída de un hábito negativo, la misión retrocede un 10 %'},
  storm:    {name:'Tormenta iónica',        kind:'bad',  desc:'Cada caída de un hábito negativo resta sus puntos a la misión, y cada hábito sin cumplir en su día, la mitad de los suyos'},
  looters:  {name:'Saqueadores',            kind:'bad',  inhabited:true, desc:'Cada impacto sin bloquear quita 1 material de la recompensa'},
  artillery:{name:'Artillería pesada',      kind:'bad',  inhabited:true, desc:'Los impactos fuertes salen del 30 % al 50 %'},
  // Diciembre de 2026, con la historia de Canopo (docs/plan-viajes.md, «Capítulos jugables»)
  rush:     {name:'Contra reloj',           kind:'mid',  desc:'El primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos (hasta ×0,5). Cuenta el día en que lo marcas, también con el reactor'},
  routine:  {name:'Ruta diaria',            kind:'mid',  desc:'Los hábitos diarios cuentan ×2 y todo lo demás ×0,5'},
  vein:     {name:'Veta rica',              kind:'good', desc:'+1 material a la recompensa cada 15 puntos de avance'},
  shieldlock:{name:'Escudos restringidos',  kind:'bad',  desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
  hardhits: {name:'Impactos duros',         kind:'bad',  desc:'Cada impacto hace un 50 % más de daño'},
  weakspot: {name:'Punto débil',            kind:'bad',  desc:'Los impactos dan siempre en el módulo más dañado que aún funcione'},
  // Reglas de historia (docs/plan-viajes.md, «Capítulos jugables»): cada capítulo trae la suya,
  // fija, la misma para todos los que van. Nunca salen al azar ni se anulan con Moral alta.
  // `as`: hacen lo mismo que ese rasgo, con su propio nombre. Sin `as`, su efecto es propio.
  horizon:  {name:'Cerca del horizonte',    kind:'story', desc:'Todo cuenta ×1,5 para la misión, pero hay un 50 % más de impactos'},
  ice:      {name:'El hielo se cierra',     kind:'story', as:'regen',     desc:'Una noche sin avance o con una caída de un hábito negativo, pierdes un 10 % de tu parte del capítulo'},
  tonnage:  {name:'Cada tonelada cuenta',   kind:'story', as:'looters',   desc:'Cada impacto sin bloquear quita 1 material de la recompensa'},
  listen:   {name:'Escucha paciente',       kind:'story', as:'habits',    desc:'Los hábitos cuentan ×1,5 y las tareas ×0,5'},
  sima:     {name:'Rozar la Sima',          kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  pulse:    {name:'Cada pulso cuenta',      kind:'story', as:'window',    desc:'Lo primero que completas cada día cuenta ×2'},
  // Canopo
  court:    {name:'Corte exigente',         kind:'story', as:'armored',   desc:'Lo Micro y lo Fácil cuenta ×0,5'},
  cables:   {name:'Cables al límite',       kind:'story', as:'solar',     desc:'Lo Difícil y lo Épico cuenta ×1,5'},
  port:     {name:'Puerto en llamas',       kind:'story', as:'rush',      desc:'El primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos (hasta ×0,5). Cuenta el día en que lo marcas, también con el reactor'},
  water:    {name:'Agua racionada',         kind:'story', as:'routine',   desc:'Los hábitos diarios cuentan ×2 y todo lo demás ×0,5'},
  hondos:   {name:'Los hondos borran el rastro', kind:'story', as:'regen', desc:'Una noche sin avance o con una caída de un hábito negativo, pierdes un 10 % de tu parte del capítulo'},
  seals:    {name:'Motor a motor',          kind:'story', as:'errands',   desc:'Las tareas cuentan ×1,5 y los hábitos ×0,5'},
  harvest:  {name:'Bodegas de ocrita',      kind:'story', as:'vein',      desc:'+1 material a la recompensa cada 15 puntos de tu avance'},
  batteries:{name:'Baterías en los pasos',  kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  restricted:{name:'Escudos fijos',       kind:'story', as:'shieldlock', desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
  sand:     {name:'Arena en los motores',   kind:'story', as:'hardhits',  desc:'Cada impacto hace un 50 % más de daño'},
  dawn:     {name:'Volar al amanecer',      kind:'story', as:'window',    desc:'Lo primero que completas cada día cuenta ×2'},
  // Zeta Reticuli
  watch:    {name:'Turnos de guardia',      kind:'story', as:'routine',   desc:'Los hábitos diarios cuentan ×2 y todo lo demás ×0,5'},
  cipher:   {name:'Descifrar a mano',       kind:'story', as:'errands',   desc:'Las tareas cuentan ×1,5 y los hábitos ×0,5'},
  brumal:   {name:'Tormentas de Brumal',    kind:'story', as:'storm',     desc:'Cada caída de un hábito negativo resta sus puntos a tu parte del capítulo, y cada hábito sin cumplir en su día, la mitad de los suyos'},
  ducts:    {name:'Lo que vuelve por los conductos', kind:'story', as:'regen', desc:'Una noche sin avance o con una caída de un hábito negativo, pierdes un 10 % de tu parte del capítulo'},
  escape:   {name:'A toda potencia',        kind:'story', as:'solar',     desc:'Lo Difícil y lo Épico cuenta ×1,5'},
  sealed:   {name:'Carga precintada',       kind:'story', as:'looters',   desc:'Cada impacto sin bloquear quita 1 material de la recompensa'},
  lightning:{name:'Escudos saturados',      kind:'story', as:'shieldlock', desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
  reactor:  {name:'Calor bajo el reactor',  kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  countdown:{name:'El reactor cuenta los minutos', kind:'story', as:'rush', desc:'El primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos (hasta ×0,5). Cuenta el día en que lo marcas, también con el reactor'},
  gear:     {name:'Algo en el tren de aterrizaje', kind:'story', as:'hardhits', desc:'Cada impacto hace un 50 % más de daño'},
  drawings: {name:'Un dibujo cada mañana',  kind:'story', as:'window',    desc:'Lo primero que completas cada día cuenta ×2'},
  // Betelgeuse
  trail:    {name:'Sin perder el rastro',   kind:'story', as:'regen',     desc:'Una noche sin avance o con una caída de un hábito negativo, pierdes un 10 % de tu parte del capítulo'},
  boarding: {name:'Abordaje sin atajos',    kind:'story', as:'armored',   desc:'Lo Micro y lo Fácil cuenta ×0,5'},
  inspection:{name:'Protocolo de inspección', kind:'story', as:'errands', desc:'Las tareas cuentan ×1,5 y los hábitos ×0,5'},
  lullaby:  {name:'La canción de cada noche', kind:'story', as:'routine', desc:'Los hábitos diarios cuentan ×2 y todo lo demás ×0,5'},
  flare:    {name:'La llamarada',           kind:'story', as:'hardhits',  desc:'Cada impacto hace un 50 % más de daño'},
  salvage:  {name:'Lo que queda en Trigal', kind:'story', as:'vein',      desc:'+1 material a la recompensa cada 15 puntos de tu avance'},
  beacons:  {name:'Baliza a baliza',        kind:'story', as:'habits',    desc:'Los hábitos cuentan ×1,5 y las tareas ×0,5'},
  dust:     {name:'Antes del polvo',        kind:'story', as:'rush',      desc:'El primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos (hasta ×0,5). Cuenta el día en que lo marcas, también con el reactor'},
  patrols:  {name:'Patrullas de Aldane',    kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  glare:    {name:'El resplandor',          kind:'story', as:'shieldlock', desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
  frames:   {name:'Un fotograma cada vez',  kind:'story', as:'window',    desc:'Lo primero que completas cada día cuenta ×2'},
  // Aquerón. Las dos versiones del final traen las mismas reglas con otro nombre: es una carrera.
  breadcrumbs:{name:'Una baliza cada día',  kind:'story', as:'routine',   desc:'Los hábitos diarios cuentan ×2 y todo lo demás ×0,5'},
  hulls:    {name:'Casco a casco',          kind:'story', as:'armored',   desc:'Lo Micro y lo Fácil cuenta ×0,5'},
  radio:    {name:'Turnos en la radio',     kind:'story', as:'habits',    desc:'Los hábitos cuentan ×1,5 y las tareas ×0,5'},
  obolus:   {name:'Guardias día y noche',   kind:'story', as:'regen',     desc:'Una noche sin avance o con una caída de un hábito negativo, pierdes un 10 % de tu parte del capítulo'},
  hours:    {name:'Horas que faltan',       kind:'story', as:'storm',     desc:'Cada caída de un hábito negativo resta sus puntos a tu parte del capítulo, y cada hábito sin cumplir en su día, la mitad de los suyos'},
  thickdust:{name:'Polvo espeso',           kind:'story', as:'hardhits',  desc:'Cada impacto hace un 50 % más de daño'},
  beckon:   {name:'Antes de que calle',     kind:'story', as:'rush',      desc:'El primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos (hasta ×0,5). Cuenta el día en que lo marcas, también con el reactor'},
  mimicry:  {name:'La voz aprendida',       kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  lastcoin: {name:'Hasta la última moneda', kind:'story', as:'shieldlock', desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
  farshore: {name:'Hacia la otra orilla',   kind:'story', as:'artillery', desc:'Los impactos fuertes salen del 30 % al 50 %'},
  names:    {name:'Vuestros nombres',       kind:'story', as:'shieldlock', desc:'Tras bloquear, el escudo deja pasar 6 impactos en vez de 3'},
};
// Cerca del horizonte: cuánto cuenta lo que haces y por cuánto se multiplican los impactos.
export const HORIZON_MULT = 1.5, HORIZON_STRIKES = 1.5;
// Contra reloj: el primer día cuenta RUSH_START y cada día después RUSH_STEP menos, hasta RUSH_MIN.
export const RUSH_START = 1.5, RUSH_STEP = 0.25, RUSH_MIN = 0.5;
// Ruta diaria: los hábitos diarios cuentan ROUTINE_MULT y todo lo demás ROUTINE_REST.
export const ROUTINE_MULT = 2, ROUTINE_REST = 0.5;
// Veta rica: +1 material cada VEIN_PTS puntos de avance. Escudos restringidos: lo que deja pasar el
// escudo después de bloquear. Impactos duros: cuánto más daño hace cada impacto.
export const VEIN_PTS = 15, SHIELD_GAP_LOCK = 6, HARD_HIT_MULT = 1.5;
// Rasgos por dificultad: fácil, 1 favorable; normal, 1 neutro o adverso; difícil, 2 adversos.
export const TRAIT_ROLL = {easy:[['good']], normal:[['mid','bad']], hard:[['bad'],['bad']]};
// Tormenta iónica: qué parte de sus puntos resta un hábito sin cumplir (una caída, todos).
export const STORM_MISS = 0.5;
export const REGEN = 0.1, HEAVY_P_ART = 0.5, WINDOW_MULT = 2;   // Ventana de lanzamiento: lo primero del día
// Rutas por etapas (docs/plan-misiones-rutas.md, fase D): tramos de LEG_PTS puntos y tipos de tramo.
// El primero siempre es directo; al acabar cada uno se elige el siguiente entre LEG_CARDS cartas,
// y Directo sale siempre. `mult`: distancia del tramo sobre la base. Por debajo de 1 el tramo
// mide como Directo y la diferencia se suma al avance al elegirlo (core/route.js, legPlan).
export const LEG_PTS = 10;   // la cuota se parte en tramos de 10 (30 → 3, 60 → 6, 90 → 9); mínimo 2
// Los tramos de la misión más larga (9): una partida guardada con más se descarta (store.js).
export const LEG_MAX = Math.max(...Object.values(SIZES).map(S=>Math.max(2,Math.round(S.pts/LEG_PTS))));
export const LEG_KINDS = {
// `desc`: lo que hace aparte de la distancia, que la carta enseña en puntos. `calm`: sin amenaza ni escudo.
  direct:  {name:'Directo',                 mult:1,   desc:'Sin sorpresas'},
  short:   {name:'Maniobra arriesgada',     mult:0.8, desc:'El próximo impacto será fuerte', calm:'Sin efectos extra'},
  mine:    {name:'Yacimiento',              mult:1.4, nav:true, desc:'Al completarlo, +1 material a la recompensa'},
  station: {name:'Parada técnica',          mult:1.2, desc:'Al completarla, repara un 5 % el módulo más dañado y recarga el escudo', calm:'Al completarla, repara un 5 % el módulo más dañado'},
  training:{name:'Travesía de instrucción', mult:1.2, desc:'Al completarla, +5 XP a la tripulación que trabaja'},
  debris:  {name:'Paso de escombros',       mult:0.8, desc:'Al completarlo, un módulo construido pierde un 10 %'},
};
export const LEG_CARDS = 3, LEG_MATS = 1, LEG_REPAIR = 5, LEG_XP = 5, LEG_WEAR = 10;
// Navegación (docs/plan-navegacion.md): con un navegante de este nivel trabajando salen todas las cartas.
// `nav` en LEG_KINDS: el rodeo que la pasiva de Navegación acorta (solo el Yacimiento).
export const NAV_ALL_CARDS_LV = 4;
// Fase 3: lo que acorta el salto de la alianza cada nave que zarpa, según su mejor navegante
// (Aprendiz a Élite), y el tope de la suma. Los mismos que src/alliance.js (un test lo comprueba).
export const NAV_JUMP = [0.02, 0.03, 0.04, 0.05], NAV_JUMP_MAX = 0.15;
// Rutas conocidas (docs/plan-rutas-conocidas.md): cuando la alianza ya ha ido y ha vuelto, el salto
// dura esta parte de sus días (los sistemas con `knownDays`, lo suyo: Aquerón, 1). Navegación recorta
// después. El mismo que src/alliance.js (un test lo comprueba).
export const KNOWN_ROUTE = 0.1;
// Rutina de salto (docs/plan-rutina-salto.md): durante un salto, cada WORK_PTS puntos
// pagados dan un beneficio al azar, hasta WORK_MAX por salto. WORK_MATS: unidades de material;
// WORK_FIX: puntos de estado al módulo más dañado; WORK_CREW_XP: XP a cada tripulante con
// contrato; DEAL_PAY: paga extra de la primera misión del tablón que se acepte.
// WORK_LEFT_MC: ¢ al llegar por cada punto que no completó un beneficio o pasó del último.
export const WORK_LEFT_MC = 5, WORK_PTS = 15, WORK_MAX = 4, WORK_MATS = 2, WORK_FIX = 10, WORK_CREW_XP = 10, DEAL_PAY = 0.1;
// Eventos de los puntos de ruta (fase D2, catálogo en route-events.js): probabilidad por punto de
// ruta, lo que sube la suerte cada nivel del tripulante del rol y el máximo. EVENT_RARE_W: el peso
// al sortear de los que deja un final (`after`; los demás pesan 1).
export const EVENT_P = 0.08, EVENT_ROLE_BONUS = 0.1, EVENT_P_MAX = 0.95, EVENT_RARE_W = 0.5;
// Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E): una por rol, solo en las
// misiones sin plazo. `once`: 1 por misión; las demás se recargan con ABILITY_CD[nivel − 1] puntos
// de tu avance en la misión (10 = un tramo; docs/plan-impactos-tramos.md). El nivel solo acorta la
// recarga: el efecto es el mismo con cualquier nivel.
export const ABILITIES = {
  engineer:  {name:'Reparación de emergencia', desc:'+15 % de estado al módulo más dañado'},
  medic:     {name:'Puenteo del escudo',       desc:'Una carga extra del escudo: bloquea la mitad del próximo impacto; no toca la recarga', once:true},
  pilot:     {name:'Maniobra evasiva',         desc:'El próximo impacto fuerte pasa a normal'},
  navigator: {name:'Recalcular rumbo',         desc:'Cambia el tipo del tramo en curso por cualquier otro'},
  quarter:   {name:'Doble turno',              desc:'Lo próximo que completes cuenta ×2 para la misión'},
  instructor:{name:'Moral alta',               desc:'Un rasgo adverso deja de contar durante un tramo (10 puntos de avance)'},
  prospector:{name:'Sondeo',                   desc:'+1 material a la recompensa', once:true},
  trader:    {name:'Anticipo',                 desc:'Cobras ya el 30 % de los ¢; al terminar se descuenta con un 20 % más', once:true},
};
export const ABILITY_CD = [30,25,20,15];
export const EMERGENCY_REPAIR = 15, MORALE_PTS = 10;
// Anticipo (Comercio, docs/plan-anticipo.md): la parte de los ¢ de la recompensa base que se
// adelanta y la comisión sobre lo adelantado que se descuenta al cobrar (en total, un 6 % menos).
export const ADVANCE = 0.3, ADVANCE_FEE = 0.2;
// Viajes a otros sistemas (docs/plan-viajes.md). Va a la par con la variable TRAVEL_ON
// del Worker (wrangler.jsonc): sin ella, las rutas de viaje y de capítulo responden 404.
export const TRAVEL_ON = true;
// Nave insignia de la alianza (docs/plan-nave-insignia.md). Va a la par con la variable
// FLAGSHIP_ON del Worker (wrangler.jsonc): sin ella, sus rutas responden 404 y la foto de la
// alianza no la trae. Con false, se puede ver con localStorage 'spaceship-commander:flagship' = '1'.
export const FLAGSHIP_ON = true;
// Los cascos entre los que el fundador elige al encargarla. No se cambia después, salvo las naves
// de cuando solo había tres: una vez y gratis (canRepick, core/flagship.js).
export const FLAGSHIP_HULLS = {cuna:{name:'Baluarte'}, lanza:{name:'Pica'}, portanaves:{name:'Albatros'}, goleta:{name:'Goleta'}, ariete:{name:'Ariete'}, ciudadela:{name:'Ciudadela'}};
// La obra, en orden, en el astillero del Sistema Madre: 5 000 ¢ en total.
export const FLAGSHIP_BUILD = [{name:'Quilla',mc:800},{name:'Casco',mc:1600},{name:'Motores',mc:1400},{name:'Sistemas',mc:1200}];
// Las salas, abiertas al botarla: `mc`, el precio de cada nivel (src/alliance.js los repite y
// un test lo comprueba). Efectos por nivel: `cut`, el recorte del tiempo en el muelle (Hangar);
// `xp`, XP a cada tripulante por misión completa (Academia); `jump`, el recorte de los saltos
// de la alianza (Astrometría), con el tope conjunto con los Navegantes. El Puente solo se ve.
export const FLAGSHIP_ROOMS = {
  hangar: {name:'Hangar',     the:'el Hangar',     mc:[1000,1800,2800,4000,5400], cut:0.1},
  academy:{name:'Academia',   the:'la Academia',   mc:[1200,3000,6000], xp:[1,2,3]},
  nav:    {name:'Astrometría', the:'la Astrometría', mc:[1500,3500,7000,11000,15000], jump:[0.05,0.10,0.15,0.20,0.25]},
  bridge: {name:'Puente',     the:'el Puente',     mc:[500,1200,2500]},
};
export const FLAGSHIP_JUMP_MAX = 0.4;          // tope de la Astrometría sumada a los Navegantes
export const FLAGSHIP_GIVE = [50, 200, 500];   // lo que se ofrece aportar, además de «lo que falta»
// La oficial de enlace de la nave insignia (docs/plan-nave-insignia.md, «La voz»): cada jugador
// tiene la suya, con el tono y el nombre que elija. Sus frases, en core/liaison.js. `name`: el
// nombre que se propone con cada tono.
export const LIAISON_TONES = {
  calida:  {label:'Sobria y cálida', name:'Irene'},
  seca:    {label:'Militar y seca',  name:'Ibarra'},
  humor:   {label:'Con humor seco',  name:'Solano'},
  solemne: {label:'Solemne',         name:'Aldara'},
};
export const LIAISON_TONE = 'calida';   // la de quien aún no ha elegido
export const LIAISON_NAME_MAX = 20;
// Reputación dañada: días que dura si no puedes devolver un Anticipo al abandonar (docs/plan-anticipo.md).
export const REP_DAYS = 3;
// dificultad: ¢ por unidad de cuota (pay), material extra (mats) y probabilidad
// de salir (w). Nunca sube la cuota: pedir más que tu ritmo hacía que el listón no parase de subir.
export const DIFFS = {
  easy:  {name:'Fácil',   pay:0.85, mats:0, w:0.30, chip:'border-emerald-600 text-emerald-300'},
  normal:{name:'Normal',  pay:1,    mats:0, w:0.45, chip:'border-cyan-600 text-cyan-300'},
  hard:  {name:'Difícil', pay:1.3,  mats:1, w:0.25, chip:'border-red-600 text-red-300'},
};
// bitácora de a bordo: lo leído se borra pasados LOG_DAYS días, y nunca hay más de LOG_MAX entradas
export const LOG_MAX = 60, LOG_DAYS = 30;
// crónica de la historia (core/chronicle.js): no caduca; el tope solo protege de una partida rota
export const CHRONICLE_MAX = 500;
// historial que se guarda (core/history.js): tareas hechas y lo que cada hábito
// guarda para deshacer, HIST_DAYS días; los días de cada hábito, HABIT_LOG_DAYS
// (la racha de los mensuales mira ese tiempo atrás)
export const HIST_DAYS = 40, HABIT_LOG_DAYS = 400;
// Dificultad de tareas y hábitos: vale puntos de esfuerzo, la unidad de todo lo
// que se gana al completar y de las cuotas de misión. 1 punto = lo que daba un
// hábito normal. Las acciones rápidas del Focus cuentan como tareas fáciles.
// Micro (0,1) no llega a 1 ¢ ni a 1 mérito con el redondeo de abajo: cuenta
// como hábito o tarea hecha, da material y suma 0,1 a la misión.
export const EFFORT = {micro:0.1, easy:0.5, normal:1, hard:2, epic:3};
export const EFFORT_NAME = {micro:'Micro', easy:'Fácil', normal:'Normal', hard:'Difícil', epic:'Épica'};
export const EF_MC = 5, EF_XP = 5, FREE_MC = 2;   // ¢ y méritos por punto; ¢ por toque de hábito libre (× puntos)
export const EF_PROGRESS = 0.1;                   // puntos de cada Progreso en el Protocolo Forster
export const effOf = (x) => x?.kind==='acc' ? EFFORT.easy : (EFFORT[x?.diff]||1);
// Lo fácil redondea ¢ y méritos hacia abajo (2,5 → 2); lo demás, a la más cercana.
export const payRound = (v,ef) => ef<1 ? Math.floor(v+1e-9) : Math.round(v);
// Lo que se paga al vender material en el Mercado, sobre el precio del día. Era 0,6:
// con la barra de material, lo difícil y lo épico dan más material (docs/plan-tramos-material.md).
export const SELL_RATE = 0.5;
// Mercado dinámico (docs/plan-equilibrio.md, fase 5a): cada compra sube el precio un
// 2 % y cada venta lo baja un 1 %, por sistema y material; el factor queda entre 0,5× y 2×.
export const MARKET_BUY_STEP = 0.02, MARKET_SELL_STEP = 0.01, MARKET_FACTOR_MIN = 0.5, MARKET_FACTOR_MAX = 2;
// Días de puntos de esfuerzo marcados que se guardan (core/marked.js): el repaso
// de ayer y deshacer miran hoy y ayer.
export const MARKED_DAYS = 7;

/* ---------- libro de cuentas: ¢ que entran y salen cada día (state.ship.books) ---------- */
// Solo los Megacréditos. Se guardan BOOKS_DAYS días, como la actividad de la nave.
export const BOOKS = {
  in: {task:'Tareas', habit:'Hábitos', free:'Hábitos libres', mission:'Misiones', forster:'Protocolo Forster', sale:'Venta de material', jump:'Rutina de salto'},
  out:{wages:'Sueldos', overtime:'Horas extra', crew:'Contratos y ascensos', debt:'Deudas', yard:'Astillero', repair:'Reparaciones', buy:'Compra de material', sweep:'Barrido de señal', flagship:'Nave insignia', cantina:'Cantina'}
};
export const BOOKS_DAYS = 30;
export const BOOKS_WEEKS = 4;   // la previsión de cada día: media de ese día de la semana en las últimas 4 semanas

/* ---------- rango del comandante: méritos que no se gastan ---------- */
export const XP_PROGRESS = 1, XP_ROUND = 5, XP_CONTRACT = 25;   // tareas y hábitos: EF_XP por punto de esfuerzo
// XP de una misión: la de una media, escalada por su tamaño. Los contratos sin
// tamaño (los de los tests) cuentan como media; los capítulos llevan size 'mid'.
export const missionXp=(c)=>Math.round(XP_CONTRACT*((c?.size&&SIZES[c.size]?.pts)||60)/60);
export const RANKS = [['Cadete',0],['Guardiamarina',100],['Alférez',250],['Teniente',500],['Capitán de corbeta',900],['Capitán de fragata',1500],
  ['Capitán de navío',2400],['Comodoro',3700],['Contraalmirante',5500],['Vicealmirante',8000],['Almirante',11500]];

/* ---------- cascos (docs/plan-naves.md) ---------- */
// Los cascos (en el Astillero de Starport) se ven con HULLS_ON (encendido al acabar la fase 7 del plan).
export const HULLS_ON = true;
export const HULL_START = 'faro';
// `the`: el nombre con su artículo. `unlock`: rango (nombre en RANKS) o sistema cuya historia hay que acabar. `mc`: el primer montaje.
// `mats`: materiales del primer montaje (solo la primera compra; remontar es solo ¢).
// `spec`: la especialidad, un tamaño (SIZES), dos temas o una dificultad (easy/normal/hard); da HULL_SPEC más ¢ al cobrar.
// `armor`: puntos que resta (o suma, si es negativo) a cada impacto; `maneuver`: % de avance en misiones con cuota.
// `secret`: no sale en el Astillero hasta desbloquearlo (el Yunque, premio de Aquerón).
export const HULLS = {
  faro:    {name:'Faro',     the:'el Faro',     reactor:'Llama Piloto', armor:0, maneuver:0},
  halcon:  {name:'Halcón',   the:'el Halcón',   unlock:{rank:'Capitán de fragata'}, mc:1000, mats:{ale:8,ecos:6}, armor:-2, maneuver:10, spec:{size:'short'}, reactor:'Postquemador'},
  sombra:  {name:'Sombra',   the:'la Sombra',   unlock:{rank:'Capitán de fragata'}, mc:1000, mats:{ecos:8,nexos:6}, armor:-1, maneuver:5, spec:{topics:['Reconocimiento','Patrulla']}, reactor:'Núcleo Eidolon'},
  halo:    {name:'Halo',     the:'el Halo',     unlock:{story:'umbral'},          mc:2000, mats:{ale:8,ecos:8}, armor:1, maneuver:0, spec:{topics:['Exploración','Minería']}, reactor:'Corazón del Eje'},
  bastion: {name:'Bastión',  the:'el Bastión',  unlock:{story:'canopo'},          mc:2000, mats:{ale:8,bio:8}, armor:3, maneuver:-10, spec:{topics:['Transporte','Chárter']}, reactor:'Cámara de Trance'},
  tridente:{name:'Tridente', the:'el Tridente', unlock:{story:'betelgeuse'},      mc:2000, mats:{ale:8,bio:8}, armor:0, maneuver:5, spec:{topics:['Rescate','Escolta']}, reactor:'Núcleo de Neón'},
  arca:    {name:'Arca',     the:'el Arca',     unlock:{story:'zeta'},            mc:2000, mats:{ale:8,nexos:8}, armor:2, maneuver:-5, spec:{size:'long'}, reactor:'Sala de Calderas'},
  mantis:  {name:'Mantis',   the:'la Mantis',   unlock:{rank:'Capitán de fragata'}, mc:1000, mats:{ale:8,ecos:6}, armor:-1, maneuver:5, spec:{topics:['Patrulla','Escolta']}, reactor:'Inyector de Ráfaga'},
  dardo:   {name:'Dardo',    the:'el Dardo',    unlock:{rank:'Capitán de navío'},   mc:1000, mats:{ale:8,ecos:6}, armor:-1, maneuver:5, spec:{size:'mid'}, reactor:'Inyector Lineal'},
  mula:    {name:'Mula',     the:'la Mula',     unlock:{rank:'Comodoro'},           mc:1000, mats:{nexos:10,bio:8}, armor:2, maneuver:-10, spec:{diff:'easy'}, reactor:'Turbina de Arrastre'},
  yunque:  {name:'Yunque',   the:'el Yunque',   unlock:{story:'aqueron'},           mc:2000, mats:{ale:12,bio:8}, armor:3, maneuver:-5, spec:{diff:'hard'}, reactor:'La Forja', secret:true},
};
export const HULL_SPEC = 0.08;
// Reactor (docs/plan-reactor.md): lo de hace más de REACTOR_DAYS días o lo que pasa
// de REACTOR_MAX entradas se libera solo en el cambio de día. REACTOR_KEEP es solo
// un tope de seguridad al cargar la partida: durante el día se puede pasar de
// REACTOR_MAX sin perder nada, y lo que sobra se libera en el cambio de día.
export const REACTOR_DAYS = 7, REACTOR_MAX = 99, REACTOR_KEEP = 500;
// Estado según los puntos acumulados (hasta `max`). Solo decoración.
export const REACTOR_STATES = [
  {max:0,        name:'En reposo',        color:'#94a3b8', border:'#334155'},
  {max:10,       name:'Estable',          color:'#67e8f9', border:'#0e7490'},
  {max:30,       name:'Cargado',          color:'#fcd34d', border:'#b45309'},
  {max:Infinity, name:'A plena potencia', color:'#fdba74', border:'#ea580c', glow:true},
];
// Volver a montar un casco ya pagado; el primer montaje (pagado o no) tarda REFIT_H.first.
export const HULL_REMOUNT_MC = 150;
export const REFIT_H = {first:12, worn:4};
export const REFIT_BACK_MAX = 4;      // cancelar: la mitad de lo trabajado, de 15 min a 4 h (el Hangar descuenta este máximo)
export const REFIT_BACK_MIN = 0.25;   // 15 min: cancelar nunca es gratis

/* ---------- tripulación: contratos semanales prepagados ---------- */
// BERTHS: literas de serie; los Camarotes suman una más por nivel
export const BERTHS = 2, CANDS_N = 4, CREW_DAYS = 7;
// Fatiga de la tripulación: cada día, al llegar a FATIGUE_PTS puntos de esfuerzo
// pagados, sus bonos y habilidades se apagan hasta el cambio de día.
export const FATIGUE_PTS = 15;
// Horas extra: una jornada de sueldo de la tripulación activa (suma de dayWage por
// OVERTIME_WAGE_DAYS), una vez al día; mantienen bonos y habilidades hasta mañana.
export const OVERTIME_WAGE_DAYS = 1;
// nivel del tripulante: salario semanal, rango mínimo del comandante para contratarlo
// o ascenderlo, y experiencia acumulada desde la que puede ascender a él.
// Se contrata hasta CREW_HIRE_MAX: a Élite solo se llega ascendiendo.
export const CREW_LV = [{name:'Aprendiz',wage:45,rank:0,xp:0},{name:'Veterano',wage:90,rank:2,xp:100},{name:'Oficial',wage:150,rank:4,xp:350},{name:'Élite',wage:225,rank:6,xp:850}];
export const CREW_HIRE_MAX = 3;
export const CREW_NAME_MAX = 40;   // nombre de un tripulante: lo pone el juego y se puede cambiar
// Un nombre de tripulante limpio: sin espacios de más y sin pasar de CREW_NAME_MAX. '' si no queda nada.
export const crewName=(v)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,CREW_NAME_MAX).trim();
// experiencia del tripulante: por día de misión con contrato y por simulación de VR Training terminada
export const CREW_XP_DAY = 10, CREW_XP_RUN = 2;
// Topes diarios de los roles (docs/plan-equilibrio.md, fase 2): Progresos que paga
// Pilotaje y puntos que cura Mantenimiento con su cura extra.
export const PILOT_PROGRESS_DAY = 15, MEDIC_EXTRA_DAY = 10;
export const ROLES = {
  quarter:   {code:'INT', name:'Intendencia',   eff:[.2,.3,.4,.5], desc:(v)=>`+${pctTxt(v)} ¢ en tareas completadas`},
  instructor:{code:'INS', name:'Instrucción',   eff:[1,2,3,4],      desc:(v)=>`+${fmtN(v)} ¢ por punto de esfuerzo en hábitos`},
  engineer:  {code:'ING', name:'Ingeniería',    eff:[.25,.4,.55,.7], desc:(v)=>`−${pctTxt(v)} de desgaste en los módulos`},
  medic:     {code:'MNT', name:'Mantenimiento', eff:[1,2,3,4],      desc:(v)=>`+${v} pts al módulo más dañado por tarea o hábito (máx. ${MEDIC_EXTRA_DAY}/día)`},
  navigator: {code:'NAV', name:'Navegación',    eff:[.25,.5,.75,.75], desc:(v,lv)=>`Yacimiento: ${pctTxt(v)} menos de rodeo${lv>=NAV_ALL_CARDS_LV?' y ves todas las cartas':''}`},
  prospector:{code:'PRO', name:'Prospección',   eff:[.1,.15,.2,.25], desc:(v)=>`+${pctTxt(v)} de material`},
  trader:    {code:'COM', name:'Comercio',      eff:[.1,.15,.2,.25], desc:(v)=>`+${pctTxt(v)} al vender en el mercado`},
  pilot:     {code:'PIL', name:'Pilotaje',      eff:[1,2,3,4],      desc:(v)=>`+${fmtN(v)} ¢ por Progreso en el Protocolo Forster (máx. ${PILOT_PROGRESS_DAY} pagados al día)`}
};
export const CREW_FIRST = [
  'Lina','Tomás','Aiko','Rafa','Noor','Iker','Sasha','Marta','Kofi','Elena','Darío','Yuki','Inés','Omar','Vega','Leo','Nadia','Bruno','Zara','Hugo','Mei','Pau','Ada','Teo',
  'Amara','Bastian','Carmen','Dmitri','Esme','Farid','Greta','Hiro','Imani','Jonás','Kalani','Lucía','Malik','Nerea','Oskar','Priya','Quim','Rosa','Santi','Talia',
  'Ulises','Valentina','Wen','Ximena','Yago','Zoe','Anouk','Benicio','Chiara','Diego','Emeka','Freya','Gael','Hana','Ilya','Jade','Kenji','Leire','Mateo','Nia',
  'Olga','Pablo','Raúl','Selma','Tariq','Uma','Víctor','Wanda','Yara','Álex'
];
export const CREW_LAST = [
  'Okafor','Ibarra','Tanaka','Volkov','Reyes','Lindqvist','Moreau','Haddad','Santos','Kowalski','Nakamura','Ferrer','Adeyemi','Castell','Novak','Quiroga',
  'Abara','Bianchi','Cardona','Dubois','Echeverría','Fonseca','Gallardo','Herrera','Ivanova','Jensen','Kaur','Larsen','Mendoza','Nkosi','Orozco','Petrova',
  'Quintero','Rossi','Salgado','Toledo','Uribe','Valdés','Weber','Xiong','Yamada','Zamora','Almeida','Bergström','Chen','Duarte','Esposito','Fischer',
  'García','Hoshino','Iglesias','Jovanović','Kim','Lozano','Mbeki','Navarro','Olsen','Park','Rahman','Sato','Torres','Varga','Wójcik','Zubiri'
];
// Novedades del juego: cada una llega una vez a la bitácora de cada partida que
// ya existía (state.ship.updates guarda los id ya avisados; las nuevas las traen todas).
export const UPDATES = [
  {id:'crew-xp-2026-11', kind:'crew', title:'Novedades: experiencia y ascensos', lines:[
    'Hay un nivel nuevo. Los niveles son ahora Aprendiz, Veterano, Oficial y Élite. Tus tripulantes conservan su nivel con otro nombre: los Oficiales pasan a llamarse Veteranos y los Élite, Oficiales.',
    'A Élite no se llega contratando, solo ascendiendo. Cobra 225 ¢/sem y da el mayor bonus de su rol.',
    'La tripulación con el sueldo al día gana experiencia: +10 XP por cada día de misión y +2 XP por cada simulación de VR Training terminada.',
    'Al llegar a 100, 350 y 850 XP aparece la opción de ascender. Pide el rango de comandante del nivel y cuesta lo mismo que el sueldo nuevo, que se cobra a partir de entonces.',
    'Si no hay ¢ para un sueldo, el tripulante ya no se marcha. Se queda en su litera sin trabajar y su deuda sube cada día. Puedes pagarle la deuda y la semana siguiente de una vez, o despedirle sin pagarle: en el Sistema Madre, o al volver si estás de misión.',
    'En VR Training solo entrenan tu tripulación a bordo y los holoperfiles de serie; los antiguos tripulantes ya no aparecen. Quien no cobra puede jugar, pero no gana experiencia.',
  ]},
  {id:'ledger-2026-11', kind:'books', title:'Novedad: Contabilidad', lines:[
    'Una pestaña nueva en Spaceship con los próximos 7 días: lo que prevés ganar, los sueldos que se cobran y el saldo que quedaría. Cada cifra explica de dónde sale.',
    'Viene apagada. Actívala en Ajustes › Contabilidad.',
    'El aviso de impago de la tripulación sale siempre, en Nave: en rojo si un sueldo no llega ni con lo que sueles ganar, en ámbar si llega solo si ganas lo de siempre.',
  ]},
  {id:'missions-2026-11', kind:'mission', title:'Novedades: misiones sin plazo', lines:[
    'Las misiones ya no tienen plazo. Cada una es una distancia fija en puntos de esfuerzo: corta (30), media (60) o larga (90). Termina cuando la reúnes, tardes lo que tardes.',
    'La dificultad ya no sube los puntos que pide una misión: cambia la paga y el material. Hacer más tampoco agranda las misiones siguientes.',
    'Si llegas en los días que marca la misión (3, 4 o 7 desde que la aceptas), cobras un 25 % más. Si tardas más, no pasa nada: cobras lo normal.',
    'Las urgentes siguen igual: tienen plazo, pagan más y, si fallan, dañan la reputación.',
    'Los Motores suman un 6 % por nivel a lo que avanzas en las misiones sin plazo. En las urgentes siguen alargando el plazo máximo.',
    'Las misiones que ya tenías en marcha o en el tablón terminan con las reglas de antes.',
  ]},
  {id:'missions-threats-2026-11', kind:'mission', title:'Novedades: amenazas y escudo', lines:[
    'Cada misión sin plazo trae una amenaza según su tipo: piratas, lluvia de asteroides, radiación, fallos estructurales o saboteadores.',
    'Cada noche de misión, al cambiar de día, la amenaza golpea la nave: un 4 %, 6 % u 8 % de estado en un módulo según la dificultad. El día en que aceptas no hay impacto.',
    'Antes de cada impacto ya sabes si será fuerte: hace el doble de daño.',
    'Con el escudo bloqueas el próximo impacto. Después deja pasar dos impactos antes de poder usarlo otra vez, así que guárdalo para los fuertes. Desactivarlo no lo gasta.',
    'Ir despacio nunca hace fallar una misión: solo desgasta más la nave. Ingeniería reduce el daño y los módulos se reparan como siempre.',
    'Las misiones que ya tenías en marcha no tienen amenaza.',
  ]},
  {id:'missions-traits-2026-11', kind:'mission', title:'Novedades: rasgos de misión', lines:[
    'Las misiones sin plazo traen rasgos que cambian cuánto cuenta lo que haces para la misión. Las ¢, los méritos y el material de cada tarea o hábito no cambian.',
    'Fáciles: un rasgo a favor, como Viento solar (lo Difícil y lo Épico cuenta ×1,5) o Ventana de lanzamiento (lo primero de cada día cuenta ×2).',
    'Normales: un rasgo neutro o en contra, como Ruta de hábitos (los hábitos cuentan ×1,5 y las tareas ×0,5).',
    'Difíciles: dos rasgos en contra, como Blindado (lo Micro y lo Fácil cuenta la mitad), Regenerativo (una noche sin avance, la misión retrocede un 10 %), Tormenta iónica, Saqueadores o Artillería pesada.',
    'Los ves en el tablón antes de aceptar y en el panel de la misión. Los capítulos de historia no traen rasgos.',
  ]},
  {id:'missions-route-2026-11', kind:'mission', title:'Novedades: rutas por etapas', lines:[
    'Las misiones sin plazo se dividen en tramos de 10 puntos: la corta en 3, la media en 6 y la larga en 9. El primero siempre es directo.',
    'Al acabar cada tramo eliges el siguiente entre 3 cartas: Directo (sin sorpresas), Maniobra arriesgada (suma a tu avance un 20 % del tramo, pero el próximo impacto será fuerte), Yacimiento (un 20 % más largo, con 1 material más) o Parada técnica (un 20 % más larga, repara un 5 % el módulo más dañado y recarga el escudo).',
    'Elegir cambia la distancia total, así que también cuenta para la bonificación de rapidez.',
    'Nada se bloquea: si no eliges, lo que haces sigue sumando, y el tramo cuenta como Directo.',
    'Los capítulos de historia y las misiones que ya tenías en marcha no tienen tramos.',
  ]},
  {id:'missions-abilities-2026-11', kind:'mission', title:'Novedades: habilidades de la tripulación', lines:[
    'En las misiones sin plazo, cada rol con alguien a bordo trabajando tiene una habilidad. Las ves en el panel de la misión, en «Tripulación en misión».',
    'Ingeniería repara un 15 % el módulo más dañado. Pilotaje convierte el próximo impacto fuerte en normal. Intendencia hace que lo próximo que completes cuente ×2. Instrucción anula un rasgo adverso durante 24 h.',
    'Estas cuatro se recargan con el tiempo: 72 h con un aprendiz, 60 h con un veterano, 48 h con un oficial y 36 h con un élite.',
    'Una vez por misión: Mantenimiento recarga el escudo, Navegación suma 3 puntos de avance (también en los capítulos en grupo), Prospección suma 1 material a la recompensa y Comercio te adelanta parte de la paga.',
    'Usar una habilidad da 5 XP a quien la usa. Quien no cobra o no tiene contrato no puede usarla.',
  ]},
  {id:'vr-scenarios-2026-11', kind:'vr', title:'Novedad: escenarios nuevos en VR Training', lines:[
    'Cinturón de asteroides',
    'Luna helada',
    'Planeta desértico',
    'Peligro biológico',
  ]},
  // Fase D2: lo mínimo, para no estropear la sorpresa
  {id:'missions-events-2026-11', kind:'mission', title:'Novedad en las rutas', lines:[
    'En los puntos de ruta, a veces, algo os sale al paso. Estad atentos al panel de la misión.',
  ]},
  {id:'trader-advance-2026-12', kind:'mission', title:'Novedad: Anticipo', lines:[
    'La habilidad de Comercio en misión ya no es Buen contrato: ahora es Anticipo.',
    `Cobras ya el ${ADVANCE*100} % de los ¢ de la recompensa. Al terminar, se descuenta lo adelantado más un ${ADVANCE_FEE*100} %: en total cobras un ${Math.round(ADVANCE*ADVANCE_FEE*100)} % menos, pero tienes los ¢ cuando los necesitas.`,
    `Si abandonas la misión, devuelves el anticipo con su comisión. Si no te llega, pagas lo que tengas, la reputación queda dañada ${REP_DAYS} días y el resto queda como deuda: no podrás aceptar misiones del tablón hasta saldarla.`,
  ]},
  {id:'ship-sheet-2026-11', kind:'wear', title:'Novedades: Situación táctica primero y ficha del módulo', lines:[
    'En la pestaña Nave, la Situación táctica va ahora la primera: lo que pasa en el Sistema Madre, en la misión o en el salto se ve nada más entrar. Debajo va el esquema de la nave.',
    'Toca cualquier módulo del esquema para abrir su ficha: su nivel, lo que te da ahora y su estado.',
    'Los módulos dañados llevan una llave inglesa del color de su estado. Se reparan desde la ficha, en casa, en misión o en un salto. Si no llega el dinero, se repara lo que alcanza.',
    'Desde la ficha también vas al astillero a mejorar el módulo. En misión o en un salto, el astillero vuelve al terminar.',
    'Las reparaciones ya no están en el panel de la misión ni en las tarjetas del astillero: todo está en la ficha.',
  ]},
  {id:'missions-route-gain-2026-12', kind:'mission', title:'Cambio en las rutas: atajos y rodeos', lines:[
    'Lo que acorta el camino ahora suma puntos a tu avance: la Maniobra arriesgada y los atajos de los puntos de ruta se ven como «+ de avance» y la barra sube al momento.',
    'Lo que alarga el camino se ve como «más por hacer»: el tramo crece y lo que ya llevas hecho no se toca.',
    'Para terminar la misión cuenta igual que antes. Solo cambia cómo se ve.',
    'Al elegir carta, tocar otra opción cancela la confirmación de la anterior.',
  ]},
  {id:'missions-sizes-2026-12', kind:'mission', title:'Cambio en las misiones: más largas', lines:[
    'Las misiones nuevas del tablón son más largas: corta 30 puntos (antes 20), media 60 (antes 40) y larga 90, como antes.',
    'Pagan en proporción: la corta y la media, un tercio más.',
    'La bonificación de rapidez es más exigente: 2 días la corta, 4 la media y 6 la larga. Hay que ir a unos 10 puntos al día.',
    'Todos los tramos miden 10 puntos: la corta tiene 2, la media 4 y la larga 6. Hay más puntos de ruta donde elegir.',
    'Cada carta pesa menos: la Maniobra arriesgada suma 2 de avance, y el Yacimiento y la Parada técnica son 2 más por hacer, con 1 material o un 5 % de reparación.',
    'Las señales en los puntos de ruta salen algo menos y sus efectos son más suaves.',
    'Las misiones que ya tengas en marcha no cambian.',
  ]},
  {id:'hulls-2026-12', kind:'refit', title:'Novedad: el Muelle y los cascos', lines:[
    'Tu nave ya puede cambiar de casco. La de siempre se llama Faro, y hay seis más: el Halcón, la Sombra, el Halo, el Bastión, el Tridente y el Arca.',
    'El Halcón y la Sombra se desbloquean al llegar a Capitán de fragata. Los otros cuatro, al acabar la historia de su sistema: el Halo en el Umbral, el Bastión en Canopo, el Tridente en Betelgeuse y el Arca en Zeta Reticuli.',
    'Se cambia en el Sistema Madre, en la pestaña nueva Muelle. La nave pasa 1 día en el muelle orbital la primera vez (12 h si vuelves a un casco que ya has llevado) y mientras tanto no hay misiones ni viajes.',
    `Cada casco tiene su especialidad: +${Math.round(HULL_SPEC*100)} % de ¢ en las misiones sin plazo de un tamaño o de dos temas. El Faro es todoterreno.`,
    'Los módulos y la tripulación se quedan como están. Y cada casco tiene su carácter: lo notarás en la bitácora.',
  ]},
  {id:'hulls-dardo-mantis-mula-2026-12', kind:'refit', title:'Novedad: nuevas naves', lines:[
    'Mantis: al llegar a Capitán de fragata.',
    'Dardo: al llegar a Capitán de navío.',
    'Mula: al llegar a Comodoro.',
  ]},
  {id:'travel-2026-12', kind:'travel', title:'Novedad: viajes a otros sistemas', lines:[
    'Tu alianza ya puede salir del Sistema Madre y viajar a otros sistemas. Qué os espera allí, lo descubriréis al llegar.',
    'Cualquier miembro propone un viaje desde la vista de alianza. La votación dura 3 días y, si todos decís que sí, zarpáis en ese momento. El fundador tiene la última palabra. Quien dice que no o no vota se queda en el sistema y sale de la alianza.',
    'Si juegas solo, crea una alianza de uno: tu propuesta sale al momento.',
    'Desde el Sistema Madre se puede ir a cualquier sistema; desde los demás, solo se vuelve al Sistema Madre.',
    'Al zarpar, la misión en curso se cancela sin penalización y cobras la parte hecha. El salto dura unos días, y mientras dura no hay tablón, mercado ni astillero: prepárate antes de salir.',
  ]},
  {id:'start-view-2026-12', kind:'settings', title:'Novedad: elige con qué vista empieza la app', lines:[
    'Un ajuste nuevo en Ajustes › Inicio: «Empezar siempre en Commander».',
    'Viene apagado, así que la app sigue abriéndose en la última vista que usaste.',
    'Si lo enciendes, al entrar siempre verás Commander, estuvieras donde estuvieras al salir.',
  ]},
  {id:'market-prices-2026-12', kind:'market', title:'Cambio en el Mercado: precios con tendencia', lines:[
    'Los precios de los materiales ya no saltan al azar cada día: suben y bajan poco a poco, por rachas que duran unos días.',
    'Siguen moviéndose entre 15 y 40 ¢, con la misma media que antes. Lo que cambia es que ahora se puede ver venir una subida o una bajada.',
    'Cada material tiene en su tarjeta un gráfico con sus precios de los últimos 7, 14 o 30 días, y una etiqueta que dice si hoy está barato, normal o caro.',
    'Los precios de hoy han cambiado con este ajuste, así que pueden no coincidir con los que viste antes.',
  ]},
  {id:'missions-strikes-2026-12', kind:'mission', title:'Cambio en las misiones: impactos por tramos', lines:[
    'La amenaza ya no golpea cada noche: golpea a mitad de cada tramo. Una misión corta recibe 3 impactos, una media 6 y una larga 9, vayas rápido o despacio.',
    'En el panel de la misión ves a cuántos puntos está el próximo impacto y si será fuerte, para activar el escudo a tiempo.',
    `El escudo bloquea un impacto y después deja pasar ${SHIELD_GAP} antes de poder usarlo otra vez.`,
    `Las habilidades de la tripulación se recargan con tu avance en la misión, no con las horas: ${ABILITY_CD.join(', ')} puntos según el nivel (un tramo son 10). Moral alta anula el rasgo durante un tramo.`,
    'En los capítulos en grupo los impactos van con la barra de la alianza: cada uno recibe los mismos, 6 por capítulo (9 en el final), aporte quien aporte.',
    'Las misiones que ya tengas en marcha siguen con lo que llevan: el escudo y las habilidades quedan listos, y los impactos que ya quedaron atrás no se repiten.',
  ]},
  {id:'heal-areas-2026-12', kind:'wear', title:'Cambio en la nave: cada hábito cura su área', lines:[
    'Completar un hábito o una tarea cura solo el módulo de su área: el Observatorio, el Salón, el Taller o la Enfermería, si los tienes construidos. Lo que no tiene área ya no cura.',
    'Los módulos generales (Puente, Motores, Bodega, Antena y Camarotes) se reparan en su ficha, con ¢, y también con la Enfermería, la Reparación de emergencia de Ingeniería y las paradas técnicas.',
    `Las amenazas golpean más fuerte: ${HIT.easy} %, ${HIT.normal} % o ${HIT.hard} % según la dificultad, el doble si el impacto es fuerte. El escudo y la tripulación cuentan más que nunca.`,
    'Para que tus hábitos sigan cuidando la nave, ponles un área al editarlos.',
  ]},
  {id:'alliance-health-2026-12', kind:'travel', title:'Cambio en la alianza: la salud de cada nave', lines:[
    'En la alianza ya no se ve el progreso del día de cada uno: se ve la salud de su nave, el estado medio de sus módulos construidos.',
    'Toca la salud de la nave dañada de otro para repararla: se arreglan primero sus módulos más dañados.',
    'Desaparece el ajuste «Compartir mi progreso del día», y el porcentaje que estuviera guardado se borra.',
  ]},
  {id:'alliance-repair-2026-12', kind:'travel', title:'Novedad: repara la nave de un aliado', lines:[
    'En la alianza, las naves dañadas de los demás tienen un botón Reparar. Eliges cuánto pones y se reparan sus módulos más dañados.',
    'Cuesta lo mismo que reparar tu nave, con el descuento de tu Taller. Si su nave ya no lo necesita, se te devuelve el dinero.',
    'Se puede reparar aunque esté en misión. Le llega un aviso, y el chat de la alianza lo cuenta.',
  ]},
  {id:'no-urgent-2026-12', kind:'mission', title:'Cambio en las misiones: sin urgentes ni bonificación de rapidez', lines:[
    'Ya no hay misiones urgentes. Todas las misiones del tablón son sin plazo.',
    'Se acaba la bonificación de rapidez, también en los capítulos en grupo. Las pagas no cambian.',
    'Las misiones son más largas: 30, 60 o 90 puntos de esfuerzo, y los capítulos en grupo, 60 por persona (90 el final). Pagan lo mismo por punto.',
  ]},
  {id:'tiers-material-2026-12', kind:'market', title:'Cambio en el esfuerzo: tramos diarios y barra de material', lines:[
    'Cuanto más esfuerzo marcas en un día, menos vale cada punto a partir de cierta cantidad.',
    'El material ya no sale de cada cosa marcada: cada punto de esfuerzo llena la barra del material de su área, y al llenarla ganas uno. Lo difícil da más material que antes y lo fácil, menos.',
  ]},
  {id:'reactor-2026-12', kind:'settings', title:'Nuevo: el reactor', lines:[
    'Con el reactor, lo que marcas en Commander se guarda en la nave y lo liberas cuando quieras, de uno en uno o todo a la vez.',
    'Si prefieres cobrar al marcar, como antes, apágalo en Ajustes › Reactor.',
  ]},
  {id:'chapters-play-2026-12', kind:'travel', title:'Novedad: capítulos con reglas y señales en el Umbral', lines:[
    'Cada capítulo de la historia del Umbral trae su propia regla, la misma para todos los que van. Por ejemplo, Cerca del horizonte: todo cuenta ×1,5, pero hay un 50 % más de impactos. La ves al proponer el capítulo y en el panel de la misión. No se puede anular con Moral alta.',
    'Por el camino llegan señales escritas para cada capítulo: una a mitad de la barra de la alianza y dos en el final. Llegan a todos a la vez, y cada uno decide qué hace su nave. Lo que acorta suma a tu avance y lo que alarga lo resta.',
    'Los capítulos que ya estaban en marcha siguen como estaban.',
  ]},
  {id:'canopo-play-2026-12', kind:'mission', title:'Novedades: rasgos nuevos y capítulos de Canopo', lines:[
    'Cinco rasgos nuevos en las misiones del tablón. Contra reloj: el primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos, hasta ×0,5. Ruta diaria: los hábitos diarios cuentan ×2 y todo lo demás, la mitad. Veta rica: +1 material cada 15 puntos de avance.',
    'Y dos adversos, que Moral alta puede anular: Escudos restringidos (tras bloquear, el escudo deja pasar 6 impactos en vez de 3) e Impactos duros (cada impacto hace un 50 % más de daño).',
    'Los capítulos de Canopo traen ahora su regla y sus señales, como los del Umbral. El final trae dos reglas a la vez: Escudos restringidos y Arena en los motores.',
  ]},
  {id:'zeta-play-2026-12', kind:'travel', title:'Novedad: capítulos de Zeta Reticuli con reglas y señales', lines:[
    'Los diez capítulos de Zeta Reticuli traen ahora su regla y sus señales, como los del Umbral y Canopo. Por ejemplo, Tormentas de Brumal: cada caída de un hábito negativo resta sus puntos a tu parte del capítulo.',
    'El final, La última esclusa, trae dos reglas a la vez: El reactor cuenta los minutos (el primer día todo cuenta ×1,5, y cada día que pasa, 0,25 menos) y Algo en el tren de aterrizaje (cada impacto hace un 50 % más de daño).',
    'Los capítulos que ya estaban en marcha siguen como estaban.',
  ]},
  {id:'betelgeuse-play-2026-12', kind:'travel', title:'Novedad: capítulos de Betelgeuse con reglas y señales', lines:[
    'Los diez capítulos de Betelgeuse traen ahora su regla y sus señales. Por ejemplo, Lo que queda en Trigal: +1 material a la recompensa cada 15 puntos de tu avance.',
    'El final, Lo que nadie debía saber, trae dos reglas a la vez: Patrullas de Aldane (los impactos fuertes salen del 30 % al 50 %) y El resplandor (tras bloquear, el escudo deja pasar 6 impactos en vez de 3).',
    'Los capítulos que ya estaban en marcha siguen como estaban.',
  ]},
  {id:'navigation-2026-12', kind:'mission', title:'Cambio en la tripulación: Navegación', lines:[
    'Navegación ya no sube los ¢ al cobrar misiones. Ahora acorta el rodeo del Yacimiento: un tramo de 10 puntos mide 11,5, 11 o 10,5 según el nivel, en vez de 12. Con un Élite, además, salen las cuatro cartas en cada punto de ruta.',
    'Su habilidad pasa a ser Recalcular rumbo: cambia el tramo en curso por cualquier otro tipo, aunque no saliera en las cartas. Por ejemplo, a Parada técnica si el próximo impacto te va a pillar con la nave dañada. Se recarga con tu avance, como Ingeniería o Pilotaje.',
    'En los capítulos de historia no hay tramos, así que no hay habilidad de Navegación.',
    'Los navegantes también acortan los saltos: cada nave que zarpa con la alianza resta un 2, 3, 4 o 5 % al salto de todos, según su mejor navegante, hasta un 15 %. Por ejemplo, un salto a Zeta (3 días) con un Élite y un Veterano llega 5,8 h antes. Si saltas por tu cuenta, cuenta solo el tuyo.',
  ]},
  {id:'market-cap-2026-12', kind:'market', title:'Cambio en el mercado: compras por día', lines:[
    'En cada sistema puedes comprar como mucho 10 unidades de cada material al día. Cada tarjeta del mercado dice cuántas quedan hoy.',
    'Vender sigue sin tope.',
    'Antes, comprar barato en un sistema y vender caro en otro daba dinero sin fin, y crecía con todo lo que tuvieras.',
  ]},
  {id:'reactor-rush-2026-12', kind:'settings', title:'Cambio en el reactor: Contra reloj', lines:[
    'Con Contra reloj (y Puerto en llamas, El reactor cuenta los minutos, Antes del polvo y Antes de que calle), lo que liberas del reactor cuenta según el día en que lo marcaste, no el día en que lo liberas.',
    'Lo marcado antes de aceptar la misión cuenta ×0,5, como lo que llega tarde. Antes, guardar una semana y soltarla el primer día completaba la misión de golpe.',
    'En una carrera en grupo de la historia, lo marcado antes del día de salida no mueve la barra. Sigue dando ¢, material y méritos.',
    'En las demás misiones no cambia nada: guardar en el reactor para cerrar una misión sigue funcionando.',
  ]},
  {id:'known-routes-2026-12', kind:'travel', title:'Novedad: rutas conocidas', lines:[
    'Cuando tu alianza ha ido y vuelto a un sistema, la ruta queda conocida y desde entonces el salto es mucho más corto. Si fundas una alianza, te llevas las rutas que conocías.',
    'En el Mercado puedes comprar hasta 10 unidades de cada material por sistema y día. Vender no tiene tope.',
  ]},
  {id:'ship-order-2026-12', kind:'settings', title:'Cambio en Spaceship: el esquema de la nave, primero', lines:[
    'En Spaceship, el esquema de la nave va ahora el primero y la situación táctica debajo.',
    'Si prefieres el orden de antes, enciende «Situación táctica arriba» en Ajustes › Spaceship.',
  ]},
  {id:'starport-2026-12', kind:'settings', title:'Novedad: Starport', lines:[
    'Hay un tercer botón junto a Commander y Spaceship: Starport, el puerto del sistema en el que está tu nave.',
    'El astillero, el mercado y el tablón de tripulantes se han mudado allí. En Spaceship quedan la nave, el tablón de misiones o la misión en curso, la tripulación a bordo y la hoja de servicios.',
    'El Muelle ya no es una pestaña aparte: los cascos están en el Astillero, debajo de los módulos.',
    'Mientras cambias de casco, el mercado y los tripulantes siguen abiertos. El astillero vuelve cuando termina el cambio.',
  ]},
  {id:'flagship-2026-12', kind:'flagship', title:'Novedad: la nave insignia de la alianza', lines:[
    'Cada alianza puede tener su nave insignia. La encarga el fundador en Spaceship › Alianza, eligiendo uno de tres cascos: Baluarte, Pica o Albatros. El casco no se cambia después.',
    `Se construye entre todos en el astillero del Sistema Madre, en cuatro etapas (quilla, casco, motores y sistemas): ${fmtN(FLAGSHIP_BUILD.reduce((n,x)=>n+x.mc,0))} ¢ en total. Cada uno aporta lo que quiere; si pones más de lo que falta, se te devuelve el resto. Nadie ve cuánto ha puesto cada uno.`,
    'Al botarla viaja hasta la alianza y se abren sus salas: el Hangar (cambiar de casco donde esté la alianza, con menos horas en el muelle), la Academia (más XP para la tripulación con contrato), la Astrometría (saltos de la alianza más cortos) y el Puente (la historia y la flota de la alianza).',
    'A bordo tendrás tu oficial de enlace: eliges su tono y su nombre, y te cuenta en el chat de la alianza lo que pasa en la nave.',
  ]},
  {id:'sin-tramos-fatiga-sobrecarga-2026-12', kind:'settings', title:'Cambio en el esfuerzo y la nave: sin tramos, fatiga y sobrecarga', lines:[
    'Cada punto de esfuerzo vale completo todo el día: se quitaron los tramos diarios y la rebaja del 20 % por marcar mucho.',
    'Mejorar los módulos cuesta ahora más ¢ y más material en los niveles altos.',
    'La tripulación se cansa al llegar a 15 pts de esfuerzo pagado en el día: sus bonos y habilidades se apagan hasta el cambio de día. Puedes pagar horas extra una vez al día, por una jornada de sueldo de la tripulación activa, para mantenerlos hasta mañana. Los pagos, la XP, los sueldos y la misión no se detienen.',
    'El avance de misión también sobrecarga la nave: el primer golpe llega a los 20 pts en un día y después uno cada 10. Cada golpe quita un 5 % (menos con Ingeniería) a un módulo general construido, con rotación. Deshacer ese avance el mismo día lo revierte y la misión nunca se detiene.',
  ]},
  {id:'equilibrio-cascos-materiales-2026-12', kind:'market', title:'Novedad: cascos, materiales y mercado', lines:[
    'Cada casco tiene ahora Blindaje y Maniobra con ventajas y contrapartidas; el Faro queda neutro.',
    'Los materiales se usan en el primer montaje de cascos y en los niveles 3–5 de módulos generales; el remontaje sigue costando solo ¢.',
    'Los precios de los materiales varían según la demanda: comprar sube el precio y vender lo baja.',
    'Y otros ajustes menores de equilibrio.',
  ]},
  {id:'equilibrio-ajustes-2026-12', kind:'refit', title:'Más ajustes para mejorar el equilibrio del juego', lines:[
    'Se han afinado los minerales y XP que dan las misiones',
    'Se ha nerfeado la habilidad de un solo uso de Mantenimiento (ahora: «Puenteo del escudo»)',
    'Se han ajustado las ventajas y desventajas de los cascos',
    'El tiempo de cambio de casco se ha reducido a la mitad',
    'Otros pequeños ajustes',
  ]},
  {id:'mission-view-2026-12', kind:'mission', title:'Novedad: rediseño de la interfaz de misión', lines:[
    'La misión en curso es más corta de leer: arriba quedan el avance por tramos, el tramo en curso, el próximo impacto con el escudo y los rasgos. Las decisiones pendientes, como las cartas del punto de ruta o una habilidad lista, siguen a la vista.',
    'La recompensa, los efectos de los rasgos, la amenaza, la sobrecarga y las reglas pasan a «Detalles de la misión», plegado hasta que lo necesitas.',
  ]},
  {id:'traits-storm-weakspot-2026-12', kind:'mission', title:'Cambios en los rasgos de misión', lines:[
    'Tormenta iónica: cada hábito sin cumplir resta ahora la mitad de sus puntos a la misión al cerrar el día. Los pospuestos o saltados no restan.',
    'Nuevo rasgo adverso, Punto débil: los impactos dan siempre en el módulo más dañado que aún funcione.',
  ]},
  {id:'put-off-habits-2026-12', kind:'settings', title:'Novedad: deja un hábito para mañana', lines:[
    'En el menú ⚙ de un hábito que toca hoy puedes elegir «Dejar para mañana» o, si mañana ya toca, «Saltar hoy». Con «Volver a hoy» lo deshaces.',
    'Conservas la racha y la nave se desgasta la mitad que si no lo cumples.',
  ]},
  {id:'ship-work-2026-12', kind:'travel', title:'Novedad: rutina de salto', lines:[
    'Hasta ahora, lo que hacías durante un salto se acumulaba en el reactor y, al llegar, podía completar de golpe la primera misión. Con la rutina de salto, ese esfuerzo se aprovecha durante el viaje.',
    `Funciona como una misión: lo que liberas del reactor durante el salto llena la barra «Rutina de salto». Con el reactor apagado, se llena al marcar. Cada ${WORK_PTS} puntos recibes un beneficio al azar, sin repetir: material, una puesta a punto, mejor paga en tu primera misión o experiencia para la tripulación. Hasta ${WORK_MAX} por salto.`,
    'Al llegar se libera solo todo lo que hayas marcado durante el viaje, sin cansar a la tripulación. Lo que guardaste antes de zarpar se queda en el reactor.',
    `Cada punto que sobre en la barra se convierte en ${WORK_LEFT_MC} ¢.`,
  ]},
  {id:'hulls-redesign-2026-12', kind:'refit', title:'Novedad: cascos y naves insignia, rediseñados', lines:[
    'Aprovechando las capacidades del nuevo modelo Opus 5.6, se han rediseñado todos los cascos y las tres naves insignia: Baluarte, Pica y Albatros.',
    'Los cascos tienen ahora más volumen y detalle, y las toberas se encienden cuando la nave está en marcha.',
    'Solo cambia el aspecto: las especialidades, el Blindaje, la Maniobra y los precios siguen igual.',
  ]},
  {id:'flagship-hulls-2026-12', kind:'flagship', title:'Novedad: tres cascos más para la nave insignia', lines:[
    'La nave insignia de la alianza tiene ahora seis cascos para elegir. A Baluarte, Pica y Albatros se suman tres:',
    'Goleta: un casco esbelto con tres pares de velas solares.',
    'Ariete: un martillo blindado con su escudo por delante.',
    'Ciudadela: un acorazado escalonado con cuatro bahías en los costados.',
    'Si vuestra alianza ya había encargado la suya, el fundador puede cambiarla una sola vez, gratis y al momento, cuando esté botada. Se elige en Spaceship › Alianza › Insignia, y también vale quedarse con la actual.',
    'Todos los cascos dan lo mismo: solo cambia cómo se ve la nave. Al cambiarla se conservan el nombre y las salas.',
  ]},
  {id:'cantina-2026-12', kind:'crew', title:'Novedad: la cantina y la cocina', lines:[
    'En Starport hay una pestaña nueva: Cantina. Cada puerto tiene la suya, con tres vecinos fijos que cuentan cosas del lugar. Cada día hay dos.',
    'Para oírlos se paga una ronda, una vez al día en cada puerto: 5 ¢, salvo en Canopo, donde el agua es más cara. Si no te llega, invita la casa.',
    'Algunas historias dependen de los capítulos que has vivido, y a veces alguien comenta lo último que habéis hecho.',
    'Con el puerto cerrado, pásate por la cocina, en Spaceship › Nave. Es gratis, y allí manda Tizón, el cocinero.',
  ]},
  {id:'crew-tab-2026-12', kind:'crew', title:'Cambio en Spaceship: la pestaña Tripulación', lines:[
    'Nave era demasiado larga. La tripulación a bordo y la cocina tienen ahora su propia pestaña en Spaceship: Tripulación. Está siempre, también en misión.',
    'La Contabilidad está dentro, en Cuentas. Se enciende y se apaga en Ajustes › Contabilidad, como antes.',
    'Un punto rojo en la pestaña avisa de que un sueldo no va a llegar. Uno ámbar, de que va justo o de que la tripulación está cansada.',
    'En misión, las habilidades siguen en Nave. Si la tripulación se cansa, allí mismo puedes pagar las horas extra.',
  ]},
];
// El catálogo de misiones vive en missions.js (MISSIONS).
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map(m=>[m.id,m]));
// Lo recién marcado se queda en su sitio RECENT_MS antes de irse a Completados:
// da tiempo a ver que se marcó y a desmarcarlo si fue sin querer. Es el mismo
// margen que espera la cola de TaskHero, así que lo que aún se ve marcado no ha
// salido. La hora va en la recompensa (g.at), y por eso vale también al recargar
// o al marcar en otro dispositivo. Libres y negativos no se pliegan nunca: se
// tocan varias veces al día.
export const RECENT_MS = 15e3;
