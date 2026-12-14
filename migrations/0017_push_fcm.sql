-- Notificaciones push en el APK de Android (docs/plan-notificaciones.md, fase 2).
--
-- Solo añade. El WebView del APK no tiene Web Push: el APK recibe los avisos
-- con Firebase Cloud Messaging. Sus dispositivos van en la misma tabla:
-- `kind` dice cuál es cada uno. En los de FCM, `endpoint` guarda el token del
-- dispositivo, y `p256dh` y `auth` van vacíos (FCM no cifra de extremo a
-- extremo).
ALTER TABLE push_subscriptions ADD COLUMN kind TEXT NOT NULL DEFAULT 'web';
