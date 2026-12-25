-- Canopo pasa de 7 a 10 capítulos (docs/plan-viajes.md): los tres nuevos van entre
-- el 5 y el final, así que el final pasa del 6 al 9 y el epílogo, del 7 al 10. Sin
-- esto, quien los tenía hechos perdería el Bastión y la pista de Aquerón.
--
-- No añade nada: cambia números ya guardados, y solo se puede aplicar una vez.
-- Se aplica ANTES de desplegar el código nuevo: el de antes recorta el 9 y el 10 a
-- 7, así que nadie pierde nada mientras tanto. Las partidas se convierten solas al
-- cargar (renumberStory en public/js/store.js).

-- Los capítulos hechos de cada alianza.
UPDATE alliances SET story = json_set(story, '$.canopo', json_extract(story, '$.canopo') + 3)
 WHERE CASE WHEN json_valid(story) THEN json_extract(story, '$.canopo') IN (6, 7) ELSE 0 END;

-- Los propuestos, en curso y terminados.
UPDATE alliance_trips SET chapter = chapter + 3
 WHERE kind = 'chapter' AND to_system = 'canopo' AND chapter IN (6, 7);

-- Los avisos del chat, que sacan el título del número.
UPDATE alliance_messages SET body = json_set(body, '$.c', json_extract(body, '$.c') + 3)
 WHERE (kind LIKE 'chapter%' OR kind = 'story_done')
   AND CASE WHEN json_valid(body) THEN json_extract(body, '$.s') = 'canopo' AND json_extract(body, '$.c') IN (6, 7) ELSE 0 END;
