/* La cocina de la nave (docs/plan-cantina.md): quién habla y qué dice cuando el puerto está cerrado.
 * El texto se revisa primero en docs/cantina-cocina.md.
 *   who  — uno de GALLEY_PEOPLE o 'crew', un tripulante contratado (sale con su nombre y su rol;
 *          sus frases no marcan el género)
 *   at   — dónde: 'mission' (de misión o en un capítulo) o 'jump' (en un salto, a cualquier destino)
 *   role — solo si hay a bordo alguien contratado con ese rol
 * `w`: cuánto sale cada uno. Con tripulación contratada, la mitad de las veces habla ella. */
export const GALLEY_PEOPLE = {
  tizon:    {name:'Tizón', job:'Cocinero', w:12},
  guardia:  {name:'La guardia de noche', w:4},
  maquinas: {name:'Alguien de máquinas', w:4},
  nuevo:    {name:'El último en embarcar', w:4},
  ordenador:{name:'El ordenador de a bordo', w:2},
};
export const GALLEY_LINES = [
  {id:'tizon-01', who:'tizon', at:'mission', text:'«Una cena. Quemé una cena. He servido miles desde entonces, y mira cómo me llaman.»'},
  {id:'tizon-02', who:'tizon', at:'mission', text:'«Sé cómo va la misión por lo que dejan en el plato. Hoy han repetido todos. Vamos bien.»'},
  {id:'tizon-03', who:'tizon', at:'mission', text:'«Hay dos clases de sopa: la que hago con lo que hay y la que hago con lo que queda. La de hoy todavía es de las primeras.»'},
  {id:'tizon-04', who:'tizon', at:'mission', text:'«He aprendido a cocinar con el cucharón atado a la muñeca. No es por la gravedad. Es por cómo se toman las curvas en esta nave.»'},
  {id:'guardia-01', who:'guardia', at:'mission', text:'«Esta noche he contado las luces del panel. Ciento doce. Ayer también eran ciento doce. No sabes lo bien que se duerme después de un turno así.»'},
  {id:'maquinas-01', who:'maquinas', at:'mission', text:'«Abajo hay una tuerca que no es de ningún sitio. Apareció en el último repaso. Todo funciona. Nadie se atreve a tirarla.»'},
  {id:'nuevo-01', who:'nuevo', at:'mission', text:'«Todavía me pierdo. Ayer buscaba mi litera y acabé en la bodega. Me quedé un rato, por disimular. Ahora creen que llevo el inventario.»'},
  {id:'contrato-01', who:'crew', at:'mission', role:'engineer', text:'«La nevera hace un ruido nuevo. Lo he apuntado en la lista de ruidos. La lista ya va por la segunda página.»'},
  {id:'contrato-02', who:'crew', at:'mission', text:'«Puse una foto de casa en la puerta de la nevera. A la semana había siete. Ya no se ve la puerta, pero la cocina parece más grande.»'},
  {id:'contrato-03', who:'crew', at:'mission', text:'«Hay una partida de cartas que empezó hace dos misiones. Nadie recuerda quién va ganando. Por si acaso, todo el mundo dice que va perdiendo.»'},
  {id:'tizon-05', who:'tizon', at:'jump', text:'«En los saltos, cada uno come a su hora. Dejo una olla al fuego y no pregunto. La olla baja sola. Nunca ha sido nadie.»'},
  {id:'tizon-06', who:'tizon', at:'jump', text:'«Antes de cada salto guardo un trozo de pan del día. Cuando está duro, es que ya falta poco. El ordenador es más exacto, pero no se puede mojar en la sopa.»'},
  {id:'guardia-02', who:'guardia', at:'jump', text:'«A las cuatro de la mañana la nave suena distinto. No peor. Distinto. Me hago un té y le hago compañía.»'},
  {id:'contrato-04', who:'crew', at:'jump', text:'«He puesto el reloj de la cocina con la hora del destino. Ahora desayunamos de noche, pero llegaremos con el sueño hecho.»'},
  {id:'ordenador-01', who:'ordenador', at:'jump', text:'Son las cinco y no hay nadie en la cocina. El ordenador de a bordo ha encendido la cafetera igualmente. En el registro ha escrito el motivo: costumbre.'},
];
