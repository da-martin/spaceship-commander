# Instrucciones para agentes

## Idioma de las respuestas

Responde en el mismo idioma en el que te escribió el usuario en su último mensaje. Si te habla en español, responde en español; si te habla en inglés, en inglés. Mantén ese idioma aunque el código, los mensajes de error o la documentación que leas estén en otro.

## Cambios en el código

Modifica archivos solo cuando el usuario te lo pida claramente, por ejemplo con «arréglalo», «aplica la opción 2» o «haz el cambio». Si te hace una pregunta, te pide opiniones u opciones, o dice cuál prefiere sin pedirte que la apliques, responde con texto y no toques ningún archivo. Si dudas, pregunta antes de cambiar nada.

## Antes de abrir un PR

- Ejecuta `npm test` y comprueba que todo pasa. El check **test** lo vuelve a ejecutar en cada PR.
- Añade o ajusta un test que falle sin tu cambio y pase con él. Si no se puede, explica por qué en el PR.
- En la descripción del PR, en el idioma del usuario: qué cambia, por qué y cómo lo has comprobado. No digas que algo funciona si no lo has comprobado.

## Mapa del código

- `public/js/config.js`: tablas y constantes del juego (rangos, cascos, amenazas, novedades).
- `public/js/core/`: las reglas del juego, sin DOM: misiones, nave, tripulación, el muelle orbital (`refit.js`), las frases de cada casco (`voice.js`)… No importa nada de `ui/` (lo comprueba `test/architecture.test.js`).
- `public/js/store.js`: la partida guardada y su normalización, también la de partidas antiguas.
- `public/js/ui/`: las vistas. `features/`, `integrations/` y `sync/`: el resto del cliente.
- `public/js/missions.js`, `public/js/systems/` y `public/js/rpg/`: contenido (misiones, historias de cada sistema, holocubierta).
- `src/`: el Worker de Cloudflare (servidor). `migrations/`: la base de datos D1.
- `test/`: tests con `node --test`, uno por área (`refit.test.js`, `voice.test.js`…).
- `docs/plan-*.md`: el diseño de cada parte. `docs/plan-arquitectura.md` explica la estructura y sus reglas.
