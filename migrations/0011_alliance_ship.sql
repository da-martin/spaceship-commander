-- La nave de cada miembro, para que la alianza la vea como la ve su dueño.
--
-- Solo añade. Es la tarjeta de la nave que publica el juego (core/card.js), en JSON:
-- nombre, casco, nivel y estado de los módulos, literas, sistema y dónde está
-- (en el sistema, en misión, en un capítulo, saltando o en el muelle orbital). Ni
-- temas de misión, ni cuotas, ni horas. NULL: aún no ha publicado nada.
ALTER TABLE alliance_members ADD COLUMN ship TEXT;
