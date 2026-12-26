/* La señal, en las cantinas (docs/plan-cantina.md, «La señal»): lo que contesta cada parroquiano
 * cuando le preguntas por ella. Solo datos. El texto se revisa primero en docs/cantina-senal.md.
 * Nadie averigua nada, y nadie nombra el sitio ni dice qué puede ser (un test busca las palabras
 * que lo destriparían).
 *   SIGNAL_ASK — la pregunta del botón: la primera vez que se le pregunta a alguien, y después
 *   SIGNAL_ANSWERS — las tres respuestas de cada uno, siempre en este orden y en días distintos */
export const SIGNAL_ASK = {first:'¿Te suena una señal que no sale en ningún mapa?', again:'¿Has averiguado algo de la señal?'};
export const SIGNAL_ANSWERS = {
  nela:[
    {id:'senal-nela-01', text:'«No. Y por esta barra pasa todo lo que se cuenta en el puerto. Si no ha pasado por aquí, no sé qué decirte. Y no me pasa mucho.»'},
    {id:'senal-nela-02', text:'«He preguntado en la barra, turno por turno. Nadie sabe nada. Uno me ha pedido que, si me entero, se lo cuente. Ya somos dos esperando.»'},
    {id:'senal-nela-03', text:'«Sigo sin nada. Aquí se sabe quién debe dinero en tres sistemas, y de tu señal no hay ni un chisme. Ni siquiera uno inventado. Eso es lo que no entiendo.»'},
  ],
  evaristo:[
    {id:'senal-evaristo-01', text:'«Cuarenta años en este muelle y es la primera vez que me lo preguntan. No me gusta. A mi edad, las primeras veces ya se habían acabado.»'},
    {id:'senal-evaristo-02', text:'«Le pregunté a un compañero con el que cargué media vida. Me dijo que no con la cabeza antes de que acabara la frase.»'},
    {id:'senal-evaristo-03', text:'«Ya no viene a jugar a las cartas. Cuarenta años de amistad, y ha sido por una pregunta. Mejor lo dejamos.»'},
  ],
  pia:[
    {id:'senal-pia-01', text:'«No la he oído. Y yo reparto en los once muelles. Si alguien supiera algo, ya me habría pedido que lo llevara en un sobre.»'},
    {id:'senal-pia-02', text:'«Pregunté por tu señal en el muelle seis. Se rieron tanto que vinieron los del siete a ver qué pasaba. Ahora me saludan haciendo pitidos.»'},
    {id:'senal-pia-03', text:'«Siguen con los pitidos. Hoy uno me ha dado un sobre para ti. Dentro pone “bip”. Lo siento, tenía que entregarlo.»'},
  ],
  sabela:[
    {id:'senal-sabela-01', text:'«No. En esta ciudad, todo lo que parpadea quiere venderte algo. Si esa señal no vende nada, no sé qué decirte.»'},
    {id:'senal-sabela-02', text:'«He preguntado a los de mi turno. Nada. Dicen que descanses, y que la lluvia también suena a cosas si la escuchas mucho rato.»'},
    {id:'senal-sabela-03', text:'«Anoche, al cerrar, me quedé un rato escuchando, por si acaso. Solo llovía. No sé qué esperaba. Me fui a casa más deprisa que otros días.»'},
  ],
  ovidio:[
    {id:'senal-ovidio-01', text:'«¿Sin origen? Eso es la antena. Siempre es la antena. La gente quiere un misterio, y lo que tiene es un cable flojo.»'},
    {id:'senal-ovidio-02', text:'«Se lo he contado a otro técnico. Dice que no es la antena, que es el receptor. Hemos discutido una hora. En que es una avería estamos de acuerdo.»'},
    {id:'senal-ovidio-03', text:'«¿Que la antena y el receptor están bien? Entonces es el cable. Y si no es el cable, prefiero que no me lo digas.»'},
  ],
  dimas:[
    {id:'senal-dimas-01', text:'«No me suena. Pregunto en la fundición y te digo.»'},
    {id:'senal-dimas-02', text:'«Lo conté en la fundición. Se rieron todos. Yo también me reí, un segundo más tarde, como hago siempre.»'},
    {id:'senal-dimas-03', text:'«Ahora, cuando algo pita en el taller, gritan que ha llegado mi señal. Hoy ha sido la olla del comedor. Me han aplaudido.»'},
  ],
  odalys:[
    {id:'senal-odalys-01', text:'«No sé nada de eso. Pero gracias por preguntarlo bajito. Las lechugas no se asustan. La gente, sí.»'},
    {id:'senal-odalys-02', text:'«He preguntado a los más mayores. No les suena. Uno me ha pedido que se lo contara otra vez. Creo que solo quería charlar.»'},
    {id:'senal-odalys-03', text:'«Nadie sabe nada. Te he guardado unos rábanos. No tienen que ver con la señal, pero no quería que te fueras con las manos vacías.»'},
  ],
  casilda:[
    {id:'senal-casilda-01', text:'«No. Y mira que paso horas ahí fuera, oyendo cosas que no debería. Esa no la he oído nunca.»'},
    {id:'senal-casilda-02', text:'«En el último vuelo subí el volumen de todo, por si la oía. Se oía el casco, el motor y al pasajero, que me pidió que lo bajara.»'},
    {id:'senal-casilda-03', text:'«He repasado las grabaciones de todo el año. No está. Así que, o no ha pasado por aquí, o solo la oís vosotros.»'},
  ],
  nicanor:[
    {id:'senal-nicanor-01', text:'«Una señal que aparece y se va es un aparato mal ajustado. No es una ofensa. Nos pasa a todos.»'},
    {id:'senal-nicanor-02', text:'«He consultado el manual de vuestro escáner. Página treinta: “pueden aparecer lecturas sin origen”. No dice por qué, pero lo dice con mucha seguridad.»'},
    {id:'senal-nicanor-03', text:'«Me he leído el manual entero. Esa frase sale una vez y no se vuelve a mencionar. Ni en el índice. Yo lo dejaría en mal ajustado.»'},
  ],
  renko:[
    {id:'senal-renko-01', text:'«No la he oído. Claro que, de lo que pasa ahí fuera, yo me he perdido la mitad. Pregunta a alguien que viaje despierto.»'},
    {id:'senal-renko-02', text:'«Pregunté a unos que acababan de despertar. Fue mala idea. No sabían nada de una señal, ni de qué día era, ni de quién era yo.»'},
    {id:'senal-renko-03', text:'«He mirado el registro de mi remolcador. Años de viaje y ni una línea sobre eso. Claro que a mí tampoco me menciona.»'},
  ],
  leandra:[
    {id:'senal-leandra-01', text:'«No consta. Cuando digo que algo no consta, casi siempre miento. Esta vez es verdad, y es una sensación rarísima.»'},
    {id:'senal-leandra-02', text:'«Pedí el expediente de tu señal. Me contestaron que no existe. Todavía no les había dicho cuál quería.»'},
    {id:'senal-leandra-03', text:'«Me han cambiado de mesa. Dicen que es por la luz. En la nueva no hay ninguna. No vuelvas a preguntármelo.»'},
  ],
  jacinta:[
    {id:'senal-jacinta-01', text:'«Eso es la nave. El metal se encoge con el frío y se queja. Todas lo hacen. La vuestra será más sentida.»'},
    {id:'senal-jacinta-02', text:'«He preguntado en el taller. Que le deis un golpe al escáner. Sin rabia, en el lado izquierdo. Funciona con casi todo.»'},
    {id:'senal-jacinta-03', text:'«¿Le disteis el golpe y sigue? Pues dadle otro. No se me ocurre nada más, y mira que llevo años escuchando metal.»'},
  ],
  tadea:[
    {id:'senal-tadea-01', text:'«No la conozco. Pero pregunto. Aquí baja todo el que tiene sed, y en Canopo eso es todo el mundo.»'},
    {id:'senal-tadea-02', text:'«He preguntado a los que han bajado esta semana. A nadie le suena. Pero uno se bebió el vaso de un trago, y aquí eso no lo hace nadie.»'},
    {id:'senal-tadea-03', text:'«He dejado de preguntar. La última vez, alguien se fue sin terminarse el agua. En Canopo. Todavía tengo el vaso ahí.»'},
  ],
  baltasar:[
    {id:'senal-baltasar-01', text:'«No. Pero un piloto de Canopo nunca dice que no sabe algo. Haz como si te hubiera dicho que no puedo contártelo.»'},
    {id:'senal-baltasar-02', text:'«He preguntado a los de mi promoción. Ninguno sabe nada, y lo han reconocido. Eso no había pasado nunca.»'},
    {id:'senal-baltasar-03', text:'«Volví a preguntarles, por si era un secreto. Los secretos se notan en la cara. No era eso. No lo saben, y ya está.»'},
  ],
  macario:[
    {id:'senal-macario-01', text:'«¿Una señal misteriosa? Eso te lo ha vendido alguien. Dime cuánto pagaste y te digo si te engañaron mucho.»'},
    {id:'senal-macario-02', text:'«Se lo he contado a la clientela. Se han reído hasta la hora de comer. He vendido más sombra que en todo el mes. Si tienes otra, tráela.»'},
    {id:'senal-macario-03', text:'«Hoy me han pedido que lo contara otra vez. He empezado, y no le he encontrado la gracia. Será el calor.»'},
  ],
};
