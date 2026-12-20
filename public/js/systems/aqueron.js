/* Aquerón: el sistema oculto (docs/plan-aqueron.md). La ficha del sistema
 * (como las de systems.js) y la señal: la tarjeta que se descubre en la lista de
 * destinos con las pistas, una etapa por pista (core/aqueron.js). Los capítulos
 * 1 a 7 están en `story`; el 8, el final, tiene dos versiones en `endings`
 * (sellar o abrir) y se elige con una carrera (src/alliance.js, ENDINGS): cada
 * versión lleva `lost`, lo que lee quien iba a ella si el otro grupo llega antes,
 * y `verb` y `did`, para el botón («Sellar») y el aviso del chat («han sellado Aquerón»).
 * `after`: lo que cambia cada final (el que ganó la alianza): `intro`, la llegada al
 * sistema (core/travel.js), y en la tarjeta de la señal, `senal` y `desc`; con
 * `drift`, las cifras de las coordenadas cambian cada día (core/aqueron.js).
 * Cada capítulo y cada versión del final traen su regla de historia (`traits`) y sus
 * señales (`events`, core/beats.js); las dos versiones, con el mismo efecto: es una carrera.
 * `port: false`: allí no hay muelles. Rigen las reglas de estar en misión (sin
 * mercado, astillero ni tripulantes nuevos; ver `inPort` en core/missions.js).
 * Solo se salta con las cuatro pistas (core/aqueron.js y canJump en src/alliance.js).
 *
 * Las pistas se pueden reunir en cualquier orden: los textos de las etapas 1 a
 * 3 no nombran ninguna en concreto (un test lo comprueba). La 4 ya las tiene todas.
 *   name, code — lo que pone la tarjeta: el nombre y el código del destino
 *   salto      — si el ordenador de a bordo ha podido calcular el salto
 *   senal      — cómo llega la señal, según el escáner
 *   groups     — cuántos grupos de `coords` se leen ya (los demás, «···»)
 *   erased     — si a los grupos leídos les faltan cifras, distintas cada día
 *   desc       — el texto de la tarjeta
 *   quote      — si la tarjeta y la entrada de la bitácora llevan la cita
 *   log        — la entrada de la bitácora al llegar a la etapa */
