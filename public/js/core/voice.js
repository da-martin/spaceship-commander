/* El carácter de cada casco (docs/plan-naves.md, fase 7): sus frases en la bitácora.
 *
 * Salen de las fichas del plan. Cada casco tiene:
 *   leave  — al zarpar en una misión
 *   back   — al volver al sistema
 *   report — en el informe final de una misión cumplida
 *   aboard — al terminar un cambio de casco, ya con el casco nuevo puesto
 *   hits   — impactos de cada amenaza ({m}: el módulo dañado, con su artículo)
 *   blocks — bloqueos del escudo de cada amenaza
 * {en}, {de} y {a} son el sistema en el que está la nave con su preposición («en el Sistema Madre»,
 * «de Canopo», «al Umbral»). El Faro usa las frases de impacto de siempre (THREATS, en config.js): es la nave
 * de serie. Los demás, si no tienen frase para algo, también.
 *
 * Los textos son originales: recuerdan el ambiente de cada homenaje sin citar nombres,
 * personajes ni frases de las películas. */
import { state } from '../store.js';
import { pick } from '../util.js';
import { here, herePrep } from './ship.js';
import { sysPrep } from '../systems.js';

export const VOICE={
  faro:{
    leave:['El Faro suelta amarras. No es la nave más rápida, pero nunca ha fallado.',
      'El Faro enciende los motores sin prisa y pone rumbo, como cada vez.'],
    back:['Las luces {de} brillan en el casco del Faro. Ya estamos aquí.',
      'El Faro atraca en su sitio de siempre. En la cocina ya huele a café.'],
    report:['Otra misión cumplida, sin ruido.',
      'El Faro vuelve entero, como siempre. Nadie espera menos de él.'],
    aboard:['Sin adornos ni sorpresas: el Faro vuelve a ser el de siempre.',
      'Los módulos encajan como si nunca se hubieran movido. Aquí se está en casa.'],
  },
  halcon:{
    leave:['Siete motores a la vez. El Halcón ya está fuera antes de que se cierre la compuerta.',
      'El Halcón sale disparado del muelle. El piloto ni siquiera espera a que le den paso.'],
    back:['El Halcón frena en el último segundo, como siempre.',
      'El Halcón entra {en} rozando las balizas. En la torre de control, alguien suspira.'],
    report:['Ida y vuelta en lo que otros tardan en trazar la ruta.',
      'Rápido, limpio y con estilo. La tripulación ya lo está contando en la cantina.'],
    aboard:['Siete motores se encienden uno tras otro. El piloto ya pide pista.',
      'El Halcón vibra de impaciencia: la pintura aún está fresca y ya quiere salir.'],
    hits:{
      pirates:['Un disparo alcanza {m}. El piloto jura que el próximo lo esquiva.'],
      asteroids:['El Halcón esquiva diez rocas y la undécima golpea {m}.'],
      radiation:['La tormenta pilla al Halcón de costado y castiga {m}. Ni siete motores corren más que la luz.'],
      structure:['Al girar demasiado cerrado, el Halcón fuerza {m} más de la cuenta.'],
      saboteurs:['Alguien aflojó {m} mientras el Halcón esperaba en el puerto. En esta nave nadie sabe esperar.'],
    },
    blocks:{
      pirates:['Los piratas disparan donde el Halcón ya no está, y el escudo se ocupa del resto.'],
      asteroids:['El Halcón cruza el campo de rocas a toda velocidad y el escudo aparta las que no esquiva.'],
      radiation:['El escudo aguanta la tormenta el tiempo justo para que el Halcón salga de ella.'],
      structure:['El escudo sujeta el casco mientras el Halcón sale de la maniobra.'],
      saboteurs:['El escudo aísla la carga trampa antes de que el piloto termine de maldecir.'],
    },
  },
  sombra:{
    leave:['La Sombra sale con las luces apagadas. Nadie la ve irse.',
      'Rumbo fijado. Transpondedor apagado. La Sombra se va.'],
    back:['La Sombra vuelve como se fue: sin avisar.',
      'La Sombra atraca {en}. El registro del puerto no anota la hora.'],
    report:['Misión cerrada. Sin testigos.',
      'Objetivo cumplido. Nada que contar fuera de este informe.'],
    aboard:['Solo queda una luz mínima encendida. La Sombra no necesita más.',
      'Nadie en el muelle la ve terminar. Cuando miran, ya no está.'],
    hits:{
      pirates:['Los piratas no la ven hasta tenerla encima, pero un disparo a ciegas alcanza {m}.'],
      asteroids:['Con los sensores al mínimo, una roca roza {m}. Un precio aceptable.'],
      radiation:['La tormenta no distingue entre naves silenciosas y ruidosas. Alcanza {m}.'],
      structure:['Las facetas del casco crujen. Hay una grieta junto a {m}.'],
      saboteurs:['Alguien ha tocado {m}. La Sombra lo anota; no se le escapará dos veces.'],
    },
    blocks:{
      pirates:['Los piratas disparan a una sombra que ya no está. El escudo se traga el resto.'],
      asteroids:['El escudo aparta las rocas sin encender una sola luz.'],
      radiation:['El escudo absorbe la tormenta. En el puente, nadie levanta la voz.'],
      structure:['El escudo sostiene el casco. La Sombra no hace ruido ni para romperse.'],
      saboteurs:['Los sensores encuentran el sabotaje antes de que se active. La Sombra lo esperaba.'],
    },
  },
  halo:{
    leave:['El anillo del Halo empieza a girar. Allí fuera, cada día pesa más.',
      'El Halo se separa del muelle despacio. Alguien graba un mensaje para los que se quedan.'],
    back:['Al volver, siempre parece que hemos estado fuera más tiempo del que marca el reloj.',
      'El Halo atraca {en}. Los mensajes que esperaban se leen en silencio.'],
    report:['Datos nuevos para el archivo. Alguien, algún día, los necesitará.',
      'El anillo deja de girar. Lo aprendido ya viaja de vuelta con nosotros.'],
    aboard:['El anillo empieza a girar despacio y el peso vuelve a los pasillos.',
      'Alguien graba ya un mensaje para los que se quedan en el muelle.'],
    hits:{
      pirates:['Un proyectil atraviesa el borde del anillo y alcanza {m}.'],
      asteroids:['Una roca choca contra el anillo y la sacudida llega hasta {m}.'],
      radiation:['La tormenta atraviesa el anillo. El blindaje del eje protege {m} todo lo que puede.'],
      structure:['El anillo vibra al girar y una junta cede cerca de {m}.'],
      saboteurs:['Alguien ha desajustado {m}. En una nave pensada para viajes de años, eso no se perdona.'],
    },
    blocks:{
      pirates:['El escudo envuelve el anillo y los disparos se pierden en el vacío.'],
      asteroids:['Las rocas rebotan en el escudo y el anillo sigue girando.'],
      radiation:['El escudo y el blindaje del eje dejan pasar la tormenta como luz de otra época.'],
      structure:['El escudo mantiene el anillo en su sitio mientras se ajustan las juntas.'],
      saboteurs:['El escudo aísla la carga trampa lejos del anillo habitable.'],
    },
  },
  // Acorazado y nave de chárter: lleva pasaje y carga de otros, y cumple cada contrato al pie de la letra.
  bastion:{
    leave:['El Bastión se despega del muelle despacio, placa a placa.',
      'Los pasajeros ocupan sus asientos en silencio. El Bastión no sale hasta que el último contrato está firmado.'],
    back:['El Bastión vuelve con arena de otros mundos entre los remaches.',
      'El Bastión atraca {en}. Cada pasajero baja en el orden en que subió.'],
    report:['Resistimos. Es lo que hace el Bastión.',
      'Contrato cumplido al pie de la letra. El Bastión nunca ha perdido un pasajero.'],
    aboard:['Las placas del caparazón encajan una a una. El Bastión está listo para firmar contratos.',
      'El Bastión aguanta su primer atraque sin un rasguño. Los pasajeros ya hacen cola.'],
    hits:{
      pirates:['Los piratas apuntan a la carga. Las placas sobre {m} se doblan, pero aguantan.'],
      asteroids:['Las rocas golpean el caparazón como granizo; una abolla las placas junto a {m}.'],
      radiation:['La tormenta se cuela entre los remaches y castiga {m}.'],
      structure:['Una placa del caparazón se suelta y arrastra {m}.'],
      saboteurs:['Un pasajero ha roto su palabra y ha dañado {m}. En el Bastión, eso no se olvida.'],
    },
    blocks:{
      pirates:['Los disparos se estrellan contra el escudo y el caparazón ni se entera.'],
      asteroids:['El escudo y las placas, una capa tras otra. Las rocas no pasan.'],
      radiation:['El escudo cubre el caparazón y los pasajeros no notan nada.'],
      structure:['El escudo sujeta las placas mientras la tripulación las remacha de nuevo.'],
      saboteurs:['El escudo contiene la carga trampa. El contrato de ese pasajero queda anulado.'],
    },
  },
  tridente:{
    leave:['Las tres proas del Tridente cortan la niebla del muelle.',
      'El Tridente se aleja con las luces de sus tres proas encendidas, como una calle de noche.'],
    back:['Desde el puente, las luces {de} parecen una ciudad bajo la lluvia.',
      'El Tridente vuelve {a}. Alguien deja una luz encendida en la cocina para los que hacen guardia.'],
    report:['Otra tripulación que vuelve a casa gracias a nosotros.',
      'Misión cumplida. En el Tridente, nadie se queda atrás.'],
    aboard:['Las tres proas se encienden a la vez, como una calle de noche.',
      'En el Tridente nadie se queda atrás: la tripulación cuenta cabezas antes de soltar amarras.'],
    hits:{
      pirates:['Un disparo entra por una de las proas laterales y alcanza {m}.'],
      asteroids:['Una roca choca contra el travesaño y la sacudida llega a {m}.'],
      radiation:['La tormenta ilumina las tres proas como un letrero de neón y quema {m}.'],
      structure:['Un mamparo cede junto a {m}. El travesaño reparte el golpe entre las tres proas.'],
      saboteurs:['Alguien a bordo ha dañado {m}. En el Tridente duele más: aquí se cuida de todo el mundo.'],
    },
    blocks:{
      pirates:['El escudo cubre las tres proas a la vez y los disparos se pierden.'],
      asteroids:['Las rocas resbalan por el escudo como lluvia en un cristal.'],
      radiation:['El escudo se ilumina con la tormenta. Desde dentro parece un anuncio gigante.'],
      structure:['El escudo sostiene el travesaño mientras la tripulación lo refuerza.'],
      saboteurs:['El escudo encierra la carga trampa en una proa vacía.'],
    },
  },
  arca:{
    leave:['Los cuatro pontones del Arca van llenos. Por delante, días de pasillos oscuros.',
      'El Arca sale del muelle con un gruñido de metal. El turno de noche ya está en sus puestos.'],
    back:['El Arca atraca y la tripulación cuenta las horas extra.',
      'El Arca vuelve {a}. Nadie comenta el ruido que se oía en la bodega tres.'],
    report:['Carga entregada. Nadie pregunta qué había dentro.',
      'Trabajo hecho. La paga llega; el café de la cantina sigue siendo malo.'],
    aboard:['Los cuatro pontones crujen al encajar. El turno de noche ya está en sus puestos.',
      'El Arca cruje al asentarse. Nadie comenta qué ruido era ese.'],
    hits:{
      pirates:['Los piratas abren fuego contra los pontones y la metralla alcanza {m}.'],
      asteroids:['Una roca golpea un pontón y el eco recorre los pasillos hasta {m}.'],
      radiation:['La tormenta apaga las luces de medio pasillo y castiga {m}.'],
      structure:['Algo golpea el casco cerca de {m}. En el Arca nadie quiere ir a mirar solo.'],
      saboteurs:['Hay cables cortados junto a {m}. Nadie del turno de noche sabe nada.'],
    },
    blocks:{
      pirates:['El escudo aguanta los disparos y los pontones siguen enteros.'],
      asteroids:['Las rocas rebotan contra el escudo. En la cantina ni levantan la vista.'],
      radiation:['El escudo se traga la tormenta. Las luces del pasillo parpadean, pero no se apagan.'],
      structure:['El escudo sujeta el casco mientras alguien, por fin, va a mirar.'],
      saboteurs:['El escudo contiene la carga trampa. Nadie del turno de noche sabe nada, otra vez.'],
    },
  },
  mantis:{
    leave:['La Mantis abre las mandíbulas y se desliza fuera del muelle. No hace ruido hasta que hace falta.',
      'La Mantis sale despacio. Cuando salta, ya es tarde.'],
    back:['La Mantis entra {en} con las mandíbulas cerradas, como si no hubiera soltado nada en todo el viaje.',
      'La Mantis atraca {en} en silencio. Solo entonces afloja el agarre.'],
    report:['Contacto cerrado. La Mantis no suelta hasta que el trabajo está hecho.',
      'Golpe corto, agarre firme. Objetivo cumplido.'],
    aboard:['Las mandíbulas encajan con un chasquido seco. La Mantis espera, quieta.',
      'La Mantis pliega las patas sobre el casco nuevo. Parece dormida, pero no lo está.'],
    hits:{
      pirates:['Un disparo entra por el flanco y alcanza {m}. La Mantis se cierra sobre la amenaza.'],
      asteroids:['Una roca golpea el costado y sacude {m}. La Mantis se agarra al rumbo y no lo suelta.'],
      radiation:['La tormenta quema {m}. La Mantis aguanta inmóvil, esperando a que pase.'],
      structure:['Un golpe abre una grieta junto a {m}. La Mantis aferra la estructura para mantenerla en su sitio.'],
      saboteurs:['Alguien ha tocado {m} a bordo. La Mantis no va a soltar a quien lo hizo.'],
    },
    blocks:{
      pirates:['El escudo detiene los disparos. La Mantis ya ha elegido por dónde saltar.'],
      asteroids:['Las rocas resbalan por el escudo mientras la Mantis mantiene el rumbo.'],
      radiation:['El escudo aguanta la tormenta. La Mantis espera, quieta, detrás.'],
      structure:['El escudo sostiene el casco mientras la Mantis aferra la grieta.'],
      saboteurs:['El escudo encierra la carga trampa. La Mantis no suelta.'],
    },
  },
  dardo:{
    leave:['El Dardo fija el rumbo y sale en línea recta.',
      'Sin rodeos, sin margen. El Dardo ya va en ruta.'],
    back:['El Dardo atraca {en} clavado en la hora prevista.',
      'De vuelta {en}, punto a punto. Ni un grado de más.'],
    report:['Entrega hecha. El Dardo ya apunta a la siguiente.',
      'Ruta cumplida en línea recta. Sin desvíos.'],
    aboard:['Placas nuevas sobre soldaduras viejas. El Dardo calibra el rumbo y apunta.',
      'El Dardo queda en el riel, listo para salir disparado.'],
    hits:{
      pirates:['Un disparo roza la quilla y alcanza {m}. El Dardo corrige el rumbo sin perder la línea.'],
      asteroids:['Una roca golpea {m} en un paso que era justo. El Dardo recalcula la ruta en silencio.'],
      radiation:['La tormenta desajusta la navegación y quema {m}. El Dardo recompone la ruta a ciegas.'],
      structure:['La vibración abre una grieta junto a {m}. El Dardo la anota y mantiene la línea.'],
      saboteurs:['Alguien ha alterado la ruta en {m}. El Dardo lo detecta por una desviación de medio grado.'],
    },
    blocks:{
      pirates:['Los disparos pasan por donde el Dardo ya no está. El escudo cubre el resto.'],
      asteroids:['El Dardo se cuela entre las rocas por un hueco justo; el escudo aparta las que sobran.'],
      radiation:['El escudo aguanta la tormenta mientras el Dardo mantiene el rumbo.'],
      structure:['El escudo sostiene el casco mientras el Dardo recompone la ruta milímetro a milímetro.'],
      saboteurs:['El escudo aísla la carga trampa. El Dardo marca la desviación y sigue.'],
    },
  },
  mula:{
    leave:['La Mula gruñe, escupe humo y se aparta del muelle. La carga va atada; lo demás, ya se verá.',
      'El bastidor cruje y la Mula sale despacio. No tiene prisa y tampoco la finge.'],
    back:['La Mula atraca {en} con un chirrido largo. Fea, pero entera.',
      'La Mula vuelve {a} cargada de golpes y de historia. Sigue en pie.'],
    report:['Trabajo hecho. Sin prisa, sin florituras, sin una pieza de más.',
      'Encargo cerrado. La Mula no presume, pero cumple.'],
    aboard:['El bastidor nuevo cruje al apretar los tornillos. La Mula ya está lista para cargar.',
      'La Mula se sacude en el muelle y se queda quieta. Fea, útil y lista.'],
    hits:{
      pirates:['Los piratas acribillan el bastidor y la metralla alcanza {m}. La Mula gruñe y sigue.'],
      asteroids:['Una roca golpea un contenedor y la sacudida llega a {m}. La Mula aguanta el golpe.'],
      radiation:['La tormenta se cuela por las juntas y quema {m}. La Mula ya ha visto peores.'],
      structure:['Un soporte cede con un quejido y daña {m}. La Mula suena a chatarra, pero no para.'],
      saboteurs:['Alguien ha aflojado cables en {m}. En una nave con todo a la vista, cuesta creerlo.'],
    },
    blocks:{
      pirates:['El escudo para los disparos y el bastidor ni se entera.'],
      asteroids:['Las rocas rebotan en el escudo. En la bodega suena, pero no pasa nada.'],
      radiation:['El escudo se come la tormenta. La Mula sigue gruñendo como siempre.'],
      structure:['El escudo sujeta la carga mientras la tripulación aprieta el soporte.'],
      saboteurs:['El escudo contiene la carga trampa. La Mula ni se inmuta.'],
    },
  },
  yunque:{
    leave:['El Yunque no despega: se suelta del muelle y el muelle parece alejarse.',
      'Los motores del Yunque empujan despacio. Lo que mueve no vuelve atrás.'],
    back:['El Yunque atraca {en} y el muelle entero lo nota.',
      'El Yunque vuelve {a} sin prisa. Nada lo ha desviado.'],
    report:['Aguantó. El Yunque no sabe hacer otra cosa.',
      'Trabajo cerrado. El Yunque sigue en pie, como siempre.'],
    aboard:['El Yunque asienta su masa en el muelle orbital y las grúas tardan en soltarlo.',
      'Placas nuevas sobre una mole vieja. El Yunque no ha cambiado de carácter.'],
    hits:{
      pirates:['Los disparos repican contra las placas del Yunque y abren una brecha en {m}. El Yunque ni se desvía.'],
      asteroids:['Una roca enorme golpea el blindaje y sacude {m}. El Yunque acusa el peso y sigue.'],
      radiation:['La tormenta azota {m}. El Yunque la aguanta como aguanta todo: sin moverse.'],
      structure:['Un crujido recorre el casco y cede un soporte junto a {m}. El Yunque no da un paso atrás.'],
      saboteurs:['Una carga estalla cerca de {m}. El Yunque absorbe el golpe y no pregunta.'],
    },
    blocks:{
      pirates:['Los disparos se apagan contra el escudo. El Yunque no se inmuta.'],
      asteroids:['Las rocas se parten contra el escudo. El Yunque sigue empujando.'],
      radiation:['El escudo se traga la tormenta. Detrás, el Yunque no se ha movido.'],
      structure:['El escudo sujeta el casco. El Yunque mantiene la presión hasta que todo calla.'],
      saboteurs:['El escudo contiene la explosión. El Yunque ni lo nota.'],
    },
  },
};

const fill=(t)=>t.replace('{en}',herePrep('en')).replace('{de}',sysPrep(here(),'de')).replace('{a}',sysPrep(here(),'a'));
const voice=()=>VOICE[state.ship.hull]||VOICE.faro;
// Una frase del casco que llevas para `kind` ('leave', 'back', 'report' o 'aboard').
export const hullSays=(kind)=>{ const v=voice()[kind]; return v?.length?fill(pick(v)):null; };
// Impacto o bloqueo de la amenaza `threat`: la mitad de las veces, la frase del casco (si la tiene);
// si no, una de las de siempre (`fallback`). Así cada casco se nota sin perder variedad.
function threatLine(kind,threat,fallback){
  const own=voice()[kind]?.[threat];
  return own?.length&&Math.random()<0.5?pick(own):pick(fallback);
}
export const hullHit=(threat,fallback)=>threatLine('hits',threat,fallback);
export const hullBlock=(threat,fallback)=>threatLine('blocks',threat,fallback);
