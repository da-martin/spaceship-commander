/* Límite de intentos por ventana, con contadores en D1 (tabla auth_throttle). */
import { json } from './http.js';

export const MIN = 60_000;

// En local no hay CF-Connecting-IP: todos los intentos cuentan como uno solo.
export const clientIp = (request) => request.headers.get('cf-connecting-ip') || 'local';

// Suma un intento a cada contador y lee el total en la misma sentencia, antes de
// hacer el trabajo: así dos peticiones a la vez no pueden pasar las dos con el
// último hueco. Devuelve true si alguno se pasa de su `max` (el intento queda
// contado igualmente: insistir no abre la puerta antes). Si la ventana ya pasó,
// el contador vuelve a empezar en vez de acumular.
// `checks`: [[clave, {max, window}], …].
export async function take(env, checks) {
  const now = Date.now();
  const res = await env.DB.batch(checks.map(([k, { window }]) =>
    env.DB.prepare(
      `INSERT INTO auth_throttle (k, n, reset_at) VALUES (?1, 1, ?2 + ?3)
       ON CONFLICT(k) DO UPDATE SET
         n        = CASE WHEN reset_at <= ?2 THEN 1 ELSE n + 1 END,
         reset_at = CASE WHEN reset_at <= ?2 THEN ?2 + ?3 ELSE reset_at END
       RETURNING n`
    ).bind(k, now, window)
  ));
  return checks.some(([, { max }], i) => (res[i]?.results?.[0]?.n ?? 0) > max);
}

// Devuelve el intento a esos contadores: lo que solo cuenta los fallos (el login)
// suma antes de comprobar y devuelve si acierta. Sentencias para un batch.
export const refund = (env, keys) =>
  keys.map((k) => env.DB.prepare('UPDATE auth_throttle SET n = MAX(0, n - 1) WHERE k = ?').bind(k));

export const tooMany = () => json({ error: 'throttled' }, 429);
