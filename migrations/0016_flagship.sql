-- La nave insignia de la alianza (docs/plan-nave-insignia.md, fase 1).
--
-- Solo añade. Una fila por alianza desde que el fundador la encarga (`hull`, el
-- casco elegido; no se cambia). Sin fila, la alianza no tiene nave insignia.
-- `launched_at`: cuándo se botó (NULL: aún en obra). `arrives_at`: botada y de
-- camino, cuándo llega a la alianza (NULL: ya está con ella, o sin botar).
-- `bound`: el sistema al que va (el de la alianza al botarla o al zarpar).
CREATE TABLE alliance_flagship (
  alliance_id TEXT PRIMARY KEY REFERENCES alliances(id) ON DELETE CASCADE,
  hull        TEXT NOT NULL,
  name        TEXT,
  ordered_at  INTEGER NOT NULL,
  launched_at INTEGER,
  arrives_at  INTEGER,
  bound       TEXT
);

-- La obra y las salas: una fila por cada una, para que dos aportaciones a la
-- vez no se pisen. `room`: 'build' (la obra: `lv` son las etapas hechas, 0–4) o
-- una sala ('hangar', 'academy', 'nav', 'bridge'; `lv` 0–3, el Hangar 0–5).
-- `pot`: los ¢ reunidos para el paso siguiente. No se guarda quién aportó qué.
-- Las filas se crean con la primera aportación; sin fila, todo está a 0.
CREATE TABLE alliance_flagship_rooms (
  alliance_id TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  room        TEXT NOT NULL,
  lv          INTEGER NOT NULL DEFAULT 0,
  pot         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (alliance_id, room)
);
