-- Notificaciones push (docs/plan-notificaciones.md): los dispositivos que
-- quieren avisos del chat y de las votaciones de su alianza.
--
-- Solo añade.

-- Una fila por dispositivo (navegador). `endpoint` es la clave: si otro
-- jugador entra en el mismo navegador, la suscripción pasa a ser suya.
-- `p256dh` y `auth` solo sirven para cifrar avisos a ese navegador: no son
-- secretos del jugador y no se cifran con SECRETS_KEY.
-- `session_id` (sessions.id) no lleva REFERENCES: las sesiones se borran al
-- caducar y el envío ya filtra con un JOIN a las válidas. Las huérfanas se
-- borran con las sesiones caducadas.
CREATE TABLE push_subscriptions (
  endpoint   TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_ok_at INTEGER
);
CREATE INDEX idx_push_user ON push_subscriptions(user_id);

-- Última vez que el miembro pidió mensajes del chat (lo hace cada 4 s con el
-- chat a la vista). Quien lo está mirando no recibe avisos.
ALTER TABLE alliance_members ADD COLUMN chat_seen_at INTEGER NOT NULL DEFAULT 0;
