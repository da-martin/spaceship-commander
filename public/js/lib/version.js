/* Versión nueva desplegada (docs/despliegue.md, «Versiones nuevas en una app abierta»).
 *
 * La regla, sin DOM: preguntar al servidor su versión y decidir qué hacer con
 * la respuesta. Lo que engancha relojes y avisos está en sync/version.js. */

// Fuera de la app al menos esto: al volver, si hay versión nueva, se recarga sola.
export const AWAY_MS = 10 * 60e3;
// Como mucho una pregunta al servidor por minuto (salvo al volver tras AWAY_MS).
export const CHECK_MS = 60e3;

// La versión desplegada (GET /api/version, el id de la versión del Worker), o
// null si no se sabe: sin conexión, sin servidor o sin el binding.
export async function fetchVersion(f = globalThis.fetch) {
  try {
    const r = await f('/api/version', { cache: 'no-store' });
    if (!r.ok) return null;
    const v = (await r.json())?.v;
    return typeof v === 'string' && v ? v : null;
  } catch { return null; }
}

// La versión del código que se acaba de cargar. Al abrir con conexión los
// módulos llegan de la red (sw.js), así que es la del servidor (`fetched`). Sin
// conexión llegan de la caché, que guardó los de la última vez que se abrió con
// red: la versión que se apuntó entonces (`stored`).
export const loadedVersion = (fetched, stored) => fetched || stored || null;

// Qué hacer al saber la versión del servidor (`srv`) con la del código cargado
// (`mine`):
// - null: nada (no se sabe la del servidor, o es la misma);
// - 'adopt': aún no se sabía la propia (se abrió sin conexión y sin nada
//   apuntado), así que se toma esta;
// - 'reload': recargar ya, porque se vuelve a la app tras AWAY_MS fuera y no
//   hay nada a medias (`busy`);
// - 'notice': avisar con un botón para recargar cuando se quiera.
export function decide({ mine, srv, away = 0, busy = false }) {
  if (!srv) return null;
  if (!mine) return 'adopt';
  if (srv === mine) return null;
  return away >= AWAY_MS && !busy ? 'reload' : 'notice';
}
