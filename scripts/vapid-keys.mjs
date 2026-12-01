// Genera el par de claves VAPID de las notificaciones push (docs/plan-notificaciones.md).
//
//   node scripts/vapid-keys.mjs
//
// Una vez: si cambias las claves, todas las suscripciones dejan de valer y cada
// dispositivo tiene que volver a activar los avisos (la app lo hace sola al
// abrirse si el permiso sigue concedido).
const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const b64url = (b) => Buffer.from(b).toString('base64url');
const pub = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
const { d } = await crypto.subtle.exportKey('jwk', k.privateKey);

console.log(`Clave pública (no es secreta): añádela al bloque "vars" que ya hay en wrangler.jsonc,
sin quitar lo que tenga (TRAVEL_ON…):

  "VAPID_PUBLIC_KEY": "${pub}",
  "VAPID_SUBJECT": "mailto:tu-correo@ejemplo.com"

Clave privada (secret; guárdala también en tu gestor de contraseñas):

  npx wrangler secret put VAPID_PRIVATE_KEY
  ${d}

En local, las tres en .dev.vars:

  VAPID_PUBLIC_KEY=${pub}
  VAPID_PRIVATE_KEY=${d}
  VAPID_SUBJECT=mailto:tu-correo@ejemplo.com
`);