export default {
  id:'aqueron', name:'Aquerón', art:'',
  quote:'Abandonad toda esperanza, los que entráis.',
  desc:'Un sistema sin estrella al otro lado de todos los mapas: un hueco negro, un río de polvo que lo rodea y naves quietas en la orilla. Allí no hay muelles, ni mercado, ni nadie más. Quien va, va con lo que lleva a bordo.',
  days:5, port:false, inhabited:false,
  knownDays:1,   // por ruta conocida, 24 h y no un 10 % (docs/plan-rutas-conocidas.md): es un sistema especial
  travel:[
    'La nave salta hacia unas coordenadas que no tienen nombre en ninguna carta. El ordenador de a bordo pide confirmar el rumbo tres veces. A la tercera, alguien tarda en pulsar el botón.',
    'Las estrellas de popa se apagan una a una, como si alguien fuera cerrando ventanas. Nadie lo comenta. En la cocina, las conversaciones bajan de volumen sin que nadie lo haya pedido.',
    'A medianoche, la radio capta una respiración en la frecuencia de la nave. Dura once segundos. Por la mañana, el registro de comunicaciones no la tiene guardada, pero quien estaba de guardia no ha vuelto a dormir.',
    'Durante el desayuno, la tripulación descubre que todos han soñado lo mismo: una orilla, agua quieta y alguien esperando de pie. Nadie dice quién era. Desde esa noche, las luces del pasillo se quedan encendidas.',
    'Delante ya no hay estrellas, solo un círculo más negro que el negro y, a su alrededor, una banda de polvo que se mueve despacio, como un río. Los sensores dicen que no hay nadie. Por la ventanilla se ven luces.',
  ],
  intro:'Al salir del salto, ningún sol enciende las pantallas. En el centro del sistema hay un hueco, una ausencia redonda donde debería haber una estrella, y a su alrededor gira despacio una banda de polvo gris que la tripulación ya llama el río. Es la única luz, y no calienta. Ninguna baliza saluda, ninguna frecuencia responde, y el ordenador de a bordo tarda en encontrar algo que medir. En la orilla del río, todavía lejos, algo refleja la luz como el casco de una nave.',
  // Por ruta conocida (docs/plan-rutas-conocidas.md): el resumen del viaje al zarpar y la llegada corta.
  known:{go:'La nave salta hacia Aquerón. El rumbo ya está guardado, pero el ordenador de a bordo vuelve a pedir confirmación tres veces. Nadie pregunta por qué.',
    arrive:'Ninguna baliza saluda. El hueco sigue en el centro y el río gira despacio a su alrededor. Las luces del pasillo se quedan encendidas.'},
  coords:'417 293 801 066',
  after:{
    sellar:{senal:'apagada',
      desc:'La señal se apagó. Nadie en el puerto la ha vuelto a oír.',
      intro:'Al salir del salto, todo está donde lo dejasteis: el hueco en el centro, el río alrededor y las naves de la orilla, a oscuras. Pero el río ya no gira. El polvo cuelga quieto bajo la nave, como si alguien hubiera parado el tiempo a medio paso, y la radio no capta ni siquiera el ruido de fondo. En el muelle del Barquero no hay nadie. En la orilla, delante de cada nave, sigue habiendo una moneda.',
      known:{arrive:'El río sigue quieto y la radio, muda. En la orilla, delante de cada nave, sigue habiendo una moneda.'}},
    abrir:{senal:'llama', drift:true,
      desc:'La señal ya no susurra: llama.',
      intro:'Al salir del salto, la orilla del río está llena de luces. Las naves que estaban quietas tienen encendidas las luces de posición, todas, y algunas ya no están donde estaban. La radio no calla: decenas de voces se cruzan en la frecuencia de la nave, y de vez en cuando alguna dice vuestro nombre. En el muelle del Barquero, la barca sigue amarrada, vacía.',
      known:{arrive:'La orilla sigue llena de luces y la radio no calla. Alguna voz vuelve a decir vuestro nombre.'}},
  },
  signal:[
    {name:'Señal sin identificar', code:'???', salto:'sin calcular', senal:'sin origen', groups:0,
     desc:'Algo en los registros de la nave no cuadra. Hay una señal que nadie sabe de dónde viene, y desaparece cada vez que alguien intenta rastrearla.',
     log:{title:'Una señal sin origen',
       story:'Desde el último informe, el ordenador de a bordo registra algo que no sabe clasificar: una señal débil, sin origen, que se apaga en cuanto alguien intenta rastrearla. En la lista de destinos ha aparecido una entrada nueva. Nadie a bordo la ha añadido.'}},
    {name:'«Aquerón»', code:'AQR', salto:'sin calcular', senal:'intermitente', groups:1,
     desc:'Una señal que no sale en ningún mapa. A bordo la llaman Aquerón, como el río que cruzan los muertos en los cuentos viejos, pero nadie recuerda quién empezó a llamarla así.',
     log:{title:'Un nombre para la señal',
       story:'Nadie sabe quién empezó. Una noche, en la cocina, alguien llamó Aquerón a la señal, como el río que cruzan los muertos en los cuentos viejos. Era una broma, pero nadie se rió, y desde entonces a bordo nadie lo llama de otra forma.'}},
    {name:'Aquerón', code:'AQR', salto:'sin calcular', senal:'intermitente', groups:3, erased:true, quote:true,
     desc:'Los rumores ya tienen coordenadas, pero cada mañana les faltan cifras, siempre distintas. Alguien no quiere que lleguéis.',
     log:{title:'Las cifras que faltan',
       story:'Los rumores ya tienen coordenadas. El ordenador de a bordo las guarda cada noche, y cada mañana faltan cifras, siempre distintas, como si alguien las tachara mientras la tripulación duerme. Nadie lo dice en voz alta, pero todos lo piensan: alguien no quiere que lleguéis.'}},
    {name:'Aquerón', code:'AQR', salto:'calculado', senal:'constante', groups:4, quote:true,
     desc:'Una lista de nombres, una moneda antigua, una cuenta atrás y los dibujos de una niña señalan al mismo punto. Las coordenadas están completas y el salto, calculado. Solo falta que alguien se atreva a proponerlo.',
     log:{title:'Coordenadas completas',
       story:'La lista de nombres de Betelgeuse, la moneda de Tamesh, la cuenta atrás de la Sima y los dibujos de Ilse señalan al mismo punto. Esta mañana, por primera vez, las coordenadas han amanecido enteras, sin una cifra de menos, y eso asusta más que todo lo anterior. Aquerón está ahí, y el ordenador de a bordo ya ha calculado el salto. Ahora solo falta que alguien se atreva a proponerlo.'}},
  ],
  // El catálogo: trabajos que la nave hace por su cuenta, sin nadie más. Salen en
  // el tablón desde la llegada, así que no pueden adelantar nada de los capítulos
  // (un test busca las palabras que lo harían).
  missions:[
    /* ---------- Exploración ---------- */
    {id:'aq-rio', topic:'Exploración', flavor:'Cartografiar el curso del río de polvo', open:true,
     win:'Durante semanas, la nave siguió el mismo tramo del río, midiendo su anchura, su densidad y su velocidad. El polvo no se mueve como el polvo: gira alrededor del hueco igual de deprisa cerca que lejos, como si nadie le hubiera explicado la gravedad. El mapa está hecho. Nadie a bordo sabe qué significa.',
     partial:'La nave cartografió un tramo del río antes de que el polvo cegara los sensores. El resto sigue sin mapa.',
     fail:'El río siguió girando sin que nadie lo midiera.'},
    {id:'aq-hueco', topic:'Exploración', flavor:'Sondear el borde del hueco sin estrella',
     win:'La sonda bajó hacia el hueco transmitiendo su posición cada segundo. En el borde, las transmisiones se fueron espaciando, cada vez más, hasta quedarse repitiendo el mismo número. Sigue repitiéndolo. La tripulación apagó el receptor al tercer día.',
     partial:'La sonda se acercó al borde antes de perder la señal. Los datos son pocos, y nadie a bordo pide más.',
     fail:'Nadie se acercó al hueco. Quizá sea mejor así.'},
    {id:'aq-oscuridad', topic:'Exploración', flavor:'Medir hasta dónde llega la oscuridad',
     win:'La nave voló en línea recta, alejándose del hueco, para saber dónde terminaba el sistema. Los sensores tardaron días en encontrar una estrella. Cuando por fin apareció una en la pantalla, el ordenador de a bordo no supo encontrarla en ninguna carta. Nadie propuso seguir. La nave volvió por donde había venido.',
     partial:'La nave voló hacia fuera hasta que el combustible obligó a volver. Allí seguía todo igual de oscuro.',
     fail:'Nadie salió a medir la oscuridad. Sigue sin bordes conocidos.'},
    /* ---------- Minería ---------- */
    {id:'aq-polvo', topic:'Minería', flavor:'Filtrar metal del polvo del río', open:true,
     win:'Semanas con los colectores abiertos en el mismo tramo del río. El polvo es fino como la ceniza y frío al tacto, incluso dentro de la bodega caldeada. Entre la ceniza aparecen limaduras de metal de muchos tipos, algunas con restos de pintura. La tripulación prefiere no pensar de dónde salen.',
     partial:'Los colectores se atascaron a mitad de pasada. La bodega lleva la mitad de lo previsto.',
     fail:'El polvo del río siguió su curso sin que nadie lo filtrara.'},
    {id:'aq-roca', topic:'Minería', flavor:'Perforar una roca que gira sola junto al hueco',
     win:'La roca giraba a una distancia del hueco a la que nada debería poder girar. La nave se ancló y perforó durante días. Por dentro estaba caliente, lo único caliente en todo el sistema, y las vetas de mineral salían en espiral, como si algo las hubiera enrollado.',
     partial:'La broca se partió a media perforación. La nave se llevó lo que pudo sacar.',
     fail:'La roca siguió girando con su mineral dentro.'},
    {id:'aq-hielo', topic:'Minería', flavor:'Cortar hielo de una luna que no refleja la luz',
     win:'La luna no refleja nada: solo se ve cuando tapa el río. La nave se posó a ciegas y cortó bloques de hielo durante horas. Al fundirlos en la bodega, el agua salió limpia y sin sabor, y tardó más de lo normal en quedarse quieta.',
     partial:'La nave cortó parte del hielo antes de que el suelo empezara a crujir. Despegó con media carga.',
     fail:'Nadie bajó a la luna. Los depósitos de agua siguen igual.'},
    /* ---------- Reconocimiento ---------- */
    {id:'aq-ecos', topic:'Reconocimiento', flavor:'Rastrear los ecos de radar que devuelve el río',
     win:'La nave lanzó pulsos de radar hacia el río y escuchó lo que volvía. Casi todo eran rebotes del polvo. Pero algunos ecos llegaban antes de tiempo, como si respondieran a un pulso que la nave todavía no había enviado. El ordenador de a bordo los ha marcado como error. Siguen llegando.',
     partial:'La nave registró algunos ecos antes de que el radar se saturara. El informe dice «sin explicación».',
     fail:'Nadie escuchó los ecos del río.'},
    {id:'aq-frio', topic:'Reconocimiento', flavor:'Averiguar de dónde sale el frío del casco',
     win:'Cada noche, la temperatura baja un grado más en la misma zona del casco: la que mira al río. La nave giró sobre sí misma para cambiar de lado. A la noche siguiente, el frío también había cambiado de lado.',
     partial:'La nave midió el frío varias noches seguidas sin llegar a ninguna conclusión.',
     fail:'Nadie midió el frío. La calefacción sigue al máximo.'},
    {id:'aq-rumbos', topic:'Reconocimiento', flavor:'Comprobar a mano los cálculos del salto de vuelta',
     win:'El ordenador de a bordo calculó el salto de vuelta tres veces y obtuvo tres rumbos distintos. La nave salió hasta el punto de salto para comprobarlos uno a uno. Dos llevaban a casa. El tercero llevaba aquí.',
     partial:'La nave comprobó dos de los rumbos. El tercero sigue en la memoria, sin probar.',
     fail:'Nadie comprobó los rumbos. Habrá que fiarse del ordenador.'},
    /* ---------- Patrulla ---------- */
    {id:'aq-salto', topic:'Patrulla', flavor:'Montar guardia frente al punto de salto', open:true,
     win:'Semanas de guardia en el punto de salto, el único lugar del sistema por donde se puede salir. No llegó nadie y no salió nadie. Aun así, cada pocos días los sensores marcaban un salto entrante que nunca terminaba de llegar. La tripulación aprendió a no levantarse al oír la alarma.',
     partial:'La nave cubrió parte de las guardias. Los registros del resto están vacíos.',
     fail:'Nadie vigiló el punto de salto ese ciclo.'},
    {id:'aq-cerco', topic:'Patrulla', flavor:'Vigilar el polvo que se acerca a la nave',
     win:'El polvo del río se aparta de la nave como el agua de una piedra. Esa semana empezó a acercarse. La tripulación montó turnos y encendió los focos hacia fuera, y cada noche el polvo volvía a apartarse un poco. Nadie sabe si fue por la luz o por la guardia.',
     partial:'La nave vigiló unas noches. El polvo se quedó más cerca de lo que estaba.',
     fail:'Nadie vigiló el polvo. Por la mañana cubría media ventanilla.'},
    /* ---------- Rescate ---------- */
    {id:'aq-sonda', topic:'Rescate', flavor:'Recuperar una sonda que ha dejado de responder',
     win:'La sonda se había quedado quieta en mitad del río, con las luces encendidas y sin transmitir. La nave la enganchó y la subió a la bodega. Funcionaba perfectamente. Su reloj iba nueve días por delante del de a bordo, y su memoria estaba llena de imágenes de la propia nave, tomadas desde fuera.',
     partial:'La nave localizó la sonda, pero no pudo engancharla. Sigue en el río, con las luces encendidas.',
     fail:'La sonda se perdió en el polvo. Nadie fue a buscarla.'},
    {id:'aq-lanzadera', topic:'Rescate', flavor:'Remolcar vuestra lanzadera, que se ha quedado sin motor en el polvo',
     win:'La lanzadera había salido a medir el río y el polvo le ahogó los motores. Cuando la nave llegó, su piloto llevaba horas a oscuras. La nave la remolcó hasta la bodega sin un rasguño. Ya a bordo, el piloto dijo que en ningún momento se había sentido solo, y no quiso explicar por qué.',
     partial:'La nave remolcó la lanzadera, pero el polvo le dañó el casco. Habrá que repararla.',
     fail:'La lanzadera volvió por su cuenta, días después, con el motor arreglado. Nadie sabe cómo.'},
    /* ---------- Transporte ---------- */
    {id:'aq-restos', topic:'Transporte', flavor:'Apartar de la ruta los restos que arrastra el río',
     win:'El río arrastra restos: chapas, cables, un asiento con el cinturón abrochado. Algunos se cruzan en la ruta del punto de salto. La nave los fue remolcando uno a uno hasta una órbita alta, lejos de todo. Al terminar, la tripulación los contó. Había uno más de los que habían remolcado.',
     partial:'La nave apartó los restos más grandes. Los pequeños siguen cruzándose en la ruta.',
     fail:'Los restos siguieron cruzándose en la ruta. Nadie los apartó.'},
    {id:'aq-reserva', topic:'Transporte', flavor:'Esconder una reserva de combustible para el salto de vuelta',
     win:'Por si algo falla en el salto de vuelta, la tripulación decidió dejar combustible escondido. La nave bajó un depósito a la luna sin luz, lo enterró en el hielo y dejó un foco encima, apuntando al cielo. Una semana después, el depósito seguía allí. El foco estaba apagado y apuntaba hacia el río.',
     partial:'La nave enterró solo parte de la reserva antes de que el hielo empezara a ceder.',
     fail:'No hay reserva escondida. Si algo falla en el salto, no habrá plan B.'},
    /* ---------- Escolta ---------- */
    {id:'aq-escolta', topic:'Escolta', flavor:'Acompañar a vuestra sonda río arriba',
     win:'La sonda tenía que remontar el río midiendo, y la nave la siguió de cerca con los focos encendidos. Desde el puente, durante todo el trayecto, se vio una tercera luz detrás de las dos, siempre a la misma distancia. Cuando la nave se detenía, la luz también. Al volver, ya no estaba.',
     partial:'La nave acompañó a la sonda la mitad del trayecto. La otra mitad, la sonda siguió sola, y volvió.',
     fail:'La sonda remontó el río sin escolta. Volvió, pero con la cámara trasera rota.'},
  ],
  story:[
    {id:'aq-h01', chapter:1, title:'La otra orilla', topic:'Transporte', flavor:'Sembrar balizas propias para encontrar el camino de vuelta', open:true,
     traits:['breadcrumbs'],
     events:[{at:0.5, title:'La baliza nueve', text:'A mitad de la cadena, la baliza nueve contesta a la llamada con un número de serie que no es el vuestro. Las demás siguen en orden.', opts:[
       {label:'Volver a por ella', fx:{dist:2}, txt:'La nave retrocede y la cambia por otra. La vieja se queda en la bodega, apagada, y nadie quiere tocarla.'},
       {label:'Reprogramar la cadena entera', role:'navigator', fx:{dist:-2, crewXp:20}, txt:'Navegación da a cada baliza una clave nueva. La nueve vuelve a contestar con vuestro número.'},
       {label:'Seguir soltando balizas', chance:{p:0.5, ok:{dist:-3}, ko:{damage:10},
         okTxt:'A la mañana siguiente, la baliza nueve contesta con vuestro número, como si nada.', koTxt:'Sin la nueve, la nave se desvía en la oscuridad y roza algo que no sale en los sensores.'}},
     ]}],
     brief:'Aquí no hay balizas ni cartas, y la tripulación no piensa adentrarse sin saber volver. La nave lleva en la bodega una cadena de balizas de navegación. El plan es sencillo: soltarlas una a una desde el punto de salto hasta la orilla del río, sin perder de vista ninguna.',
     win:'Las balizas quedaron en fila, parpadeando en la oscuridad como migas de pan. La última se soltó junto a la orilla, y todas respondieron a la primera llamada. Esa noche, al repasar el diario de a bordo, la tripulación encontró una entrada de tres horas antes, con la firma de la nave: «Hemos llegado. Ya nos han visto». Nadie la había escrito.'},
    {id:'aq-h02', chapter:2, title:'Las naves quietas', topic:'Exploración', flavor:'Recorrer la fila de naves varadas en la orilla', open:true,
     traits:['hulls'],
     events:[{at:0.5, title:'Una esclusa abierta', text:'En toda la fila, una sola nave tiene la esclusa abierta. Dentro hay luz, y nadie a la vista.', opts:[
       {label:'Mirar desde fuera con una cámara', role:'engineer', fx:{dist:-2, crewXp:20}, txt:'Ingeniería mete una cámara por la esclusa. Dentro, todo está en orden. Demasiado en orden.'},
       {label:'Entrar a mirar', chance:{p:0.4, ok:{mats:2}, ko:{damage:10},
         okTxt:'La nave está vacía, y en su bodega hay piezas que todavía sirven. Nadie las va a echar de menos.', koTxt:'La esclusa se cierra sola detrás del equipo. Abrirla desde dentro cuesta horas, y la nave sufre al forzarla.'}},
       {label:'Esperar a ver si alguien sale', fx:{dist:2}, txt:'La nave espera un día entero frente a la esclusa abierta. Nadie sale y nadie entra.'},
     ]}],
     brief:'Lo que brillaba en la orilla son naves: decenas, quizá cientos, quietas en fila sobre el polvo del río, como barcas amarradas. Ninguna responde. La nave se acerca despacio para registrar cada casco antes de que nadie se atreva a abordar ninguno.',
     win:'La nave recorrió la fila entera, casco a casco. Había cargueros, lanzaderas y naves que ningún astillero conocido fabricó jamás. Todas tenían las luces de emergencia encendidas y, menos una, las esclusas cerradas desde dentro. En una de ellas, la comida seguía servida en la mesa, sin una mota de polvo. Su nombre estaba en la lista que la emisión pirata repetía entre los anuncios de Betelgeuse.'},
    {id:'aq-h03', chapter:3, title:'La voz', topic:'Reconocimiento', flavor:'Escuchar la señal que llega del otro lado del río', open:true,
     traits:['radio'],
     events:[{at:0.5, title:'Un nombre conocido', text:'Entre las voces de la radio, una dice el nombre de alguien de vuestra tripulación. Lo repite despacio, como quien llama a la puerta.', opts:[
       {label:'Apagar la radio un día', fx:{dist:2}, txt:'Un día entero de silencio. Esa noche, la tripulación duerme mejor.'},
       {label:'Aislar esa voz y analizarla', role:'engineer', fx:{dist:-2, crewXp:20}, txt:'Ingeniería separa esa voz de las demás. Es la del tripulante, pero dice cosas que él nunca ha dicho.'},
       {label:'Contestar', chance:{p:0.3, ok:{dist:-3}, ko:{heavy:true},
         okTxt:'La voz se calla, y las demás se ordenan como si os hubieran oído.', koTxt:'La radio se queda en silencio. En el radar, algo se mueve en la otra orilla.'}},
     ]}],
     brief:'Desde que la nave llegó a la orilla, la señal es más fuerte. Ya no se apaga al rastrearla: llega del otro lado del río, siempre del mismo punto. La tripulación se turna en la radio para escucharla entera.',
     win:'Al tercer día, la señal dejó de ser ruido. Eran voces, muchas, hablando a la vez y muy bajo, como en una sala de espera. Poco a poco se pudieron separar: daban nombres, fechas, el nombre de su nave. Eran las tripulaciones de la orilla. Todas decían lo mismo con palabras distintas: que estaban bien, que al otro lado se estaba mejor, y que bajarais a verlo.'},
    {id:'aq-h04', chapter:4, title:'El óbolo', topic:'Patrulla', flavor:'Hacer guardia en cada cubierta de vuestra propia nave', open:true,
     traits:['obolus'],
     events:[{at:0.5, title:'Pasos en la cubierta tres', text:'Los sensores registran pasos en la cubierta tres, sellada desde ayer. Las cámaras no ven a nadie.', opts:[
       {label:'Ir a mirar en grupo', chance:{p:0.5, ok:{dist:-2, crewXp:20}, ko:{damage:10},
         okTxt:'La cubierta está vacía. La tripulación sale de ella más unida que entró.', koTxt:'No hay nadie, pero alguien ha abierto un panel de mantenimiento y ha arrancado los cables.'}},
       {label:'Dejarla sellada y vigilar por cámara', fx:{dist:2}, txt:'Los pasos siguen toda la noche, de una pared a otra, y paran al amanecer.'},
       {label:'Hacer las guardias por parejas', role:'instructor', fx:{crewXp:40}, txt:'Instrucción reorganiza los turnos. Nadie vuelve a quedarse solo en un pasillo.'},
     ]}],
     brief:'Esta mañana había una moneda en el puente, sobre la consola del piloto. Es antigua, de un metal que nadie sabe nombrar, igual que la que el guía zahorí sacó de la arena de Tamesh. Nadie a bordo la ha dejado ahí. La tripulación organiza guardias día y noche, en cada cubierta.',
     win:'Semanas de guardias, con las puertas selladas y las cámaras grabando cada pasillo. Nadie entró y nadie salió. Aun así, la última noche apareció una segunda moneda, esta vez en la cocina, sobre un papel doblado. Dentro había dos palabras escritas a mano, con una letra que nadie reconoció: «No contestéis».'},
    {id:'aq-h05', chapter:5, title:'Lo que falta', topic:'Reconocimiento', flavor:'Reconstruir las horas que faltan en los turnos de guardia', open:true,
     traits:['hours'],
     events:[{at:0.5, title:'Ahora mismo', text:'Mientras repasáis las grabaciones, una cámara de la esclusa muestra al tripulante de pie, con el traje puesto, hablando hacia la puerta. No es una grabación: está pasando ahora.', opts:[
       {label:'Despertarlo con cuidado', role:'medic', fx:{crewXp:30}, txt:'Mantenimiento lo lleva a la enfermería sin despertarlo del todo. Por la mañana no recuerda nada.'},
       {label:'Escuchar lo que dice', chance:{p:0.5, ok:{dist:-3}, ko:{heavy:true},
         okTxt:'Por el micrófono de la esclusa se oye una sola frase: un día y una hora. Coinciden con una de las horas que faltan.', koTxt:'Él se gira hacia la cámara y sonríe. Después, algo golpea la esclusa desde fuera.'}},
       {label:'Bloquear la esclusa desde el puente', fx:{dist:2}, txt:'La esclusa se bloquea. Él se queda quieto un rato y luego vuelve a su litera, dormido.'},
     ]}],
     brief:'Los relojes no cuadran. Al comparar los turnos de guardia, a la tripulación le faltan horas que nadie recuerda haber vivido. El ordenador de a bordo dice que no ha perdido ningún dato. La nave repasa sus registros minuto a minuto.',
     win:'Faltaban cuarenta y una horas, repartidas en noches distintas. Las cámaras sí las tenían. En todas aparecía el mismo tripulante, de pie en la esclusa con el traje puesto, hablando en voz baja hacia la puerta exterior, como quien contesta a alguien. A veces asentía. Él no recuerda nada. En su taquilla había un puñado de monedas, iguales a la del puente, y una libreta con dos palabras escritas una y otra vez, cada vez con peor letra: «No contestéis». Dice que no sabe de dónde han salido. Desde entonces duerme en la enfermería, con la puerta abierta y alguien de guardia.'},
    {id:'aq-h06', chapter:6, title:'El Barquero', topic:'Exploración', flavor:'Remontar el río hasta quien deja las monedas', open:true,
     traits:['thickdust'],
     events:[{at:0.5, title:'Una baliza en el camino', text:'En medio del polvo, una de vuestras balizas parpadea delante de la nave, río arriba, donde nadie la soltó.', opts:[
       {label:'Seguirla', chance:{p:0.5, role:'pilot', ok:{dist:-3}, ko:{damage:10},
         okTxt:'La baliza lleva a la nave por un canal limpio entre el polvo.', koTxt:'La baliza se apaga de golpe y la nave choca con lo que hubiera detrás.'}},
       {label:'Guiarse por las balizas que no se mueven', role:'navigator', fx:{dist:-2, crewXp:20}, txt:'Navegación traza el rumbo con las balizas que siguen donde las dejasteis. Llegan más despacio, pero llegan.'},
       {label:'Parar hasta que el polvo baje', fx:{dist:2, repair:10}, txt:'Un día quietos en el polvo, con las herramientas fuera. Aquí no hay muelles, y lo que se arregla ahora no habrá que arreglarlo después.'},
     ]}],
     brief:'Las monedas tienen que venir de algún sitio, y el tripulante de la esclusa no sabe explicar cómo llegaron a su taquilla. Mientras tanto, cada noche, alguien mueve un poco las balizas de la nave, siempre río arriba. La tripulación sigue ese rastro hacia una zona donde el polvo se espesa y los sensores fallan. Allí hay algo que no estaba en ningún registro.',
     win:'Era una estación vieja, más vieja que cualquier astillero conocido, con un muelle para una sola barca. Dentro había alguien. Nunca se dejó ver del todo: hablaba desde la penumbra, con una voz cansada que no sonaba ni joven ni vieja. Dijo que llevaba mucho tiempo cuidando la orilla. Que lo que llama desde el otro lado aprende la voz de quien lo escucha. Que todas las tripulaciones de la orilla contestaron, y que por eso están quietas. Al despedirse, puso una moneda en la mano de cada uno. Tenía las manos frías.'},
    {id:'aq-h07', chapter:7, title:'Una voz conocida', topic:'Rescate', flavor:'Cruzar el río hacia la voz de Iria', open:true,
     traits:['beckon'],
     events:[{at:0.5, title:'Dos voces de Iria', text:'A mitad del río, la radio trae dos voces de Iria a la vez. Dicen cosas distintas, y las dos piden que os deis prisa.', opts:[
       {label:'Pedirle la canción de cuna de Velaria', fx:{crewXp:30}, txt:'Una de las dos voces la canta entera. La otra se calla.'},
       {label:'Localizar las dos señales', role:'navigator', fx:{dist:-2, crewXp:20}, txt:'Navegación separa las dos señales. Una sale del otro lado del río. La otra, de dentro de la nave.'},
       {label:'Apagar la radio y cruzar a ciegas', chance:{p:0.5, role:'pilot', ok:{dist:-3}, ko:{damage:10},
         okTxt:'La nave cruza en silencio, con el rumbo que ya llevaba.', koTxt:'Sin la voz, la nave se desvía y roza el fondo del río.'}},
     ]}],
     brief:'Esa noche, la radio volvió a hablar, pero con una sola voz, y la tripulación la reconoció enseguida: era Iria, la capitana de la Marea Lenta. Dice que no se perdieron en la luz de Betelgeuse, que están al otro lado del río, vivos, y que el Barquero no es un guardián, sino un carcelero. Pide que vayáis a buscarlos. Dice que tiene pruebas.',
     win:'La nave cruzó el río a ciegas, guiada solo por la voz. Al otro lado no había nada que los sensores pudieran medir, pero sí una baliza: la de la Marea Lenta, con su número de serie y sus registros. Las últimas entradas eran de después de que la Marea Lenta desapareciera, con el estilo de Iria. Hablaban del Barquero, de cómo borra los registros de todos los sistemas y de cómo nadie le ha visto nunca la cara. La última entrada era de esa misma mañana. Decía: «Ya estáis cerca».'},
  ],
  endings:[
    {id:'aq-h08-sellar', chapter:8, ending:'sellar', verb:'Sellar', did:'sellado', title:'Sellar la orilla', topic:'Escolta', flavor:'Escoltar la barca del Barquero mientras sella el río', open:true,
     traits:['mimicry','lastcoin'],
     events:[
       {at:1/3, title:'Vuestros nombres', text:'La radio empieza a decir vuestros nombres, uno a uno, con vuestras propias voces. Delante, la barca no se detiene.', opts:[
         {label:'Tapar la radio con vuestras voces', role:'instructor', fx:{dist:-2, crewXp:20}, txt:'Instrucción pone a todos a contar en voz alta por turnos, para no oír la radio. Funciona.'},
         {label:'Adelantar a la barca para abrirle paso', chance:{p:0.5, role:'pilot', ok:{dist:-3}, ko:{damage:10},
           okTxt:'La nave abre paso en el polvo y la barca la sigue, más deprisa.', koTxt:'La nave se adelanta demasiado, y algo en el polvo la golpea.'}},
         {label:'Pararse hasta que calle', fx:{dist:2}, txt:'La barca y la nave se quedan quietas hasta que la radio se calla. Tarda.'},
       ]},
       {at:2/3, title:'Una nave que despierta', text:'Al pasar la barca, una de las naves quietas enciende las luces y empieza a moverse hacia vosotros.', opts:[
         {label:'Dejar el escudo listo', role:'medic', fx:{shield:true}, txt:'Mantenimiento deja el escudo listo. La nave quieta se detiene a un palmo de la barca.'},
         {label:'Ponerse en medio', chance:{p:0.5, ok:{dist:-3}, ko:{heavy:true},
           okTxt:'La nave quieta se detiene ante vuestro casco y apaga las luces. El Barquero deja su moneda y sigue.', koTxt:'La nave quieta no se detiene. El siguiente golpe va a ser fuerte.'}},
         {label:'Dejar que el Barquero la calme', fx:{dist:2}, txt:'El Barquero deja una moneda en su casco y espera. Las luces se apagan, despacio.'},
       ]},
     ],
     brief:'El Barquero sabe que habéis cruzado. Os espera en su muelle con la barca cargada de monedas y una sola petición: que lo escoltéis río arriba mientras deja una en la orilla por cada nave quieta. Dice que así se cierra el paso, para siempre. Dice también que la voz intentará impedirlo con todo lo que ha aprendido de vosotros.',
     win:'La barca avanzó despacio, y la nave detrás, con los focos sobre el polvo. Durante todo el trayecto, la radio habló con vuestras propias voces: pedían ayuda, decían vuestros nombres, os llamaban desde la otra orilla. Nadie contestó. Cuando cayó la última moneda, el río dejó de moverse y la señal se apagó de golpe. El Barquero no se despidió. Esa noche, la tripulación repasó el diario de a bordo. Había una entrada nueva, con la misma firma que la primera noche: «Hemos salido».',
     lost:'Quedaban monedas en la barca cuando las naves de la orilla encendieron sus luces, una tras otra. El Barquero dejó de remar y no dijo nada. Cuando volvisteis a mirar, la barca estaba vacía.'},
    {id:'aq-h08-abrir', chapter:8, ending:'abrir', verb:'Abrir', did:'abierto', title:'Abrir el paso', topic:'Rescate', flavor:'Contestar a la voz desde el otro lado del río', open:true,
     traits:['farshore','names'],
     events:[
       {at:1/3, title:'El Barquero en su muelle', text:'Al pasar ante su muelle, el Barquero abre un canal. Solo dice: «Pensadlo dos veces».', opts:[
         {label:'Reunir a todos en el puente', role:'instructor', fx:{dist:-2, crewXp:20}, txt:'Instrucción junta a toda la tripulación en el puente. Nadie mira hacia el muelle.'},
         {label:'Pasar sin mirar atrás', chance:{p:0.5, role:'pilot', ok:{dist:-3}, ko:{damage:10},
           okTxt:'La nave pasa ante el muelle a toda potencia. El Barquero no se mueve.', koTxt:'La nave pasa demasiado cerca del muelle y se lleva un trozo de amarre.'}},
         {label:'Parar a escucharlo', fx:{dist:2}, txt:'El Barquero habla un buen rato, sin levantar la voz. No os dice nada que no supierais.'},
       ]},
       {at:2/3, title:'Una voz se adelanta', text:'A mitad del río, alguien contesta antes que vosotros: dice el nombre de vuestra nave, con la voz de vuestro piloto.', opts:[
         {label:'Dejar el escudo listo', role:'medic', fx:{shield:true}, txt:'Mantenimiento deja el escudo listo, por si lo que viene no es lo que esperáis.'},
         {label:'Decir vuestros nombres ya', chance:{p:0.5, ok:{dist:-3}, ko:{heavy:true},
           okTxt:'Las voces del otro lado se callan un instante, y la nave avanza más deprisa.', koTxt:'Vuestros nombres vuelven por la radio, con otras voces. El siguiente golpe va a ser fuerte.'}},
         {label:'Esperar a estar al otro lado', fx:{dist:2}, txt:'La nave sigue en silencio hasta la otra orilla. La voz repite el nombre de la nave todo el camino.'},
       ]},
     ],
     brief:'Iria dice que el paso se abre desde fuera: basta con que una nave cruce el río y conteste en voz alta, con su nombre. El Barquero lo sabe. Esta noche ha dejado de mover las balizas y os espera en su muelle, quieto, mirando hacia vosotros. No intentará deteneros. Solo os ha pedido que lo penséis dos veces.',
     win:'La nave cruzó el río por última vez y la tripulación dijo su nombre en voz alta por la radio, uno a uno. Al otro lado, las voces se callaron todas a la vez. Luego, en la orilla, las naves quietas encendieron sus luces de posición una tras otra, como una ciudad que despierta, y empezaron a moverse. Del Barquero solo quedó la barca, vacía, amarrada a su muelle. Antes de que la nave se alejara del río, la radio se encendió una última vez. Era la voz de Iria, o algo que sonaba exactamente como ella. Dijo: «Gracias».',
     lost:'Estabais a mitad del río cuando las voces se apagaron de golpe, todas a la vez. La radio se quedó en silencio y el polvo dejó de moverse bajo la nave. Alguien había llegado antes.'},
  ],
};
