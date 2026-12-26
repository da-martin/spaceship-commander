-- Cambiar de nave insignia una vez, gratis (docs/plan-nave-insignia.md, «La selección»).
--
-- Solo añade. `repick`: 1 si el fundador aún puede elegir otro casco con la nave ya botada.
-- La tienen las naves encargadas antes de esta migración, cuando solo había tres cascos;
-- las que se encargan después eligen entre todos y nacen con 0.
ALTER TABLE alliance_flagship ADD COLUMN repick INTEGER NOT NULL DEFAULT 0;
UPDATE alliance_flagship SET repick = 1;
