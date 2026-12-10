-- Reparar la nave de un aliado (docs/plan-impactos-tramos.md, fase 5).
--
-- Solo añade. Quien repara paga en su partida y aquí queda lo que debe
-- aplicar la partida del otro: una fila por reparación, hasta que esa partida
-- la aplica y la confirma (entonces se borra). No pasa por la alianza: si
-- quien la recibe sale de ella antes de abrir el juego, la recibe igual.
--
-- `from_user` no lleva REFERENCES: si quien repara borra su cuenta, lo pagado
-- sigue llegando. Por eso se guarda también su nombre de entonces.
CREATE TABLE alliance_repairs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  from_user  TEXT NOT NULL,
  from_name  TEXT NOT NULL,
  to_user    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pts        INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_repairs_to ON alliance_repairs(to_user);
