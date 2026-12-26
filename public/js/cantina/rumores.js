/* Rumores de la cantina (docs/plan-cantina.md): lo que se dice en el puerto de tu última misión
 * completada, según su tipo. Los cuenta cualquier parroquiano de cualquier sistema y valen para
 * todas las misiones de su tipo. El texto se revisa primero en docs/cantina-rumores.md. */
export const MISSION_RUMORS = {
  'Exploración':[
    {id:'exp-01', text:'«Hay un chaval en el muelle con una carta de navegación pegada en la pared. Dice que una parte la habéis dibujado vosotros. El resto está en blanco. Es la parte que más le gusta.»'},
    {id:'exp-02', text:'«Han venido dos astrónomos preguntando por vosotros. Traían una lista de preguntas de tres páginas. Les he dicho que seguíais de viaje. De nada.»'},
    {id:'exp-03', text:'«Dicen que volvéis de un sitio al que no va nadie. Aquí hay quien no se cree nada hasta que ve los arañazos del casco. Ya han ido a verlos.»'},
  ],
  'Minería':[
    {id:'min-01', text:'«Huele a perforadora desde que habéis entrado. No es una queja. Bueno, un poco.»'},
    {id:'min-02', text:'«Tres personas me han dicho cuánto habéis sacado en el último trabajo. Tres cantidades distintas. Todas mejores que la verdad, seguro.»'},
    {id:'min-03', text:'«Se habla de vuestra última faena. De lo que pesaba, de lo que valía y de que alguien se ha quedado un trocito de recuerdo. No miro a nadie.»'},
  ],
  'Transporte':[
    {id:'tra-01', text:'«Lo que llevabais ha llegado bien. Lo sé porque nadie se ha quejado, y aquí la gente se queja hasta de lo que llega bien.»'},
    {id:'tra-02', text:'«Un capataz os ha puesto de ejemplo delante de su cuadrilla. “Así se lleva una carga”, ha dicho. Y se le ha caído una caja.»'},
    {id:'tra-03', text:'«Me han preguntado qué cabe en vuestra bodega. He dicho que casi todo. Espero no haberme pasado, porque uno hablaba de un piano.»'},
  ],
  'Chárter':[
    {id:'cha-01', text:'«Vuestro último pasaje habla muy bien de vosotros. De la comida, algo menos.»'},
    {id:'cha-02', text:'«Alguien ha preguntado si vuestra nave hace viajes de novios. He dicho que depende de los novios.»'},
    {id:'cha-03', text:'«Dicen que en vuestra nave se viaja a gusto: nadie hace preguntas y hay ventanilla. No sé cuál de las dos cosas valoran más.»'},
  ],
  'Patrulla':[
    {id:'pat-01', text:'«Desde vuestra última ronda se duerme mejor. Lo dice la del hostal, que vive de eso.»'},
    {id:'pat-02', text:'«Un capitán ha brindado por no haberse cruzado con nadie en todo el viaje. Creo que iba por vosotros.»'},
    {id:'pat-03', text:'«Dicen que ahí fuera está todo más tranquilo. Los únicos que protestan son los que venden escudos.»'},
  ],
  'Rescate':[
    {id:'res-01', text:'«Han pasado dos preguntando por vosotros. Tranquilos, no eran cobradores. Querían daros las gracias.»'},
    {id:'res-02', text:'«Una mujer ha preguntado cuál era vuestra mesa. Se ha sentado un momento, sin pedir nada, y se ha ido. Que gracias, y que no os entretenga.»'},
    {id:'res-03', text:'«Hoy hay gente cenando en su casa gracias a vosotros. Aquí se ha comentado en voz baja, que es como se comentan las cosas serias.»'},
  ],
  'Reconocimiento':[
    {id:'rec-01', text:'«Dicen que habéis visto algo ahí fuera y que no se puede contar. Así que ya lo sabe todo el mundo, cada uno a su manera.»'},
    {id:'rec-02', text:'«Vino alguien con un traje muy caro a preguntar qué mirabais ahí fuera. Le dije que las estrellas. Apuntó “estrellas”.»'},
    {id:'rec-03', text:'«Os fuisteis sin decir nada y habéis vuelto sin decir nada. Aquí no se habla de otra cosa.»'},
  ],
  'Escolta':[
    {id:'esc-01', text:'«Llegó todo el mundo. Es lo único que se ha dicho de vuestra escolta, y no se puede decir nada mejor.»'},
    {id:'esc-02', text:'«Dicen que ni se os vio hasta que hizo falta. En ese oficio, es un piropo.»'},
    {id:'esc-03', text:'«He oído a un piloto contar vuestra última escolta como si hubiera estado allí. No estuvo. Pero lo cuenta muy bien.»'},
  ],
};
