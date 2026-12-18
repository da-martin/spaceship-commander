# 2026-12-17 — Stats de casco (Blindaje y Maniobra)

- **Pregunta:** los cascos se sienten todos iguales; ¿añadir stats básicos (Blindaje 1–10 %, Maniobra 1–10 %) y subir el daño de los impactos para que tengan sentido?
- **Modo:** profundo.
- **Consultas relacionadas:** ninguna (primera).

## Conclusión

Sí a diferenciar los cascos, pero no con dos porcentajes positivos del 1–10 % para todos. Un ±5 % sobre impactos enteros (6/9/12) o tramos de 10 puntos se redondea a nada; dos stats solo positivos dejan al Faro por debajo; se pisan con Motores (+6 %/nivel) e Ingeniería; y un +10 % de Blindaje ahorra ~2 % de la paga frente a ~10 % de esfuerzo que ahorra un +10 % de Maniobra.

Propuesta: perfiles con contrapartida (Faro 0 / 0), Blindaje en puntos enteros por impacto, Maniobra en % de avance, sin subir `HIT`, y verlos en Astillero, panel de misión y bitácora. Detalle en [docs/plan-cascos-stats.md](../../plan-cascos-stats.md).

## Evidencia

- **GameGene, joseki «Give each companion something no one else can do»** — Smash Bros. Brawl (Sakurai) exigía algo que solo ese personaje pudiera hacer y sin solaparse; KOTOR II dio una habilidad fuerte a cada compañero para que los no-Jedi valieran en algunas situaciones; Shadow Tactics separa a los suyos por su especial y su distracción. Stats en % compartidos tienden a borrar eso. https://gamegene.app/joseki/give-each-companion-a-unique-role
- **FTL (Subset Games)** [作り手の言葉][Web] — Justin Ma: los diseños de nave existen para favorecer una forma de empezar y una estrategia distintas; las razas salieron primero del gameplay. https://www.player.one/ftl-advanced-edition-exclusive-interview-ftl-creator-discusses-new-ships-new-race-and-372389
- **GameGene, joseki «Raise difficulty with new patterns and speed, not inflated numbers»** — Griesemer (Halo 3): subir el daño no era la forma de hacerlo más difícil, solo hacía más pesado el castigo; subieron la velocidad. https://gamegene.app/joseki/difficulty-by-new-patterns-not-numbers
- **Cogmind (Josh Ge)** [GameGene] — piezas rompibles y builds que se rehacen (la blindada se rompe y vuelve como hacker); zonas difíciles opcionales para que ningún build choque con un muro. https://gamegene.app/library/records/claims/241995fb-bed6-4831-b457-e049241d70fc · https://gamegene.app/library/records/claims/20c68396-7f1d-489c-a75e-57d362f0dc45
- **[一般知識・未検証]** Into the Breach separa escuadrones por reglas, Slay the Spire por mecánicas de clase; los sims suelen usar puntos de blindaje/velocidad de decenas para que se lean.

## Próximos pasos (y qué resultado cambiaría la decisión)

1. Implementar `armor`/`maneuver` en `HULLS` con Faro 0 / 0 y la tabla inicial del plan, visibles en Astillero, panel de misión y bitácora. Si en una semana no se distingue el casco sin leer el nombre, subir los valores o pasar a una regla propia por casco.
2. Medir daño y reparaciones con Faro, Halcón y Bastión. Si las reparaciones bajan de ~10 % o suben de ~30 % de la paga, recalibrar blindaje (nunca `HIT`).
3. Comprobar si la Maniobra se convierte en más ¢/día o si el tablón (ofertas al día) ya era el cuello de botella. Si lo es, el valor de la Maniobra es solo terminar antes, y el blindaje puede subir.

## Seguimiento (2026-12-17) — ¿la regla de «ningún casco es mejor que otro» quita sensación de progreso?

**Conclusión.** La regla se queda, pero escrita como «ningún casco domina a otro» (no «todos valen igual»): fortalezas grandes pagadas con debilidades reales. La progresión vertical ya la llevan los módulos, la tripulación y los rangos; el casco es una clase que se conserva y se remonta por 150 ¢, y su desbloqueo es un hito. El riesgo real no es la regla, sino que un casco pagado a 1 000–2 000 ¢ con diferencias de ±1–2 se sienta como un cambio de nada: por eso los valores deben notarse y no se rebajan para «igualar». Si tras probar se echa en falta un carril de progreso con ¢, el plan B es una puesta a punto del casco (niveles acotados de blindaje/maniobra con ¢), que además ataca el E5.

**Evidencia añadida.**
- GameGene, joseki «Don't stack weapons into strict upgrade tiers; give each one a reason to pick it» — Nuclear Throne (Vlambeer: arma muy fuerte con debilidad clara), Monster Hunter (sin solapar rol/alcance/ritmo); la excepción es Minecraft (netherite sube un escalón y el diamante se recicla como material). https://gamegene.app/joseki/keep-every-weapon-worth-picking
- GameGene, joseki «Let meta progression widen the options rather than add power» — Tom Cadwell (Riot, GDC 2015): desbloqueos que añaden cosas nuevas en vez de poder, con FTL de ejemplo; Rogue Legacy, Everspace y Against the Storm sí dan poder a propósito para convertir la pérdida en mejora. https://gamegene.app/joseki/grow-meta-progression-in-breadth-not-power
- Fate/Grand Order (Yosuke Shiokawa) [GameGene] — nada de inflar la fuerza; ninguno igual a otro, todos con su momento. https://gamegene.app/library/records/claims/a640fcb6-d4b7-49ec-88d5-df068b276159
- Blue Prince (Tonda Ros) [GameGene] — una tabla de orden por fuerza hace que al elegir dejes de pensar. https://gamegene.app/library/records/claims/bda387c6-2d8f-4b9a-9230-524ae5f1317b
- Matiz: los josekis vienen de roguelikes y armas; aquí los cascos son persistentes y no hay «runs» que perder. La parte de ensanchar opciones se traslada; el poder vertical vive en módulos y tripulación.

**Próximos pasos** (los mismos del plan; el punto 1 añade «que las fortalezas se noten»): implementar `armor`/`maneuver` con Faro 0 / 0 y la tabla inicial; medir daño/reparaciones y días por misión; decidir si hace falta la puesta a punto del casco solo si falta sensación de progreso.

## Huecos que quedan

- GameGene no tiene registros de sistemas de stats de casco; los precedentes son de roles de personajes, dificultad y piezas rompibles.
- El valor real de la Maniobra depende de si las ofertas del tablón limitan las misiones al día; no medido.
- Los números de reparación salen de suponer 10 pts/día y escudo bien usado; faltan ingresos reales de una partida larga.
