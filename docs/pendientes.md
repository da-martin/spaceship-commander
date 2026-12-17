# Pendientes

Tareas anotadas para más adelante. Al hacer una, se borra de aquí (el detalle va a su plan).

## Repaso de la aplicación (diciembre de 2026)

Repaso entero de programación, equilibrio, economía e historia. Los cinco puntos más urgentes ya están hechos (PR #185, `docs/plan-urgentes.md`): la nube (P1–P3), el mercado (E1), el reactor con Contra reloj (E2), el inicio de sesión (S1, S2) y cinco contradicciones de la historia (H1).

Lo que queda está abajo. «Comprobado» quiere decir que se reprodujo con un script o se confirmó leyendo el código. Los números de línea son de cuando se hizo el repaso, antes de los PR #184 y #186: hay que volver a comprobar cada punto antes de arreglarlo.

### Siguientes pasos recomendados

1. **Un bloque de arreglos acotados:** P8, E3, P6, P5 y P7, cada uno con su test.
2. **Un commit con los textos** (apartado «Historia y textos»), que es rápido y sin riesgo.
3. **El equilibrio aparte** (E4, E5 y los detalles), porque son decisiones de diseño: primero un plan con opciones.
4. Lo demás (servidor, limpieza) cuando haya hueco.

### Programación: cliente

- **P8. Una partida que no se puede leer se pierde.** Si `normState` falla, `load()` abre una partida vacía (`store.js:346`) y el siguiente guardado borra la buena. Es el riesgo más grave que queda. Arreglo: guardar aparte la copia que falló y avisar, en vez de pisarla.
- **P7. Código inyectado al importar una partida preparada.** `normState` no valida los id, y algunas vistas los meten en atributos sin escapar (`crew-view.js:29`, `review.js:65`). El chat, los nombres y los calendarios sí están bien escapados.
- **P6. Con la app abierta no cambia el día.** `dailyTick` solo corre al abrir y al recuperar el foco, así que una ventana abierta a medianoche sigue en el día anterior.
- **P5. Cambiar un hábito de libre a diario, o al revés, deja ¢ sin devolver** si ese día ya tiene marcas. `ui/modal.js:127` solo bloquea el paso de negativo a positivo.
- **P4. Dos pestañas abiertas se pisan.** El oyente de `storage` (`main.js:86`) solo copia la versión de la nube de la otra pestaña, y eso desactiva justo el conflicto que lo detectaría. Quedó fuera del arreglo de la nube.

### Programación: servidor

- **S3. Guardar con `rev > 0` cuando no hay partida en la base da un error 500** (comprobado; `src/index.js:346`).
- «Ángel» y «ángel» son cuentas distintas.
- Dos reparaciones a la misma nave a la vez se aceptan las dos (`src/alliance.js:1073`).
- Las suscripciones push aceptan cualquier URL https.
- Se puede crear una alianza ya en Aquerón, sin las pistas (`src/alliance.js:370`).
- Sin `SECRETS_KEY`, los secretos se guardan en claro sin avisar.

Está bien y no hace falta tocarlo: las consultas SQL, las sesiones, el cifrado, el web push y la autorización. Las dos migraciones `0013` funcionan; no hay que renombrarlas, porque se volverían a aplicar.

### Equilibrio y economía

Cuentas a 10 puntos de esfuerzo al día, en el momento del repaso:

| Fuente | ¢ al día |
|---|---|
| Tareas y hábitos | 50 |
| Material vendido (unos 10 al día, a unos 13 ¢) | unos 130 |
| Misiones | 120 (hasta 234 con Bodega y Motores al máximo) |

Una vez construidos los módulos de área, el material es la mayor fuente de ¢.

- **E3. El Anticipo daña la reputación cuando dice que no** (comprobado). Al zarpar, al salir a un capítulo o al perder la carrera, `finishContract` devuelve el anticipo como si abandonaras (`missions.js:40`). Con el monedero vacío, la bitácora dice «sin daño a la reputación» y justo después «Reputación dañada».
- **E4. Solo un rol de tripulante se paga solo.** Cuánto devuelve cada uno de lo que cobra:

| Rol | De Aprendiz a Élite |
|---|---|
| Prospección | 300 % → 180 % |
| Instrucción | 78 % → 62 % |
| Intendencia | 58 % → 43 % |
| Comercio | casi 0 (rebaja al comprar, y casi nadie compra) |

  Con el tope de 10 compras al día, Comercio vale todavía menos. Idea: que suba el precio de venta en vez de abaratar la compra.
- **E5. A partir de unos tres meses no hay en qué gastar.** Los módulos suman unos 17.000 ¢ y los cascos, 10.000. La especialidad de un casco (+8 %) da unos 10 ¢ al día, así que el Halcón tarda unos 100 días en pagarse.
  - **En parte resuelto con la nave insignia** (`docs/plan-nave-insignia.md`): 46.400 ¢ por alianza entre la obra (5.000) y las salas (41.400). Falta afinar sus precios con los ingresos reales de un jugador a los tres meses, y ver si basta para quien juega sin alianza.
- En los capítulos en grupo cobra la paga entera también quien no aporta.
- Cada tarea atrasada desgasta la nave todos los días, sin tope (`day.js:35`).
- Instrucción dice «diarios o semanales», pero también paga en los hábitos mensuales.
- Contra reloj compara por días, no por horas: lo marcado con el reactor el mismo día, antes de aceptar la misión, cuenta ×1,5. Como mucho gana un día. Se decidió dejarlo así; si se quiere cerrar, comparar la hora de marcado con `acceptedAt`.

### Historia y textos

- **Aquerón no está tan vacío.** «No hay nadie» es la lectura de los sensores; que después haya naves quietas, voces, el Barquero e Iria es trama. Pero el sistema genérico mete gente sin filtrar:
  - **Amenazas por tema.** `threatFor` (`config.js:152`) elige la amenaza solo por el tema de la misión, sin mirar el sistema (`core/missions.js:180`, `core/chapters.js:68`). En Aquerón salen **Piratas** en `aq-salto`, `aq-cerco`, `aq-escolta`, `aq-h04` y el final `aq-h08-sellar` («Una corbeta pirata…», «Dos cazas piratas…», «Casco enemigo»), y **Saboteadores** en `aq-restos`, `aq-reserva` y `aq-h01` (pasajeros, explosivos, cargas de corte). Las frases de casco de piratas y saboteadores (`core/voice.js`) también hablan de disparos y abordajes.
  - **Eventos de ruta.** `rollEvent` (`core/route.js:121-126`) tampoco filtra por sistema: en cualquier misión del catálogo pueden salir `beacon`, `smugglers`, `customs`, `settlers`, `peddler`, `ambush`, `transmission`, `station` y `wreck`, con supervivientes, contrabandistas, aduanas, colonos y muelles. Los de final (`shore-ship` y `seal-cracks`) sí son intencionados.
  - **Ambiente.** Exploración y Reconocimiento usan «Radiación» y «llamarada estelar» (`config.js:126`), y `plasma` habla de un río de plasma solar (`route-events.js:49`), aunque Aquerón no tiene estrella.
  - **Por qué no lo detecta el test.** `test/aqueron.test.js:72-89` solo revisa el texto de las 16 misiones del catálogo; no mira amenazas, eventos ni frases de casco.
  - **Arreglo posible:** filtrar amenazas y eventos por sistema (o dar a Aquerón amenazas y eventos propios sin personas: señales, ecos, polvo, fallos) y excluir las frases de puerto y pasajeros cuando `here().port` sea `false`.
- Las frases de los cascos al volver hablan de atracar y de café también en Aquerón, que no tiene puerto (mismo filtro por `here().port`).
- Salen «junto a el Puente» y «de el Puente» (`strikes.js:81`).
- «Los impactos fuertes salen la mitad de las veces» se entiende al revés: en realidad pasan del 30 % al 50 %.
- Dos reglas distintas se llaman «Escudos restringidos» (`config.js:153` y `:170`): una se puede anular con Moral alta y la otra no.
- Una partida antigua lee seguido en las novedades «corta (20)», luego «corta 20 (antes 15)» y luego «2, 4 y 6 tramos»; hoy son 3, 6 y 9.
- `docs/plan-aqueron.md:75` cita una bonificación que ya no existe.
- Erratas: `canopo.js:171` («Él mismo…»: no queda claro quién) y `zeta.js:151` («archivó vuestro informe» dos veces).

### Confirmaciones

Repaso de los botones que actúan sin pedir confirmación (diciembre de 2026). Ya están hechos «Deshacer última carga» (PR #216) y lo de prioridad crítica y alta (PR #217): eliminar tareas y hábitos, Escape en el repaso de ayer, la ventana de edición con cambios sin guardar y «Liberar todo» del reactor. Para un segundo toque, usar `wireConfirm` (`ui/confirm.js`).

**Prioridad media:**

- **C1. «Unirme» / «Unirme y zarpar» al aceptar una invitación** (`ui/alliance-view.js`). Te une a la alianza y, al zarpar, cancela tu misión actual cobrando solo la parte hecha. Lo avisa con texto, pero se hace con un toque.
- **C2. Votar «Sí» a un viaje o capítulo de la alianza** (`ui/alliance-view.js`). Si eres el último en votar, se zarpa al momento y se cancela tu misión.
- **C3. Desmarcar una tarea o un hábito hecho** (círculo ✓, `ui/rows.js`). Devuelve los ¢ y el material; al volver a marcarlo cuenta como de hoy, así que se pierde el día original.
- **C4. «Liberar» una entrada del reactor** (`ui/reactor-view.js`). Como «Liberar todo», pero con una sola entrada: paga hoy y no se puede volver a guardar.

**Prioridad baja** (no hace falta, salvo que se vea que da problemas):

- Gastos con el precio en el botón: mejorar módulo, contratar, ascender, recontratar, reparar, barrido de señal, saldar deuda, comprar y vender en el mercado e iniciar una simulación de VR. Gastar es su función y el precio se ve.
- «Cerrar sesión»: la partida local se queda y se vuelve a entrar sin perder nada.
- «Usar esta» en «Dos partidas distintas» (`sync/auth.js`): ya enseña el resumen de las dos partidas y se puede deshacer desde Guardar / cargar.
- «Rechazar» una invitación de alianza, «Preparar» en Focus (quita las líneas tachadas) y «Quitar fecha» de un proyecto.

### Limpieza

- `render()` repinta Commander aunque estés en Spaceship.
- La alianza se consulta cada 30 s aunque no tengas alianza.
- Queda código de las antiguas misiones urgentes (`agedMc`, `AGE_BONUS`).
