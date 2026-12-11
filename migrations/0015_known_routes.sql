-- Rutas conocidas (docs/plan-rutas-conocidas.md): cuando la alianza ya ha ido y
-- ha vuelto a un sistema, el salto por esa ruta dura un 10 % (Aquerón, 24 h).
-- Qué rutas conoce sale del historial de viajes (alliance_trips terminados).
--
-- Solo añade.

-- 1 si el salto se fijó por ruta conocida: la partida lo cuenta en dos entradas
-- de la bitácora en vez de un fragmento cada día. NULL en los demás.
ALTER TABLE alliance_trips ADD COLUMN known INTEGER;

-- Las rutas que trajo quien fundó la alianza, ["umbral"], como `story` (fase 3).
-- NULL: ninguna.
ALTER TABLE alliances ADD COLUMN routes TEXT;
