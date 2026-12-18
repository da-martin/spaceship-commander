# Perfil del juego

- **Género y formato:** gamificación de tareas y hábitos personales con tema de nave espacial; PWA estática con partida en `localStorage`, Worker de Cloudflare y D1; un jugador, con alianzas (chat, viajes, capítulos en grupo).
- **Escala (inferido):** proyecto personal de desarrollo pequeño; partidas de meses.
- **Experiencia buscada (pilares):**
  - Lo que se hace fuera (tareas, hábitos) mueve la nave; el juego premia la constancia diaria.
  - Nada de plazos ni castigos injustos: misiones sin plazo, impactos repartidos por tramos, no castigar al más activo (docs/plan-sin-urgentes.md, docs/plan-impactos-tramos.md).
  - Cada casco es carácter y una especialidad pequeña; ninguno es mejor en todo (docs/plan-naves.md).
  - El daño se nota y reparar cuesta, pero no asfixia: ~19,5 % de la paga de una misión normal en reparaciones.
- **Restricciones, y lo que se descartó:**
  - No se sube `HIT` para justificar stats defensivos; si hay que mover algo, se baja `HIT` (docs/plan-impactos-tramos.md).
  - Nada de números que no se lean en pantalla: ±1–10 % sobre enteros se pierde en el redondeo.
  - No se reescriben las partidas guardadas si la estadística se deriva de la config.
- **Obras de referencia:** FTL, Into the Breach (por separado; no verificado en fuentes), juegos con roles y equipos con rasgos propios.
