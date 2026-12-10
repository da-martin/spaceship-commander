-- El final de Aquerón, en dos versiones (docs/plan-aqueron.md, fase 4): no se
-- vota sí o no, sino cuál. Cada miembro elige sellar, abrir o no ir; salen dos
-- grupos a la vez, cada uno a su versión, y el primero que reúne su cuota decide
-- el final. El otro queda en 'lost' (cobra la parte hecha).
--
-- Solo añade.

-- El final que ganó en cada historia con dos versiones, {"aqueron": "sellar"}. Como
-- `story`, quien funda una alianza nueva se lleva el suyo. NULL: ninguno.
ALTER TABLE alliances ADD COLUMN endings TEXT;

-- La versión del capítulo ('sellar', 'abrir'). NULL en los demás capítulos.
ALTER TABLE alliance_trips ADD COLUMN ending TEXT;

-- Lo que eligió cada uno al decir que sí. NULL al decir que no y en los demás capítulos.
ALTER TABLE alliance_trip_votes ADD COLUMN ending TEXT;
