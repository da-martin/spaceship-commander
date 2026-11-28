-- Capítulos de historia en grupo (docs/plan-viajes.md, fase 6): se proponen
-- y se votan como un viaje, en las mismas tablas, y los que dicen que sí
-- reúnen una sola cuota entre todos.
--
-- Solo añade.

-- Qué se propone: 'trip' (un viaje) o 'chapter' (el capítulo `chapter` de la
-- historia del sistema de la alianza; `from_system` y `to_system` son ese
-- sistema). En un capítulo, 'sailing' es «en curso», `quota` la cuota
-- compartida de ahora (baja si alguien abandona) y `done_at` cuándo se terminó.
ALTER TABLE alliance_trips ADD COLUMN kind TEXT NOT NULL DEFAULT 'trip';
ALTER TABLE alliance_trips ADD COLUMN chapter INTEGER;
ALTER TABLE alliance_trips ADD COLUMN quota INTEGER;
ALTER TABLE alliance_trips ADD COLUMN done_at INTEGER;

-- La historia es de la alianza: capítulos hechos por sistema, {"zeta": 3}.
ALTER TABLE alliances ADD COLUMN story TEXT NOT NULL DEFAULT '{}';

-- Quién va a un capítulo y cuánto ha aportado. Se llena al salir con los del
-- sí. `points` es el total de cada uno (el cliente envía su total, no la
-- diferencia); `left_at`, cuándo lo abandonó (sus puntos siguen contando).
CREATE TABLE alliance_trip_crew (
  trip_id TEXT NOT NULL REFERENCES alliance_trips(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points  REAL NOT NULL DEFAULT 0,
  left_at INTEGER,
  PRIMARY KEY (trip_id, user_id)
);
CREATE INDEX idx_alliance_trip_crew_user ON alliance_trip_crew(user_id);
