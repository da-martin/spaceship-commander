/* Aquerón: el sistema oculto (docs/plan-aqueron.md). La ficha del sistema
 * (como las de systems.js) y la señal: la tarjeta que se descubre en la lista de
 * destinos con las pistas, una etapa por pista (core/aqueron.js). Los capítulos
 * 1 a 7 están en `story`; el 8, el final, tiene dos versiones en `endings`
 * (sellar o abrir), y está por decidir cómo se elige. El catálogo llegará en la
 * fase 3; hasta entonces no está en SYSTEM_DATA y no se puede saltar.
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
  days:5,
  travel:[
    'La nave salta hacia unas coordenadas que no tienen nombre en ninguna carta. El ordenador de a bordo pide confirmar el rumbo tres veces. A la tercera, alguien tarda en pulsar el botón.',
    'Las estrellas de popa se apagan una a una, como si alguien fuera cerrando ventanas. Nadie lo comenta. En la cocina, las conversaciones bajan de volumen sin que nadie lo haya pedido.',
    'A medianoche, la radio capta una respiración en la frecuencia de la nave. Dura once segundos. Por la mañana, el registro de comunicaciones no la tiene guardada, pero quien estaba de guardia no ha vuelto a dormir.',
    'Durante el desayuno, la tripulación descubre que todos han soñado lo mismo: una orilla, agua quieta y alguien esperando de pie. Nadie dice quién era. Desde esa noche, las luces del pasillo se quedan encendidas.',
    'Delante ya no hay estrellas, solo un círculo más negro que el negro y, a su alrededor, una banda de polvo que se mueve despacio, como un río. Los sensores dicen que no hay nadie. Por la ventanilla se ven luces.',
  ],
  intro:'Al salir del salto, ningún sol enciende las pantallas. En el centro del sistema hay un hueco, una ausencia redonda donde debería haber una estrella, y a su alrededor gira despacio una banda de polvo gris que la tripulación ya llama el río. Es la única luz, y no calienta. Ninguna baliza saluda, ninguna frecuencia responde, y el ordenador de a bordo tarda en encontrar algo que medir. En la orilla del río, todavía lejos, algo refleja la luz como el casco de una nave.',
  coords:'417 293 801 066',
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
     desc:'Una lista de nombres, una moneda antigua, una cuenta atrás y los dibujos de una niña señalan al mismo punto. Las coordenadas están completas. Nadie a bordo se atreve todavía a proponer el salto.',
     log:{title:'Coordenadas completas',
       story:'La lista de nombres de Betelgeuse, la moneda de Tamesh, la cuenta atrás de la Sima y los dibujos de Ilse señalan al mismo punto. Esta mañana, por primera vez, las coordenadas han amanecido enteras, sin una cifra de menos, y eso asusta más que todo lo anterior. Aquerón está ahí. Nadie a bordo se atreve todavía a proponer el salto.'}},
  ],
  story:[
    {id:'aq-h01', chapter:1, title:'La otra orilla', topic:'Transporte', flavor:'Sembrar balizas propias para encontrar el camino de vuelta', open:true,
     brief:'Aquí no hay balizas ni cartas, y la tripulación no piensa adentrarse sin saber volver. La nave lleva en la bodega una cadena de balizas de navegación. El plan es sencillo: soltarlas una a una desde el punto de salto hasta la orilla del río, sin perder de vista ninguna.',
     win:'Las balizas quedaron en fila, parpadeando en la oscuridad como migas de pan. La última se soltó junto a la orilla, y todas respondieron a la primera llamada. Esa noche, al repasar el diario de a bordo, la tripulación encontró una entrada de tres horas antes, con la firma de la nave: «Hemos llegado. Ya nos han visto». Nadie la había escrito.'},
    {id:'aq-h02', chapter:2, title:'Las naves quietas', topic:'Exploración', flavor:'Recorrer la fila de naves varadas en la orilla', open:true,
     brief:'Lo que brillaba en la orilla son naves: decenas, quizá cientos, quietas en fila sobre el polvo del río, como barcas amarradas. Ninguna responde. La nave se acerca despacio para registrar cada casco antes de que nadie se atreva a abordar ninguno.',
     win:'La nave recorrió la fila entera, casco a casco. Había cargueros, lanzaderas y naves que ningún astillero conocido fabricó jamás. Todas tenían las luces de emergencia encendidas y las esclusas cerradas desde dentro. En una de ellas, la comida seguía servida en la mesa, sin una mota de polvo. Su nombre estaba en la lista que la emisión pirata repetía entre los anuncios de Betelgeuse.'},
    {id:'aq-h03', chapter:3, title:'La voz', topic:'Reconocimiento', flavor:'Escuchar la señal que llega del otro lado del río', open:true,
     brief:'Desde que la nave llegó a la orilla, la señal es más fuerte. Ya no se apaga al rastrearla: llega del otro lado del río, siempre del mismo punto. La tripulación se turna en la radio para escucharla entera.',
     win:'Al tercer día, la señal dejó de ser ruido. Eran voces, muchas, hablando a la vez y muy bajo, como en una sala de espera. Poco a poco se pudieron separar: daban nombres, fechas, el nombre de su nave. Eran las tripulaciones de la orilla. Todas decían lo mismo con palabras distintas: que estaban bien, que al otro lado se estaba mejor, y que bajarais a verlo.'},
    {id:'aq-h04', chapter:4, title:'El óbolo', topic:'Patrulla', flavor:'Hacer guardia en cada cubierta de vuestra propia nave', open:true,
     brief:'Esta mañana había una moneda en el puente, sobre la consola del piloto. Es antigua, de un metal que nadie sabe nombrar, igual que la que el guía zahorí sacó de la arena de Tamesh. Nadie a bordo la ha dejado ahí. La tripulación organiza guardias día y noche, en cada cubierta.',
     win:'Semanas de guardias, con las puertas selladas y las cámaras grabando cada pasillo. Nadie entró y nadie salió. Aun así, la última noche apareció una segunda moneda, esta vez en la cocina, sobre un papel doblado. Dentro había dos palabras escritas a mano, con una letra que nadie reconoció: «No contestéis».'},
    {id:'aq-h05', chapter:5, title:'Lo que falta', topic:'Reconocimiento', flavor:'Reconstruir las horas que faltan en los turnos de guardia', open:true,
     brief:'Los relojes no cuadran. Al comparar los turnos de guardia, a la tripulación le faltan horas que nadie recuerda haber vivido. El ordenador de a bordo dice que no ha perdido ningún dato. La nave repasa sus registros minuto a minuto.',
     win:'Faltaban cuarenta y una horas, repartidas en noches distintas. Las cámaras sí las tenían. En todas aparecía el mismo tripulante, de pie en la esclusa con el traje puesto, hablando en voz baja hacia la puerta exterior, como quien contesta a alguien. A veces asentía. Él no recuerda nada. En su taquilla había un puñado de monedas, iguales a la del puente, y una libreta con dos palabras escritas una y otra vez, cada vez con peor letra: «No contestéis». Dice que no sabe de dónde han salido. Desde entonces duerme en la enfermería, con la puerta abierta y alguien de guardia.'},
    {id:'aq-h06', chapter:6, title:'El Barquero', topic:'Exploración', flavor:'Remontar el río hasta quien deja las monedas', open:true,
     brief:'Las monedas tienen que venir de algún sitio, y el tripulante de la esclusa no sabe explicar cómo llegaron a su taquilla. Mientras tanto, cada noche, alguien mueve un poco las balizas de la nave, siempre río arriba. La tripulación sigue ese rastro hacia una zona donde el polvo se espesa y los sensores fallan. Allí hay algo que no estaba en ningún registro.',
     win:'Era una estación vieja, más vieja que cualquier astillero conocido, con un muelle para una sola barca. Dentro había alguien. Nunca se dejó ver del todo: hablaba desde la penumbra, con una voz cansada que no sonaba ni joven ni vieja. Dijo que llevaba mucho tiempo cuidando la orilla. Que lo que llama desde el otro lado aprende la voz de quien lo escucha. Que todas las tripulaciones de la orilla contestaron, y que por eso están quietas. Al despedirse, puso una moneda en la mano de cada uno. Tenía las manos frías.'},
    {id:'aq-h07', chapter:7, title:'Una voz conocida', topic:'Rescate', flavor:'Cruzar el río hacia la voz de Iria', open:true,
     brief:'Esa noche, la radio volvió a hablar, pero con una sola voz, y la tripulación la reconoció enseguida: era Iria, la capitana de la Marea Lenta. Dice que no se perdieron en la luz de Betelgeuse, que están al otro lado del río, vivos, y que el Barquero no es un guardián, sino un carcelero. Pide que vayáis a buscarlos. Dice que tiene pruebas.',
     win:'La nave cruzó el río a ciegas, guiada solo por la voz. Al otro lado no había nada que los sensores pudieran medir, pero sí una baliza: la de la Marea Lenta, con su número de serie y sus registros. Las últimas entradas eran de años después de la llamarada, con el estilo de Iria. Hablaban del Barquero, de cómo borra los registros de todos los sistemas y de cómo nadie le ha visto nunca la cara. La última entrada era de esa misma mañana. Decía: «Ya estáis cerca».'},
  ],
  endings:[
    {id:'aq-h08-sellar', chapter:8, ending:'sellar', title:'Sellar la orilla', topic:'Escolta', flavor:'Escoltar la barca del Barquero mientras sella el río', open:true,
     brief:'El Barquero sabe que habéis cruzado. Os espera en su muelle con la barca cargada de monedas y una sola petición: que lo escoltéis río arriba mientras deja una en la orilla por cada nave quieta. Dice que así se cierra el paso, para siempre. Dice también que la voz intentará impedirlo con todo lo que ha aprendido de vosotros.',
     win:'La barca avanzó despacio, y la nave detrás, con los focos sobre el polvo. Durante todo el trayecto, la radio habló con vuestras propias voces: pedían ayuda, decían vuestros nombres, os llamaban desde la otra orilla. Nadie contestó. Cuando cayó la última moneda, el río dejó de moverse y la señal se apagó de golpe. El Barquero no se despidió. Ya en el salto de vuelta, la tripulación repasó el diario de a bordo. Había una entrada nueva, con la misma firma que la primera noche: «Hemos salido».'},
    {id:'aq-h08-abrir', chapter:8, ending:'abrir', title:'Abrir el paso', topic:'Rescate', flavor:'Contestar a la voz desde el otro lado del río', open:true,
     brief:'Iria dice que el paso se abre desde fuera: basta con que una nave cruce el río y conteste en voz alta, con su nombre. El Barquero lo sabe. Esta noche ha dejado de mover las balizas y os espera en su muelle, quieto, mirando hacia vosotros. No intentará deteneros. Solo os ha pedido que lo penséis dos veces.',
     win:'La nave cruzó el río por última vez y la tripulación dijo su nombre en voz alta por la radio, uno a uno. Al otro lado, las voces se callaron todas a la vez. Luego, en la orilla, las naves quietas encendieron sus luces de posición una tras otra, como una ciudad que despierta, y empezaron a moverse. Del Barquero solo quedó la barca, vacía, a la deriva. Durante el salto de vuelta, la radio se encendió una última vez. Era la voz de Iria, o algo que sonaba exactamente como ella. Dijo: «Gracias».'},
  ],
};
