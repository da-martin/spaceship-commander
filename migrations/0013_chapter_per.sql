-- Puntos por participante de cada capítulo en grupo, fijados al salir
-- (docs/plan-viajes.md). Los capítulos pasaron de 50 / 75 a 60 / 90 puntos por
-- persona; los que ya estaban en marcha no tienen `per` y siguen con 50 / 75
-- (src/alliance.js, LEGACY_PTS).
--
-- Solo añade.
ALTER TABLE alliance_trips ADD COLUMN per INTEGER;
