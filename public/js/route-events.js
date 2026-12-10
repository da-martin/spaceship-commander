/* Eventos de los puntos de ruta (docs/plan-misiones-rutas.md, fase D2). Solo datos.
 * Al cruzar un punto de ruta, a veces llega uno: un texto con varias opciones.
 * - `needs: 'threat'`: solo sale en misiones con amenaza (usa el escudo o los impactos).
 * - `after: [sistema, final]`: solo sale si tu alianza cerró la historia de ese sistema con
 *   ese final (`state.ship.endings`; docs/plan-aqueron.md), en cualquier sistema y con la
 *   mitad de peso que los demás al sortear (EVENT_RARE_W). No se anuncia en ninguna parte.
 * - Opción con `role`: solo se puede elegir con alguien de ese rol a bordo trabajando.
 * - `fx`: efectos al elegirla. `chance`: {p, role?, ok, ko, okTxt?, koTxt?}; el nivel del
 *   mejor tripulante de `role` sube `p` (EVENT_ROLE_BONUS por nivel, hasta EVENT_P_MAX).
 * - `txt`: lo que se cuenta en la bitácora al elegirla.
 * Efectos: dist (+ alarga el tramo en curso; − suma esos puntos al avance), mats (± materiales a la recompensa), mc (± ¢ a la
 * recompensa), repair (% al módulo más dañado), damage (% a un módulo), shield (escudo listo),
 * heavy (próximo impacto fuerte o normal), crewXp (XP a la tripulación que trabaja).
 * Cada evento tiene al menos una opción sin rol. */
