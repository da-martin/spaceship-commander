/* Aquerón: el sistema oculto (docs/plan-aqueron.md). La ficha del sistema
 * (como las de systems.js) y la señal: la tarjeta que se descubre en la lista de
 * destinos con las pistas, una etapa por pista (core/aqueron.js). El catálogo y
 * los capítulos llegarán en la fase 3; hasta entonces no está en SYSTEM_DATA y
 * no se puede saltar.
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
  intro:'Al salir del salto, ningún sol enciende las pantallas. En el centro del sistema hay un hueco, una ausencia redonda donde debería haber una estrella, y a su alrededor gira despacio una banda de polvo gris que la tripulación ya llama el río. Es la única luz, y no calienta. Ninguna baliza saluda, ninguna frecuencia responde, y el ordenador de a bordo tarda en encontrar algo que medir. Aquí no hay muelles, ni mercado, ni nadie a quien contratar: lo que se rompa se arregla con lo que haya a bordo, y lo que se pierda se queda aquí. En la orilla del río, todavía lejos, algo refleja la luz como el casco de una nave.',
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
};
