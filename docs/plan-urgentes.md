# Cinco arreglos urgentes (diciembre de 2026)

Salen de la revisión completa de la app. Un commit por punto, en este orden, cada uno con un test que falla sin el cambio y pasa con él. Los que cambian reglas para el jugador (reactor y mercado) traen su novedad del juego.

## 1. Inicio de sesión (servidor)

- **Peticiones desde otra web.** Antes de atender cualquier `/api/*` que no sea GET o HEAD: si trae un `Origin` distinto del del propio Worker (o `null`), 403 `{error:'origin'}`. Sin `Origin` se deja pasar: no viene de un navegador. La app de Android carga la web del propio Worker (`capacitor.config.json`), así que tiene el mismo origen.
- **Límite de intentos sin carreras.** `take()` (`src/lib/throttle.js`) suma el intento y lee el total en la misma sentencia (`INSERT … ON CONFLICT DO UPDATE … RETURNING n`), antes de hacer el trabajo. Sustituye a las parejas `throttled` + `bump`. En el login y el cambio de contraseña, que solo cuentan los fallos, el intento se suma antes de comprobar la contraseña y se devuelve si acierta.
- **Nadie bloquea la entrada de otro.** El contador del login pasa a ser por usuario e IP (10 cada 15 min), con uno por usuario mucho más alto (100) contra ataques desde muchas IP.

## 2. La nube (cliente)

El aviso de «hay cambios sin subir» vivía solo en memoria, y al volver a la app se subía sin mirar antes la nube.

- El enlace de la nube que guarda el dispositivo (`CLOUDKEY`) pasa a `{user, rev, dirty}`. Cada cambio tuyo pone `dirty`, también sin conexión; una subida correcta lo quita. Los guardados automáticos (cambio de día y señal del tablón) no lo ponen.
- La decisión, al abrir y al volver a la app (`lib/sync.js`, una función pura):

| La nube… | Sin cambios tuyos | Con cambios tuyos |
|---|---|---|
| sigue en tu versión | nada (sube lo automático si lo hay) | subir |
| tiene una versión nueva | adoptarla sin preguntar | preguntar (selector) |

- Si una subida choca (409) sin cambios tuyos, se adopta la nube en vez de sacar el selector.
- Al volver a la app, primero se mira la nube y después el cambio de día.
- Al abrir no se espera a la nube: el cambio de día se guarda como automático, y si respondes al repaso de ayer antes de que llegue la nube, eso cuenta como cambio tuyo y sale el selector en vez de perderse.
- Lo guardado durante una subida se sube al acabar, y solo se pone «guardado en la nube» si no queda nada pendiente.

Queda fuera el caso de dos pestañas abiertas a la vez.

## 3. Reactor y Contra reloj (economía)

- Con Contra reloj y sus versiones de historia (Puerto en llamas, El reactor cuenta los minutos, Antes del polvo, Antes de que calle), cada cosa cuenta según el día en que se marcó, no el día en que se libera. Lo marcado antes de aceptar la misión cuenta ×0,5, como lo que llega tarde: sin esa penalización, guardar una semana en el reactor y soltarla el primer día completaba la misión de golpe.
- En la carrera del final de Aquerón (capítulo final con varias versiones), lo marcado antes del día de salida no mueve la barra; sigue dando ¢, material y méritos. Los demás capítulos en grupo no cambian.
- Las misiones normales no cambian: guardar en el reactor para cerrar una misión sigue funcionando. Ventana de lanzamiento tampoco: con el reactor solo eliges qué cuenta ×2, y sigue siendo una cosa al día.

## 4. Mercado (economía)

- En cada sistema se pueden comprar como mucho `MARKET_BUY_DAY` (10) unidades de cada material al día. Vender no tiene tope.
- Comprar en un sistema y vender en otro (biomasa del Sistema Madre en Canopo, ×1,5 de media) deja como mucho unos 140-200 ¢ por día de compra, en vez de crecer con todo el dinero que se tenga.
- `ship.market = {day, sys, bought}` (`store.js`). La compra pasa al núcleo (`core/shipyard.js`); cada tarjeta del mercado dice cuántas quedan hoy.

## 5. Historia

| Dónde | Antes | Ahora |
|---|---|---|
| Aquerón, cap. 7 | «de años después de la llamarada» | «de después de que la Marea Lenta desapareciera» |
| Aquerón, cap. 2 | todas las esclusas cerradas, aunque una estaba abierta | «y, menos una, las esclusas cerradas desde dentro» |
| Aquerón, final «abrir» | la barca «a la deriva» | «amarrada a su muelle», como en la llegada posterior |
| Aquerón, los dos finales | «el salto de vuelta», aunque la nave se queda | ocurre esa noche, antes de alejarse del río |
| Betelgeuse, cap. 7 | baliza «quemada por el Apagón» (hace años) con un rastro de hace semanas | quemada por la llamarada |

`test/systems.test.js` mira también Aquerón al buscar saltos de años.