export const ROUTE_EVENTS = [
  {id:'beacon', title:'Baliza de socorro', text:'Una cápsula de emergencia emite una señal débil.', opts:[
    {label:'Desviarse a recogerla', fx:{dist:2, mats:1, crewXp:20}, txt:'Los supervivientes suben a bordo agradecidos.'},
    {label:'Que los novatos dirijan el rescate', role:'instructor', fx:{dist:2, mats:1, crewXp:40}, txt:'El rescate sale de manual, y la tripulación aprende.'},
    {label:'Seguir el rumbo', fx:{}, txt:'La señal se apaga a popa.'},
  ]},
  {id:'anomaly', title:'Anomalía gravitatoria', text:'Una distorsión curva el espacio delante de la nave.', opts:[
    {label:'Usarla de atajo', role:'navigator', fx:{dist:-3}, txt:'La nave sale despedida en la dirección correcta.'},
    {label:'Rodearla', fx:{dist:1}, txt:'Un rodeo largo, pero seguro.'},
    {label:'Atravesarla a ciegas', chance:{p:0.5, role:'pilot', ok:{dist:-3}, ko:{damage:5},
      okTxt:'La anomalía os escupe mucho más adelante.', koTxt:'El casco cruje al atravesarla.'}},
  ]},
  {id:'smugglers', title:'Contrabandistas', text:'Una nave sin bandera ofrece material «sin preguntas».', opts:[
    {label:'Regatear', role:'trader', fx:{mats:1, mc:-15}, txt:'Acaban cediendo, a regañadientes.'},
    {label:'Pagar lo que piden', fx:{mats:1, mc:-20}, txt:'Caro, pero el material es bueno.'},
    {label:'Rechazar', fx:{}, txt:'La nave sin bandera se pierde en la oscuridad.'},
  ]},
  {id:'reactor', title:'Avería en el reactor', text:'Una alarma: el reactor pierde presión.', opts:[
    {label:'Repararla sobre la marcha', role:'engineer', fx:{}, txt:'Ingeniería la tiene controlada en minutos.'},
    {label:'Parar a repararla', fx:{dist:2}, txt:'Horas de trabajo con los motores parados.'},
    {label:'Seguir forzándolo', chance:{p:0.6, ok:{}, ko:{damage:10},
      okTxt:'La presión se estabiliza sola.', koTxt:'Algo se funde en la sala de máquinas.'}},
  ]},
  {id:'wreck', title:'Pecio a la deriva', text:'Un carguero muerto gira despacio con la bodega abierta.', opts:[
    {label:'Sondearlo antes de entrar', role:'prospector', fx:{mats:1}, txt:'El sondeo marca justo dónde buscar.'},
    {label:'Abordarlo', chance:{p:0.6, ok:{mats:1}, ko:{damage:5},
      okTxt:'La bodega aún guarda carga útil.', koTxt:'Un mamparo cede y golpea la nave al soltarse.'}},
    {label:'Dejarlo atrás', fx:{}, txt:'El pecio sigue girando, solo.'},
  ]},
  {id:'micrometeors', title:'Lluvia de micrometeoritos', text:'Un enjambre de partículas cruza la ruta.', opts:[
    {label:'Esquivarla', role:'pilot', fx:{}, txt:'Pilotaje se cuela entre los huecos sin un rasguño.'},
    {label:'Rodearla', fx:{dist:1}, txt:'Un rodeo largo, pero seguro.'},
    {label:'Atravesarla', fx:{damage:5}, txt:'El casco suena como granizo.'},
  ]},
  {id:'plasma', title:'Corriente de plasma', text:'Un río de plasma solar corre en tu dirección.', opts:[
    {label:'Calcular la entrada', role:'navigator', fx:{dist:-2}, txt:'La corriente os empuja justo hacia donde vais.'},
    {label:'Dejarse llevar', chance:{p:0.5, ok:{dist:-2}, ko:{dist:1},
      okTxt:'La corriente os lleva hacia donde vais.', koTxt:'La corriente gira y os aparta del rumbo.'}},
    {label:'Evitarla', fx:{}, txt:'El plasma pasa de largo.'},
  ]},
  {id:'customs', title:'Patrulla aduanera', text:'Una patrulla ordena detenerse para una inspección.', opts:[
    {label:'Negociar', role:'trader', fx:{mc:-5}, txt:'Una tasa simbólica y podéis seguir.'},
    {label:'Pagar la tasa', fx:{mc:-15}, txt:'La patrulla cobra y se aparta.'},
    {label:'Pasar la inspección', fx:{dist:1}, txt:'Revisan hasta el último compartimento.'},
  ]},
  {id:'settlers', title:'Colonos sin suministros', text:'Un asentamiento pide ayuda por radio.', opts:[
    {label:'Darles 1 material de la recompensa', fx:{mats:-1, crewXp:30}, txt:'Los colonos no lo olvidarán.'},
    {label:'Repartir lo que sobra en la despensa', role:'quarter', fx:{crewXp:20}, txt:'Intendencia encuentra raciones de sobra.'},
    {label:'Seguir', fx:{}, txt:'La radio vuelve a quedarse en silencio.'},
  ]},
  {id:'station', title:'Estación abandonada', text:'Una estación vacía, con los muelles aún operativos.', opts:[
    {label:'Atracar y aprovechar piezas', fx:{dist:1, repair:5}, txt:'Algunas piezas aún sirven.'},
    {label:'Desmontar lo que sirva', role:'engineer', fx:{dist:1, repair:15}, txt:'Ingeniería sabe exactamente qué llevarse.'},
    {label:'Pasar de largo', fx:{}, txt:'Las luces de la estación se pierden a popa.'},
  ]},
  {id:'ambush', title:'Emboscada', text:'Ecos en el radar: alguien te espera.', needs:'threat', opts:[
    {label:'Salir a toda máquina', role:'pilot', fx:{heavy:false}, txt:'Pilotaje os saca de su alcance.'},
    {label:'Escudos auxiliares', role:'medic', fx:{shield:true}, txt:'Mantenimiento redirige energía a los escudos.'},
    {label:'Plantar cara', chance:{p:0.5, ok:{mc:30}, ko:{heavy:true},
      okTxt:'Se retiran y dejan algo de botín.', koTxt:'Se retiran, pero volverán con más fuerza.'}},
  ]},
  {id:'peddler', title:'Mercader ambulante', text:'Un comerciante solitario abre su bodega.', opts:[
    {label:'Comprar repuestos', fx:{mc:-20, repair:10}, txt:'Repuestos de segunda mano, pero sirven.'},
    {label:'Venderle chatarra', role:'trader', fx:{mc:15}, txt:'Comercio le vende hasta los tornillos sueltos.'},
    {label:'Seguir', fx:{}, txt:'El mercader os despide con la mano.'},
  ]},
  {id:'transmission', title:'Transmisión sin origen', text:'La radio capta una voz que repite el nombre de tu nave. La marca de tiempo del mensaje es de dentro de tres días.', opts:[
    {label:'Responder', chance:{p:0.5, role:'navigator', ok:{dist:-3}, ko:{dist:2},
      okTxt:'La voz dicta unas coordenadas. Llevan a un atajo.', koTxt:'La voz dicta unas coordenadas. No llevan a ninguna parte.'}},
    {label:'Grabarla y estudiarla con la tripulación', role:'instructor', fx:{crewXp:30}, txt:'Nadie se pone de acuerdo sobre lo que dice.'},
    {label:'Apagar la radio', fx:{}, txt:'El silencio dura el resto del tramo.'},
  ]},
  {id:'companion', title:'Lo que os acompaña', text:'Por la ventanilla de babor se ve una forma tenue que mantiene vuestra velocidad. A veces parece un casco; a veces, solo luz. Los sensores insisten en que ahí no hay nada.', opts:[
    {label:'Acercarse', chance:{p:0.4, role:'pilot', ok:{dist:-3}, ko:{damage:10},
      okTxt:'La forma se disuelve y, cuando volvéis en vosotros, la nave está más adelante.', koTxt:'Algo os atraviesa el casco sin hacer ruido.'}},
    {label:'Seguirla a distancia', role:'navigator', fx:{dist:-1, crewXp:20}, txt:'Os lleva por una ruta que no aparece en ninguna carta.'},
    {label:'Apagar motores y esperar a que se vaya', fx:{dist:1}, txt:'Cuando volvéis a mirar, ya no está.'},
  ]},
  {id:'seven-minutes', title:'Siete minutos', text:'Todos los sistemas se apagan a la vez. Cuando vuelven, el reloj de a bordo se ha adelantado siete minutos y nadie recuerda qué pasó.', opts:[
    {label:'Revisar la nave de arriba abajo', fx:{dist:1, repair:5}, txt:'No falta nada. Algo, incluso, está mejor que antes.'},
    {label:'Buscar el origen en los registros', role:'engineer', chance:{p:0.5, ok:{mc:30}, ko:{},
      okTxt:'Hay datos que alguien pagará bien.', koTxt:'Los registros de esos siete minutos están vacíos.'}},
    {label:'Seguir como si nada', chance:{p:0.7, ok:{}, ko:{damage:5},
      okTxt:'Todo funciona. Casi demasiado bien.', koTxt:'Un módulo no ha vuelto igual.'}},
  ]},
  // Lo que deja cada final de Aquerón (docs/plan-aqueron.md, «Lo que cambia cada final»).
  {id:'shore-ship', title:'Una nave de la orilla', after:['aqueron','abrir'], text:'Una nave sin luces aparece en el radar y se coloca a vuestro lado, a vuestra misma velocidad. No lleva nombre ni bandera. Por la radio llega una voz tranquila que pide que contestéis.', opts:[
    {label:'Seguirla', chance:{p:0.6, role:'pilot', ok:{dist:-3}, ko:{dist:-3, damage:10},
      okTxt:'Os lleva por una ruta que no sale en ninguna carta, y os deja justo donde ibais.', koTxt:'Os lleva por una ruta que no sale en ninguna carta. Llegáis antes, pero algo ha rozado el casco por el camino.'}},
    {label:'Contestar a su llamada', chance:{p:0.5, ok:{mats:2}, ko:{damage:15},
      okTxt:'La voz da las gracias. Antes de apagarse del radar, la nave suelta una carga a vuestro lado.', koTxt:'En cuanto contestáis, la nave se apaga del radar y algo golpea el casco. Quien habló por la radio tarda horas en volver a decir nada.'}},
    {label:'No contestar', fx:{}, txt:'La nave se aleja despacio. Durante el resto del tramo sigue en el radar, cada vez más lejos, pero no llega a desaparecer.'},
  ]},
  {id:'seal-cracks', title:'Grietas en el silencio', after:['aqueron','sellar'], text:'La radio capta un susurro muy débil en la frecuencia de la nave, como algo que empuja desde el otro lado. No se entiende lo que dice. Solo que insiste.', opts:[
    {label:'Reforzar el sello con lo que haya a bordo', fx:{mc:-15, crewXp:25}, txt:'La tripulación quema repuestos para emitir en esa frecuencia el silencio más largo que puede. Al amanecer, el susurro se ha callado.'},
    {label:'Parar a reforzar el sello', fx:{dist:2, crewXp:25}, txt:'Motores parados y nadie habla en toda la noche. Al amanecer, el susurro se ha callado.'},
    {label:'Ignorarlo', fx:{}, txt:'Nadie lo comenta. Esa noche, en el diario de a bordo, aparece una línea que nadie ha escrito: «Todavía no».'},
  ]},
];
export const ROUTE_EVENT_BY_ID = Object.fromEntries(ROUTE_EVENTS.map(e=>[e.id,e]));
export const EVENT_FX = ['dist','mats','mc','repair','damage','shield','heavy','crewXp'];
