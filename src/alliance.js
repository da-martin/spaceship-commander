/**
 * Alianzas: grupos de hasta 5 jugadores.
 *
 * Un jugador está como mucho en una. Cualquiera puede crear la suya (y queda
 * de fundador), cualquier miembro puede invitar, y el invitado decide. Solo el
 * fundador expulsa o disuelve. Si el fundador sale, hereda el más antiguo; si
 * sale el último, la alianza desaparece.
 *
 * Todas las rutas que cambian la alianza responden con la misma foto que
 * GET /api/alliance, para que el cliente repinte sin otra petición.
 *
 * El chat va por consulta: el cliente pide «lo nuevo desde el último que vi».
 * Enviar mensajes no tiene límite de frecuencia (decisión de producto); el
 * tope es el tamaño del mensaje y los que se conservan por alianza.
 *
 * Viajes (docs/plan-viajes.md, fase 4): la alianza está en un sistema y puede
 * votar un viaje a otro; sin el sí del fundador no se viaja. La votación se resuelve sin relojes: cada foto
 * (`overview`) mira antes si toca zarpar o cancelar (`settle`). Las rutas de
 * viaje responden 404 mientras la variable TRAVEL_ON del Worker no sea "1".
 *
 * Capítulos de historia en grupo (fase 6): un capítulo se propone y se vota
 * como un viaje, en las mismas tablas (`kind: 'chapter'`), pero quien no va
 * sigue en la alianza. Los que van reúnen una sola cuota entre todos; cada uno
 * envía su total de puntos y `settle` da el capítulo por hecho al llegar a la
 * cuota. La historia es de la alianza (`alliances.story`).
 *
 * El final de Aquerón (docs/plan-aqueron.md, fase 4) tiene dos versiones
 * (ENDINGS): cada miembro elige una o no ir, sin veto del fundador, y salen los
 * dos grupos a la vez. El primero que reúne su cuota decide el final; el otro
 * queda en 'lost'. El final que ganó queda en `alliances.endings` (migración 0014).
 *
 * Rutas conocidas (docs/plan-rutas-conocidas.md): cuando la alianza ya ha ido y ha
 * vuelto a un sistema (dos viajes terminados, uno en cada sentido), el salto por esa
 * ruta dura un 10 % (Aquerón, 24 h). `sail()` lo fija al zarpar y lo apunta en
 * `alliance_trips.known` (migración 0015); la foto trae las rutas (`routes`).
 *
 * Reparar la nave de un aliado (docs/plan-impactos-tramos.md, fase 5): quien
 * repara paga en su partida y aquí queda la reparación (`alliance_repairs`)
 * hasta que la partida del otro la aplica y la confirma. La foto trae siempre
 * las tuyas pendientes (`repairs`), estés o no en una alianza.
 *
 * Nave insignia (docs/plan-nave-insignia.md): el fundador la encarga eligiendo el
 * casco, y los miembros la construyen con colectas (la obra en cuatro etapas y luego
 * cada sala). Al botarla sale del Sistema Madre y, si la alianza está en otro sistema,
 * hace el salto hasta ella; la llegada se anuncia sin relojes, en `settle`. Sus rutas
 * responden 404 mientras la variable FLAGSHIP_ON del Worker no sea "1", y 503 sin la
 * migración 0016. Las encargadas antes de la 0019 pueden cambiar de casco una vez.
 *
 * Notificaciones push (src/push.js): un mensaje escrito y una propuesta de
 * viaje o de capítulo avisan a los demás miembros; una reparación, a quien la recibe. Se envían con
 * `ctx.waitUntil`: la respuesta no espera a los avisos.
 */

import { cleanName, json, readBody, str } from './lib/http.js';
import { MIN, take, tooMany } from './lib/throttle.js';
import { chatSeen, clip, notifyAlliance } from './push.js';

export const ALLIANCE_MAX = 5;
const INVITES_MAX = 10;              // pendientes por alianza
const ANAME_MIN = 3;
const ANAME_MAX = 30;
const SEARCH_MIN = 3;                // letras para empezar a buscar
const SEARCH_RESULTS = 8;
const MSG_MAX = 500;                 // caracteres por mensaje
const MSG_KEEP = 500;                // mensajes que se conservan por alianza
const MSG_PAGE = 100;                // los que se dan al abrir el chat
const MSG_OLDER = 50;                // cada «ver anteriores»
const MSG_NEW = 200;                 // tope de una consulta de novedades
const DAY = 864e5;
const VOTE_MS = 3 * DAY;             // la votación de un viaje dura 3 días

// Días de salto de cada sistema: los de public/js/systems.js (un test lo
// comprueba). El Sistema Madre es el centro: desde él se va a cualquiera, y
// desde los demás solo se vuelve a él. Volver dura los días del sistema que se deja.
const HOME = 'madre';
export const SYSTEM_DAYS = { madre: 0, zeta: 3, umbral: 1, canopo: 4, betelgeuse: 2, aqueron: 5 };
const known = (id) => Object.hasOwn(SYSTEM_DAYS, id);
export const jumpDays = (from, to) => Math.max(1, SYSTEM_DAYS[to] || SYSTEM_DAYS[from] || 1);
// Navegación (docs/plan-navegacion.md, fase 3): cada nave que zarpa acorta el salto de todos
// según su mejor navegante (`nav` de su tarjeta, de 1 a 4), con un tope. Los mismos números y
// la misma suma que public/js/config.js y core/travel.js (un test lo comprueba).
export const NAV_JUMP = [0.02, 0.03, 0.04, 0.05], NAV_JUMP_MAX = 0.15;
// La Astrometría de la nave insignia (`room`, su nivel) suma su recorte, con un tope
// conjunto (docs/plan-nave-insignia.md). Los de public/js/config.js (FLAGSHIP_ROOMS.nav.jump).
export const FLAG_NAV = [0.05, 0.1, 0.15, 0.2, 0.25], FLAG_NAV_MAX = 0.4;
export const navCut = (navs, room = 0) =>
  Math.min(FLAG_NAV_MAX, Math.min(NAV_JUMP_MAX, navs.reduce((a, n) => a + (NAV_JUMP[n - 1] || 0), 0)) + (FLAG_NAV[room - 1] || 0));
// Lo que dura un salto de `days` días con el recorte `cut`, redondeado al minuto.
export const jumpMs = (days, cut = 0) => Math.round((days * DAY * (1 - cut)) / 6e4) * 6e4;
// Rutas conocidas (docs/plan-rutas-conocidas.md): una ruta une el Sistema Madre con otro
// sistema (`routeOf`). Por ruta conocida, el salto dura KNOWN_ROUTE de sus días, salvo los
// de KNOWN_DAYS. Los mismos que public/js/config.js y los `knownDays` de las fichas (un test
// lo comprueba). Después recorta Navegación.
export const KNOWN_ROUTE = 0.1;
export const KNOWN_DAYS = { aqueron: 1 };
export const routeOf = (from, to) => (from === HOME ? to : from);
export const knownDays = (id) => KNOWN_DAYS[id] ?? SYSTEM_DAYS[id] * KNOWN_ROUTE;
// Las rutas que conoce una alianza: las de los sistemas con un viaje terminado en cada
// sentido (`trips`: [{from, to}], en cualquier orden), más las que trajo quien la fundó (`seeded`).
export function knownRoutes(trips, seeded = []) {
  const done = new Set(trips.map((t) => `${t.from}>${t.to}`));
  const out = new Set(seeded.filter((id) => known(id) && id !== HOME));
  for (const id of Object.keys(SYSTEM_DAYS)) if (id !== HOME && done.has(`${HOME}>${id}`) && done.has(`${id}>${HOME}`)) out.add(id);
  return [...out];
}
const canJump = (from, to) => known(to) && to !== from && (from === HOME || to === HOME);
// Aquerón, el sistema oculto (docs/plan-aqueron.md): solo se salta con las cuatro
// pistas, los epílogos de la historia de la alianza en estos sistemas (los de
// CLUE_SYSTEMS en public/js/core/aqueron.js; un test lo comprueba).
export const HIDDEN = 'aqueron';
export const CLUE_SYSTEMS = ['zeta', 'umbral', 'canopo', 'betelgeuse'];
export const clueCount = (story) => CLUE_SYSTEMS.filter((k) => (story[k] || 0) >= SYSTEM_CHAPTERS[k]).length;
const travelOn = (env) => env.TRAVEL_ON === '1';
// Nombre y artículo de cada sistema, para el texto de las notificaciones: los
// de public/js/systems.js (un test lo comprueba).
export const SYSTEM_NAMES = { madre: ['el ', 'Sistema Madre'], zeta: ['', 'Zeta Reticuli'], umbral: ['el ', 'Umbral'], canopo: ['', 'Canopo'], betelgeuse: ['', 'Betelgeuse'], aqueron: ['', 'Aquerón'] };
// «a Zeta Reticuli», «al Umbral», «del Sistema Madre» (como sysPrep en el cliente).
export function sysPrep(id, prep) {
  const [art, name] = SYSTEM_NAMES[id] || SYSTEM_NAMES[HOME];
  return art === 'el ' && (prep === 'de' || prep === 'a') ? `${prep}l ${name}` : `${prep} ${art}${name}`;
}
const VOTE_DAYS = VOTE_MS / DAY;

// Lo que tarde en avisar no retrasa la respuesta. Sin ctx (los tests que no lo
// pasan), se lanza igual y nadie lo espera.
const later = (ctx, promise) => (ctx?.waitUntil ? ctx.waitUntil(promise) : promise.catch(() => {}));

// Capítulos de la historia de cada sistema y cuál es el final: los de
// public/js/systems.js (un test lo comprueba). Después del final puede venir un
// epílogo. La cuota de un capítulo es de STORY_PTS por cada uno que va, y la del
// final de la historia, de STORY_FINAL_PTS (los de public/js/config.js). En
// Aquerón el final (el 8) tiene dos versiones (ENDINGS), fuera de su `story` en el
// cliente: la carrera de la
// fase 4. Se fija
// al salir (alliance_trips.per): eran 50 / 75 hasta diciembre de 2026, y los que
// ya estaban en marcha, sin `per`, siguen con eso (LEGACY_PTS).
export const SYSTEM_CHAPTERS = { madre: 0, zeta: 10, umbral: 6, canopo: 10, betelgeuse: 10, aqueron: 8 };
export const SYSTEM_FINALE = { madre: 0, zeta: 9, umbral: 5, canopo: 9, betelgeuse: 9, aqueron: 8 };
// La numeración de los capítulos que manda la partida (STORY_V en public/js/store.js). Las de antes
// de los 10 capítulos de Canopo no la mandan: su 6 (el final) es el 9 y su 7 (el epílogo), el 10.
// Lo guardado en la base lo convirtió la migración 0018.
export const STORY_V = 2;
const renumbered = (story, v) => (v !== STORY_V && [6, 7].includes(story.canopo) ? { ...story, canopo: story.canopo + 3 } : story);
export const STORY_PTS = 60;
export const STORY_FINAL_PTS = 90;
const LEGACY_PTS = { story: 50, finale: 75 };
export const isFinale = (system, n) => n === SYSTEM_FINALE[system];
// Las versiones del final de cada sistema que las tiene (las de `endings` en
// public/js/systems/<id>.js; un test lo comprueba). null si el capítulo no es uno de ellos.
export const ENDINGS = { aqueron: ['sellar', 'abrir'] };
export const endingsOf = (system, n) => (isFinale(system, n) && ENDINGS[system]) || null;
export const chapterPts = (system, n) => (isFinale(system, n) ? STORY_FINAL_PTS : STORY_PTS);
// Lo que pide por persona un capítulo en curso: lo fijado al salir; sin fijar (salió
// antes del cambio), lo de antes; y sin la columna (antes de la migración 0013), lo de ahora.
export const perOf = (ch) => (ch.per > 0 ? ch.per : ch.per === undefined ? chapterPts(ch.system, ch.chapter)
  : isFinale(ch.system, ch.chapter) ? LEGACY_PTS.finale : LEGACY_PTS.story);
const POINTS_MAX = 1e4;   // tope de lo que se acepta de un cliente, por si acaso

// La historia de una alianza tal como la guarda la base: {"zeta": 3}. Solo
// sistemas con historia y números dentro de ella.
function storyOf(x) {
  let o = x;
  if (typeof x === 'string') try { o = JSON.parse(x); } catch { o = null; }
  const out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  for (const [k, n] of Object.entries(o)) {
    const max = SYSTEM_CHAPTERS[k];
    if (max && Number.isInteger(n) && n > 0) out[k] = Math.min(n, max);
  }
  return out;
}

// El final de cada historia con dos versiones, {"aqueron": "sellar"}: solo los que existen.
function endingsOut(x) {
  let o = x;
  if (typeof x === 'string') try { o = JSON.parse(x); } catch { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  return Object.fromEntries(Object.entries(o).filter(([k, e]) => Object.hasOwn(ENDINGS, k) && ENDINGS[k].includes(e)));
}

// ¿Están aplicadas las migraciones 0009 y 0010? Sin ellas las alianzas
// funcionan como antes (todas en el Sistema Madre, sin viajes ni capítulos) y
// sus rutas responden 503: así da igual desplegar antes o después de migrar.
// Una vez listas, no se vuelve a mirar.
const ready = new WeakSet();
async function tripsReady(env) {
  if (ready.has(env.DB)) return true;
  try {
    await env.DB.batch([
      env.DB.prepare('SELECT system, story FROM alliances LIMIT 0'),
      env.DB.prepare('SELECT kind, chapter, quota, done_at FROM alliance_trips LIMIT 0'),
      env.DB.prepare('SELECT 1 FROM alliance_trip_crew LIMIT 0'),
    ]);
  } catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  ready.add(env.DB);
  return true;
}

// La columna `per` (migración 0013): sin ella, los capítulos funcionan igual con
// la cuota de ahora (perOf). Da igual desplegar antes o después de migrar.
const perCol = new WeakSet();
async function perReady(env) {
  if (perCol.has(env.DB)) return true;
  try { await env.DB.prepare('SELECT per FROM alliance_trips LIMIT 0').all(); }
  catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  perCol.add(env.DB);
  return true;
}

// Las columnas `ending` (migración 0014): sin ellas, todo funciona igual salvo el
// final con dos versiones, que no se puede proponer hasta migrar.
const endingCol = new WeakSet();
async function endingReady(env) {
  if (endingCol.has(env.DB)) return true;
  try {
    await env.DB.batch([env.DB.prepare('SELECT ending FROM alliance_trips LIMIT 0'), env.DB.prepare('SELECT ending FROM alliance_trip_votes LIMIT 0'),
      env.DB.prepare('SELECT endings FROM alliances LIMIT 0')]);
  }
  catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  endingCol.add(env.DB);
  return true;
}

// Las columnas de la migración 0015 (rutas conocidas): sin ellas, los saltos duran lo de
// siempre y la foto no trae rutas. Da igual desplegar antes o después de migrar.
const knownCol = new WeakSet();
async function knownReady(env) {
  if (knownCol.has(env.DB)) return true;
  try { await env.DB.batch([env.DB.prepare('SELECT known FROM alliance_trips LIMIT 0'), env.DB.prepare('SELECT routes FROM alliances LIMIT 0')]); }
  catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  knownCol.add(env.DB);
  return true;
}
// Las rutas que trae una partida al fundar (`body.routes`): sistemas que existen, sin el
// Sistema Madre ni repetidos. La misma confianza que con su historia.
export const routesIn = (v) => (Array.isArray(v) ? knownRoutes([], v.filter((k) => typeof k === 'string')) : []);
const parseRoutes = (v) => {
  try {
    return routesIn(JSON.parse(v || '[]'));
  } catch {
    return [];
  }
};
// Las rutas que conoce la alianza ahora mismo: sus viajes terminados y las que trajo quien la fundó.
const routesOf = async (env, allianceId) => {
  const [trips, row] = await env.DB.batch([
    env.DB.prepare(`SELECT DISTINCT from_system AS "from", to_system AS "to" FROM alliance_trips WHERE alliance_id = ? AND kind = 'trip' AND status = 'done'`).bind(allianceId),
    env.DB.prepare('SELECT routes FROM alliances WHERE id = ?').bind(allianceId),
  ]);
  return knownRoutes(trips.results, parseRoutes(row.results[0]?.routes));
};

const LIMITS = {
  // La búsqueda da nombres de cuenta: con tope, no sirve para listarlos todos.
  search: { max: 120, window: 10 * MIN },
  invite: { max: 40, window: 60 * MIN },
};

const fail = (error, status = 400) => json({ error }, status);

const membership = async (env, userId) =>
  env.DB.prepare(
    `SELECT a.id, a.name, a.founder_id AS founderId, a.created_at AS createdAt, ${(await tripsReady(env)) ? 'a.system, a.story' : `'${HOME}' AS system, '{}' AS story`}, m.last_read_id AS lastRead
       FROM alliance_members m JOIN alliances a ON a.id = m.alliance_id
      WHERE m.user_id = ?`
  )
    .bind(userId)
    .first();

async function overview(env, user) {
  const trips = await tripsReady(env);
  let mine = await membership(env, user.id);
  // La votación se resuelve aquí: si toca zarpar, quien no votó que sí sale (y
  // puede que seas tú).
  if (mine && trips && (await settle(env, mine.id))) mine = await membership(env, user.id);
  if (!mine) {
    // `bound`: adónde salta la alianza si está en pleno salto.
    const { results } = await env.DB.prepare(
      `SELECT a.id AS allianceId, a.name, u.name AS invitedBy, i.created_at AS createdAt,
              (SELECT COUNT(*) FROM alliance_members m WHERE m.alliance_id = a.id) AS members,
              ${trips ? `a.system, (SELECT t.to_system FROM alliance_trips t
                WHERE t.alliance_id = a.id AND t.kind = 'trip' AND t.status = 'sailing' AND t.arrives_at > ?2) AS bound` : `'${HOME}' AS system, NULL AS bound`}
         FROM alliance_invites i
         JOIN alliances a ON a.id = i.alliance_id
         JOIN users u ON u.id = i.invited_by
        WHERE i.user_id = ?1
        ORDER BY i.created_at DESC`
    )
      .bind(...(trips ? [user.id, Date.now()] : [user.id]))
      .all();
    // Con las rutas que conoce cada alianza, para avisar de lo que durará el salto hasta ella.
    const invites = trips && results.length && (await knownReady(env))
      ? await Promise.all(results.map(async (i) => ({ ...i, routes: await routesOf(env, i.allianceId) })))
      : results;
    return { alliance: null, invites, repairs: await myRepairs(env, user.id) };
  }
  const withEnding = trips && (await endingReady(env));
  const withKnown = trips && (await knownReady(env));
  const [members, invites, unread, open = { results: [] }, jump = { results: [] }, current = { results: [] }, last = { results: [] }, won = { results: [] }] = await env.DB.batch([
    env.DB.prepare(
      `SELECT u.id, u.name, m.joined_at AS joinedAt, m.progress_day AS progressDay, m.progress_pct AS progressPct, m.ship
         FROM alliance_members m JOIN users u ON u.id = m.user_id
        WHERE m.alliance_id = ?
        ORDER BY m.joined_at, u.id`
    ).bind(mine.id),
    env.DB.prepare(
      `SELECT u.id AS userId, u.name, b.name AS invitedBy, i.created_at AS createdAt
         FROM alliance_invites i
         JOIN users u ON u.id = i.user_id
         JOIN users b ON b.id = i.invited_by
        WHERE i.alliance_id = ?
        ORDER BY i.created_at`
    ).bind(mine.id),
    // Lo propio no cuenta: ni lo que escribes ni el aviso de que has entrado.
    env.DB.prepare(
      `SELECT COUNT(*) AS n FROM alliance_messages
        WHERE alliance_id = ? AND id > ? AND (user_id IS NULL OR user_id != ?)`
    ).bind(mine.id, mine.lastRead, user.id),
    ...(trips ? tripQueries(env, mine.id, user.id, withEnding, withKnown) : []),
  ]);
  const j = jump.results[0] ?? null;
  const o = open.results[0];
  const trip = o ? { ...o, votes: JSON.parse(o.votes || '{}'), ...(withEnding ? { endings: JSON.parse(o.endings || '{}') } : {}) } : null;
  // Los capítulos en curso: uno, o los dos grupos del final de Aquerón. `chapter` es
  // el tuyo, si vas en uno; si no, el primero.
  const chapters = current.results.map(chapterOut);
  const chapter = chapters.find((c) => c.crew.some((m) => m.id === user.id)) ?? chapters[0] ?? null;
  return {
    alliance: {
      ...mine, story: storyOf(mine.story), max: ALLIANCE_MAX, unread: unread.results[0].n, members: members.results.map(memberOut), invites: invites.results,
      // `jump.known`: si el último salto fue por ruta conocida; `routes`: las que conoce la alianza
      // (sin la migración 0015, ni lo uno ni lo otro)
      trip, jump: j && withKnown ? { ...j, known: !!j.known } : j,
      ...(withKnown ? { routes: await routesOf(env, mine.id) } : {}),
      // `chapter`: el capítulo en curso de la alianza (`chapters`: todos, si son los dos grupos del
      // final); `mine`: el último en el que vas o fuiste; `endings`: el final de cada historia que
      // lo tiene en dos versiones, {"aqueron": "sellar"}
      chapter, chapters, mine: chapterOut(last.results[0]),
      // (sin la migración 0014 no se manda, y la partida no toca el suyo)
      ...(withEnding ? { endings: endingsOut(won.results[0]?.endings) } : {}),
      // la nave insignia: null hasta que el fundador la encarga (sin FLAGSHIP_ON o sin la migración 0016, no se manda)
      ...(trips && (await flagshipLive(env)) ? { flagship: await flagshipOf(env, mine.id) } : {}),
    },
    invites: [],
    repairs: await myRepairs(env, user.id),
  };
}

const tripQueries = (env, allianceId, userId, withEnding, withKnown) => [
  // La votación abierta (de un viaje o de un capítulo), con los votos de quien sigue dentro
  // y, en el final con dos versiones, la que eligió cada uno (`endings`).
  env.DB.prepare(
    `SELECT t.id, t.kind, t.chapter, t.from_system AS "from", t.to_system AS "to", t.proposed_by AS proposedBy, t.created_at AS createdAt, t.closes_at AS closesAt,
            (SELECT json_group_object(v.user_id, v.vote) FROM alliance_trip_votes v
               JOIN alliance_members m ON m.user_id = v.user_id AND m.alliance_id = t.alliance_id
              WHERE v.trip_id = t.id) AS votes${withEnding ? `,
            (SELECT json_group_object(v.user_id, v.ending) FROM alliance_trip_votes v
               JOIN alliance_members m ON m.user_id = v.user_id AND m.alliance_id = t.alliance_id
              WHERE v.trip_id = t.id AND v.vote = 'yes' AND v.ending IS NOT NULL) AS endings` : ''}
       FROM alliance_trips t WHERE t.alliance_id = ? AND t.status = 'open'`
  ).bind(allianceId),
  // El último salto, aunque ya haya llegado: quien tenía la app cerrada al
  // zarpar lo aplica al volver.
  env.DB.prepare(
    `SELECT id, from_system AS "from", to_system AS "to", departed_at AS departedAt, arrives_at AS arrivesAt${withKnown ? ', known' : ''}
       FROM alliance_trips WHERE alliance_id = ? AND kind = 'trip' AND status IN ('sailing', 'done')
      ORDER BY departed_at DESC LIMIT 1`
  ).bind(allianceId),
  // El capítulo en curso (o los dos grupos del final), con quién va y cuánto lleva cada uno.
  env.DB.prepare(`SELECT ${chapterCols(withEnding)} FROM alliance_trips t WHERE t.alliance_id = ? AND t.kind = 'chapter' AND t.status = 'sailing' ORDER BY t.rowid`).bind(allianceId),
  // El último capítulo en el que vas o fuiste: así tu partida se entera de que
  // salió, de que cambió la cuota o de que terminó (o de que otro grupo llegó antes: 'lost'),
  // aunque tuvieras la app cerrada.
  env.DB.prepare(
    `SELECT ${chapterCols(withEnding)} FROM alliance_trips t JOIN alliance_trip_crew me ON me.trip_id = t.id AND me.user_id = ?
      WHERE t.alliance_id = ? AND t.kind = 'chapter' AND t.status IN ('sailing', 'done', 'cancelled', 'lost')
      ORDER BY t.departed_at DESC LIMIT 1`
  ).bind(userId, allianceId),
  // El final que ganó en cada historia con dos versiones.
  ...(withEnding ? [env.DB.prepare('SELECT endings FROM alliances WHERE id = ?').bind(allianceId)] : []),
];

const chapterCols = (withEnding) => CHAPTER_COLS + (withEnding ? ', t.ending' : '');
const CHAPTER_COLS = `t.id, t.to_system AS system, t.chapter, t.quota, t.status, t.departed_at AS departedAt, t.done_at AS doneAt,
       (SELECT json_group_array(json_object('id', x.id, 'name', x.name, 'points', x.points, 'left', x.gone))
          FROM (SELECT c.user_id AS id, u.name, c.points, c.left_at IS NOT NULL AS gone
                  FROM alliance_trip_crew c JOIN users u ON u.id = c.user_id WHERE c.trip_id = t.id ORDER BY c.rowid) x) AS crew`;
const chapterOut = (r) => r ? { ...r, crew: JSON.parse(r.crew || '[]').map((m) => ({ ...m, left: !!m.left })) } : null;

// `progress`: null si no comparte; si no, el día y el porcentaje (null = nada programado ese día).
const memberOut = ({ progressDay, progressPct, ship, ...m }) => ({ ...m, progress: progressDay ? { day: progressDay, pct: progressPct } : null, ship: parseShip(ship) });
const parseShip = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };

const snapshot = async (env, user, status = 200) => json(await overview(env, user), status);

export async function alliance(request, env, user, url, ctx) {
  const path = url.pathname.slice('/api/alliance'.length);
  const { method } = request;

  if (path === '' && method === 'GET') return snapshot(env, user);
  if (path === '' && method === 'POST') return create(request, env, user);
  if (path === '/search' && method === 'GET') return search(env, user, url);
  if (path === '/messages' && method === 'GET') return messages(env, user, url);
  if (path === '/messages' && method === 'POST') return postMessage(request, env, user, ctx);
  if (path === '/read' && method === 'POST') return markRead(request, env, user);
  if (path === '/progress' && method === 'POST') return setProgress(request, env, user);
  if (path === '/ship' && method === 'POST') return setShip(request, env, user);
  if (path === '/event' && method === 'POST') return postEvent(request, env, user);
  if (method !== 'POST') return fail('not_found', 404);

  if (path === '/leave') return leave(env, user);
  if (path === '/disband') return disband(env, user);
  if (path === '/kick') return kick(request, env, user);
  if (path === '/invite') return invite(request, env, user);
  if (path === '/invite/cancel') return cancelInvite(request, env, user);
  if (path === '/accept') return accept(request, env, user);
  if (path === '/repair') return repair(request, env, user, ctx);
  if (path === '/repair/ack') return ackRepairs(request, env, user);
  const travel = path.startsWith('/trip') || path.startsWith('/chapter');
  if (travel && !travelOn(env)) return fail('not_found', 404);
  if (travel && !(await tripsReady(env))) return fail('not_ready', 503);
  if (path === '/trip') return propose(request, env, user, ctx);
  if (path === '/trip/vote') return vote(request, env, user);
  if (path === '/trip/withdraw') return withdraw(request, env, user);
  if (path === '/chapter') return proposeChapter(request, env, user, ctx);
  if (path === '/chapter/progress') return chapterProgress(request, env, user);
  if (path === '/chapter/leave') return leaveChapter(request, env, user);
  if (path === '/decline') return decline(request, env, user);
  if (path.startsWith('/flagship')) {
    if (!flagshipOn(env)) return fail('not_found', 404);
    if (!(await tripsReady(env)) || !(await flagshipReady(env))) return fail('not_ready', 503);
    if (path === '/flagship/order') return flagOrder(request, env, user);
    if (path === '/flagship/give') return flagGive(request, env, user);
    if (path === '/flagship/name') return flagName(request, env, user);
    if (path === '/flagship/repick') return flagRepick(request, env, user);
  }
  return fail('not_found', 404);
}

async function create(request, env, user) {
  const body = await readBody(request);
  const name = cleanName(body?.name);
  if (name.length < ANAME_MIN || name.length > ANAME_MAX) return fail('bad_name');
  // La alianza nace donde está quien la funda (lo dice su partida), y con su
  // historia: quien sale de una alianza sigue la suya desde donde iba.
  const system = known(str(body?.system)) ? body.system : HOME;
  // y su final, solo de las historias que ha terminado
  const done = renumbered(storyOf(body?.story), body?.storyV), story = JSON.stringify(done);
  const endings = JSON.stringify(Object.fromEntries(Object.entries(endingsOut(body?.endings)).filter(([k]) => done[k] >= SYSTEM_CHAPTERS[k])));
  // y las rutas que conocía
  const routes = routesIn(body?.routes);

  const id = crypto.randomUUID();
  const now = Date.now();
  try {
    // La clave de alliance_members para al que ya está en una alianza, y el
    // lote es una transacción: no queda una alianza sin nadie dentro.
    await env.DB.batch([
      (await tripsReady(env))
        ? (await endingReady(env))
          ? env.DB.prepare('INSERT INTO alliances (id, name, founder_id, created_at, system, story, endings) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, name, user.id, now, system, story, endings)
          : env.DB.prepare('INSERT INTO alliances (id, name, founder_id, created_at, system, story) VALUES (?, ?, ?, ?, ?, ?)').bind(id, name, user.id, now, system, story)
        : env.DB.prepare('INSERT INTO alliances (id, name, founder_id, created_at) VALUES (?, ?, ?, ?)').bind(id, name, user.id, now),
      // y las rutas que conocía (migración 0015)
      ...(routes.length && (await knownReady(env)) ? [env.DB.prepare('UPDATE alliances SET routes = ? WHERE id = ?').bind(JSON.stringify(routes), id)] : []),
      env.DB.prepare('INSERT INTO alliance_members (user_id, alliance_id, joined_at) VALUES (?, ?, ?)').bind(user.id, id, now),
      env.DB.prepare('DELETE FROM alliance_invites WHERE user_id = ?').bind(user.id),
    ]);
  } catch (err) {
    if (/UNIQUE|PRIMARY/i.test(String(err?.message))) return fail('already_in_alliance', 409);
    throw err;
  }
  return snapshot(env, user, 201);
}

async function leave(env, user) {
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM alliance_members WHERE user_id = ? AND alliance_id = ?').bind(user.id, mine.id),
    notice(env, mine.id, 'leave', user.id),
    heir(env, mine.id),
    // Si no queda nadie, la alianza se va (y con ella sus invitaciones).
    env.DB.prepare('DELETE FROM alliances WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM alliance_members WHERE alliance_id = ?1)').bind(mine.id),
  ]);
  return snapshot(env, user);
}

// Si el fundador ya no está, hereda el miembro más antiguo.
const heir = (env, allianceId) =>
  env.DB.prepare(
    `UPDATE alliances
        SET founder_id = (SELECT user_id FROM alliance_members WHERE alliance_id = ?1 ORDER BY joined_at, user_id LIMIT 1)
      WHERE id = ?1
        AND NOT EXISTS (SELECT 1 FROM alliance_members WHERE alliance_id = ?1 AND user_id = alliances.founder_id)
        AND EXISTS (SELECT 1 FROM alliance_members WHERE alliance_id = ?1)`
  ).bind(allianceId);

async function disband(env, user) {
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (mine.founderId !== user.id) return fail('not_founder', 403);
  // Miembros e invitaciones caen por ON DELETE CASCADE.
  await env.DB.prepare('DELETE FROM alliances WHERE id = ? AND founder_id = ?').bind(mine.id, user.id).run();
  return snapshot(env, user);
}

async function kick(request, env, user) {
  const target = str((await readBody(request))?.userId);
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (mine.founderId !== user.id) return fail('not_founder', 403);
  if (!target || target === user.id) return fail('bad_request');
  const res = await env.DB.prepare('DELETE FROM alliance_members WHERE user_id = ? AND alliance_id = ?').bind(target, mine.id).run();
  if (!res.meta.changes) return fail('not_member', 404);
  await notice(env, mine.id, 'kick', target).run();
  return snapshot(env, user);
}

// Escapa los comodines de LIKE: se busca el texto tal cual.
const likePrefix = (q) => q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';

async function search(env, user, url) {
  const q = cleanName(url.searchParams.get('q'));
  if (q.length < SEARCH_MIN || q.length > 60) return json({ results: [] });

  const key = `ally:search:${user.id}`;
  if (await take(env, [[key, LIMITS.search]])) return tooMany();

  const mine = await membership(env, user.id);
  // `status`: 'free' se puede invitar · 'member' ya está en la tuya ·
  // 'invited' ya tiene invitación tuya · 'taken' está en otra alianza.
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.name,
            CASE WHEN m.alliance_id IS NULL THEN
                   CASE WHEN i.user_id IS NULL THEN 'free' ELSE 'invited' END
                 WHEN m.alliance_id = ?3 THEN 'member'
                 ELSE 'taken' END AS status
       FROM users u
       LEFT JOIN alliance_members m ON m.user_id = u.id
       LEFT JOIN alliance_invites i ON i.user_id = u.id AND i.alliance_id = ?3
      WHERE u.name LIKE ?1 ESCAPE '\\' AND u.id != ?2
      ORDER BY u.name COLLATE NOCASE
      LIMIT ${SEARCH_RESULTS}`
  )
    .bind(likePrefix(q), user.id, mine?.id ?? '')
    .all();
  return json({ results });
}

async function invite(request, env, user) {
  const target = str((await readBody(request))?.userId);
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (!target || target === user.id) return fail('bad_request');

  const key = `ally:invite:${user.id}`;
  if (await take(env, [[key, LIMITS.invite]])) return tooMany();

  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM alliance_members WHERE alliance_id = ?1) AS members,
            (SELECT COUNT(*) FROM alliance_invites WHERE alliance_id = ?1) AS pending,
            (SELECT 1 FROM users WHERE id = ?2) AS found,
            (SELECT 1 FROM alliance_members WHERE user_id = ?2) AS taken`
  )
    .bind(mine.id, target)
    .first();
  if (!row.found) return fail('no_user', 404);
  if (row.taken) return fail('already_in_alliance', 409);
  if (row.members >= ALLIANCE_MAX) return fail('full', 409);
  if (row.pending >= INVITES_MAX) return fail('too_many_invites', 409);

  await env.DB.batch([
    // Invitar dos veces a la misma persona no es un error: ya está invitada.
    env.DB.prepare(
      `INSERT INTO alliance_invites (alliance_id, user_id, invited_by, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(alliance_id, user_id) DO NOTHING`
    ).bind(mine.id, target, user.id, Date.now()),
  ]);
  return snapshot(env, user);
}

async function cancelInvite(request, env, user) {
  const target = str((await readBody(request))?.userId);
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await env.DB.prepare('DELETE FROM alliance_invites WHERE alliance_id = ? AND user_id = ?').bind(mine.id, target).run();
  return snapshot(env, user);
}

async function accept(request, env, user) {
  const allianceId = str((await readBody(request))?.allianceId);
  if (await membership(env, user.id)) return fail('already_in_alliance', 409);

  let res;
  try {
    // Una sola sentencia: entra solo si sigue invitado y queda sitio, así que
    // dos aceptaciones a la vez no pueden pasar de 5.
    res = await env.DB.prepare(
      `INSERT INTO alliance_members (user_id, alliance_id, joined_at)
       SELECT ?1, ?2, ?3
        WHERE EXISTS (SELECT 1 FROM alliance_invites WHERE alliance_id = ?2 AND user_id = ?1)
          AND (SELECT COUNT(*) FROM alliance_members WHERE alliance_id = ?2) < ${ALLIANCE_MAX}`
    )
      .bind(user.id, allianceId, Date.now())
      .run();
  } catch (err) {
    if (/UNIQUE|PRIMARY/i.test(String(err?.message))) return fail('already_in_alliance', 409);
    throw err;
  }
  if (!res.meta.changes) {
    const still = await env.DB.prepare('SELECT 1 FROM alliance_invites WHERE alliance_id = ? AND user_id = ?').bind(allianceId, user.id).first();
    return still ? fail('full', 409) : fail('no_invite', 404);
  }
  // Ya está en una: las demás invitaciones dejan de tener sentido.
  await env.DB.batch([
    env.DB.prepare('DELETE FROM alliance_invites WHERE user_id = ?').bind(user.id),
    notice(env, allianceId, 'join', user.id),
  ]);
  return snapshot(env, user);
}

async function decline(request, env, user) {
  const allianceId = str((await readBody(request))?.allianceId);
  await env.DB.prepare('DELETE FROM alliance_invites WHERE alliance_id = ? AND user_id = ?').bind(allianceId, user.id).run();
  return snapshot(env, user);
}

/* ---------- viajes ---------- */

const openTrip = (env, allianceId) =>
  env.DB.prepare(`SELECT id, kind, chapter, from_system AS "from", to_system AS "to", proposed_by AS proposedBy, closes_at AS closesAt
                    FROM alliance_trips WHERE alliance_id = ? AND status = 'open'`).bind(allianceId).first();
const sailingTo = (env, allianceId, now) =>
  env.DB.prepare(`SELECT to_system AS "to" FROM alliance_trips WHERE alliance_id = ? AND kind = 'trip' AND status = 'sailing' AND arrives_at > ?`).bind(allianceId, now).first();
// El capítulo en curso (el primero, si son los dos grupos del final): para saber si hay alguno.
const chapterOn = (env, allianceId) =>
  env.DB.prepare(`SELECT *, to_system AS system FROM alliance_trips WHERE alliance_id = ? AND kind = 'chapter' AND status = 'sailing' ORDER BY rowid`).bind(allianceId).first();
const chaptersOn = async (env, allianceId) =>
  (await env.DB.prepare(`SELECT *, to_system AS system FROM alliance_trips WHERE alliance_id = ? AND kind = 'chapter' AND status = 'sailing' ORDER BY rowid`).bind(allianceId).all()).results;
// Uno en curso por su id: con los dos grupos del final, cada uno envía a lo suyo.
const chapterById = (env, allianceId, id) =>
  env.DB.prepare(`SELECT *, to_system AS system FROM alliance_trips WHERE id = ? AND alliance_id = ? AND kind = 'chapter' AND status = 'sailing'`).bind(id, allianceId).first();
// Lo que llevan los avisos de un capítulo en `body`: sistema, número, la versión del
// final (`e`) y, si hace falta, quiénes.
const chapterBody = (t, names) => JSON.stringify({ s: t.to ?? t.system, c: t.chapter, ...(t.ending ? { e: t.ending } : {}), ...(names ? { n: names } : {}) });

// Mira si la votación abierta ya está decidida y la resuelve; de paso, da por
// llegado el salto que haya cumplido su plazo y anuncia la llegada de la nave
// insignia. Devuelve true si zarpó o se canceló. Cada cambio de estado es
// condicional: si dos peticiones resuelven a la vez, solo una escribe los avisos.
// La nave insignia va después: si la alianza zarpó con ella de camino, `sail` ya la
// desvió y no llega aquí.
async function settle(env, allianceId, now = Date.now()) {
  const changed = await settleTrips(env, allianceId, now);
  await flagTick(env, allianceId, now);
  return changed;
}

async function settleTrips(env, allianceId, now) {
  // Los saltos que ya han llegado: cada uno, un aviso en el chat ('trip_arrive', con el sistema), una sola vez.
  const { results: landed } = await env.DB.prepare(
    `SELECT id, to_system AS dest FROM alliance_trips WHERE alliance_id = ? AND kind = 'trip' AND status = 'sailing' AND arrives_at <= ?`
  ).bind(allianceId, now).all();
  for (const t of landed) {
    const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'done' WHERE id = ? AND status = 'sailing'`).bind(t.id).run();
    if (res.meta.changes) await notice(env, allianceId, 'trip_arrive', null, t.dest).run();
  }
  const ended = await chapterTick(env, allianceId, now);
  const trip = await openTrip(env, allianceId);
  if (!trip) return ended;
  const race = trip.kind === 'chapter' && endingsOf(trip.to, trip.chapter) && (await endingReady(env));
  const { results } = await env.DB.prepare(
    `SELECT m.user_id AS id, u.name, v.vote, ${race ? 'v.ending' : 'NULL AS ending'}, m.user_id = a.founder_id AS founder FROM alliance_members m
       JOIN alliances a ON a.id = m.alliance_id
       JOIN users u ON u.id = m.user_id
       LEFT JOIN alliance_trip_votes v ON v.trip_id = ? AND v.user_id = m.user_id
      WHERE m.alliance_id = ?
      ORDER BY m.joined_at, m.user_id`
  ).bind(trip.id, allianceId).all();
  const yes = results.filter((r) => r.vote === 'yes'), no = results.filter((r) => r.vote === 'no');
  const founder = results.find((r) => r.founder);
  // El final con dos versiones no se vota: cada uno elige la suya o no ir, y nadie
  // tiene veto. Salen cuando todos han elegido o al cerrarse el plazo; si no va nadie, no hay final.
  if (race) {
    const all = yes.length + no.length === results.length;
    if (!all && now < trip.closesAt) return ended;
    if (!yes.length) return cancel(env, allianceId, trip);
    return startRace(env, allianceId, trip, yes, all ? now : trip.closesAt);
  }
  // El fundador tiene la última palabra: si dice que no, no hay viaje, y nunca
  // se queda fuera de su propia alianza.
  if (founder?.vote === 'no') return cancel(env, allianceId, trip, founder.id);
  // Todos que sí: se zarpa ya. Más de la mitad que no: se cancela ya (un empate no).
  if (yes.length === results.length) return depart(env, allianceId, trip, results, now);
  if (no.length * 2 > results.length) return cancel(env, allianceId, trip);
  if (now < trip.closesAt) return ended;
  // Plazo cumplido: sin el sí del fundador no se va nadie; con él, zarpan los
  // que dijeron que sí, a la hora del cierre.
  if (founder?.vote !== 'yes') return cancel(env, allianceId, trip);
  return depart(env, allianceId, trip, results, trip.closesAt);
}

// Salen los del sí: en un viaje zarpan y los demás se quedan fuera de la
// alianza; en un capítulo los demás se quedan en el sistema, dentro.
function depart(env, allianceId, trip, results, at) {
  const go = results.filter((r) => r.vote === 'yes');
  if (trip.kind === 'chapter') return startChapter(env, allianceId, trip, go, at);
  return sail(env, allianceId, trip, results.filter((r) => r.vote !== 'yes').map((r) => r.id), at, go.map((r) => r.id));
}

// `by`: el fundador, si se cancela porque votó que no.
async function cancel(env, allianceId, trip, by = null) {
  const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'cancelled' WHERE id = ? AND status = 'open'`).bind(trip.id).run();
  if (res.meta.changes) {
    await (trip.kind === 'chapter' ? notice(env, allianceId, 'chapter_cancel', by, chapterBody(trip)) : notice(env, allianceId, 'trip_cancel', by, trip.to)).run();
  }
  return !!res.meta.changes;
}

// El capítulo sale con los del sí: una cuota de chapterPts por cada uno.
async function startChapter(env, allianceId, trip, go, at) {
  const per = chapterPts(trip.to, trip.chapter), quota = per * go.length, withPer = await perReady(env);
  const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'sailing', departed_at = ?, quota = ?${withPer ? ', per = ?' : ''} WHERE id = ? AND status = 'open'`)
    .bind(at, quota, ...(withPer ? [per] : []), trip.id).run();
  if (!res.meta.changes) return false;
  await env.DB.batch([
    ...go.map((r) => env.DB.prepare('INSERT INTO alliance_trip_crew (trip_id, user_id) VALUES (?, ?)').bind(trip.id, r.id)),
    notice(env, allianceId, 'chapter_go', null, chapterBody(trip, go.map((r) => r.name))),
  ]);
  return true;
}

// El final con dos versiones: un grupo por versión elegida, que salen a la vez. El
// primero usa la propuesta; los demás, una fila nueva cada uno. La cuota es la de
// cualquier capítulo final, por cada uno del grupo: un grupo grande no tiene ventaja.
async function startRace(env, allianceId, trip, yes, at) {
  const per = chapterPts(trip.to, trip.chapter), withPer = await perReady(env);
  const groups = ENDINGS[trip.to].map((e) => [e, yes.filter((r) => r.ending === e)]).filter(([, go]) => go.length);
  if (!groups.length) return cancel(env, allianceId, trip);
  const [[e0, go0], ...rest] = groups;
  const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'sailing', departed_at = ?, quota = ?, ending = ?${withPer ? ', per = ?' : ''} WHERE id = ? AND status = 'open'`)
    .bind(at, per * go0.length, e0, ...(withPer ? [per] : []), trip.id).run();
  if (!res.meta.changes) return false;
  const rows = [[trip.id, e0, go0], ...rest.map(([e, go]) => [crypto.randomUUID(), e, go])];
  await env.DB.batch([
    ...rows.slice(1).map(([id, e, go]) => env.DB.prepare(
      `INSERT INTO alliance_trips (id, alliance_id, kind, chapter, from_system, to_system, proposed_by, created_at, closes_at, status, departed_at, quota, ending${withPer ? ', per' : ''})
       VALUES (?, ?, 'chapter', ?, ?, ?, ?, ?, ?, 'sailing', ?, ?, ?${withPer ? ', ?' : ''})`
    ).bind(id, allianceId, trip.chapter, trip.from, trip.to, trip.proposedBy, at, trip.closesAt, at, per * go.length, e, ...(withPer ? [per] : []))),
    ...rows.flatMap(([id, , go]) => go.map((r) => env.DB.prepare('INSERT INTO alliance_trip_crew (trip_id, user_id) VALUES (?, ?)').bind(id, r.id))),
    ...rows.map(([, e, go]) => notice(env, allianceId, 'chapter_go', null, chapterBody({ ...trip, ending: e }, go.map((r) => r.name)))),
  ]);
  return true;
}

// Los capítulos en curso (uno, o los dos grupos del final). Devuelve true si alguno terminó.
async function chapterTick(env, allianceId, now) {
  let ended = false;
  for (const ch of await chaptersOn(env, allianceId)) if (await chapterTickOne(env, allianceId, ch, now)) ended = true;
  return ended;
}

// El capítulo en curso: quien ya no está en la alianza lo ha abandonado; la
// cuota es de lo fijado al salir (perOf) por cada uno que sigue, y al llegar a ella se termina
// para todos. Si no queda nadie, se cancela. Devuelve true si terminó.
async function chapterTickOne(env, allianceId, ch, now) {
  await env.DB.prepare(
    `UPDATE alliance_trip_crew SET left_at = ?1
      WHERE trip_id = ?2 AND left_at IS NULL AND user_id NOT IN (SELECT user_id FROM alliance_members WHERE alliance_id = ?3)`
  ).bind(now, ch.id, allianceId).run();
  const { results: crew } = await env.DB.prepare(
    `SELECT c.points, c.left_at IS NULL AS active, u.name FROM alliance_trip_crew c JOIN users u ON u.id = c.user_id WHERE c.trip_id = ?`
  ).bind(ch.id).all();
  const on = crew.filter((c) => c.active);
  if (!on.length) {
    const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'cancelled', done_at = ? WHERE id = ? AND status = 'sailing'`).bind(now, ch.id).run();
    if (res.meta.changes) await notice(env, allianceId, 'chapter_cancel', null, chapterBody(ch)).run();
    return !!res.meta.changes;
  }
  const quota = perOf(ch) * on.length;
  const sum = crew.reduce((a, c) => a + c.points, 0);
  if (sum + 1e-9 < quota) {
    if (quota !== ch.quota) await env.DB.prepare(`UPDATE alliance_trips SET quota = ? WHERE id = ? AND status = 'sailing'`).bind(quota, ch.id).run();
    return false;
  }
  // En la carrera del final solo termina el primero: si otro grupo ya ganó, este no.
  const res = await env.DB.prepare(
    `UPDATE alliance_trips SET status = 'done', done_at = ?1, quota = ?2 WHERE id = ?3 AND status = 'sailing'${ch.ending ? `
        AND NOT EXISTS (SELECT 1 FROM alliance_trips w WHERE w.alliance_id = ?4 AND w.kind = 'chapter' AND w.to_system = ?5 AND w.chapter = ?6 AND w.status = 'done' AND w.ending IS NOT NULL)` : ''}`
  ).bind(now, quota, ch.id, ...(ch.ending ? [allianceId, ch.system, ch.chapter] : [])).run();
  if (!res.meta.changes) return false;
  // La historia avanza para toda la alianza; el final de la historia tiene su propio hito.
  // En la carrera, el otro grupo llega tarde: su capítulo queda en 'lost' (cobra la parte hecha).
  const last = isFinale(ch.system, ch.chapter);
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE alliances SET story = json_set(story, '$.' || ?1, MAX(COALESCE(json_extract(story, '$.' || ?1), 0), ?2)) WHERE id = ?3`
    ).bind(ch.system, ch.chapter, allianceId),
    ...(ch.ending ? [env.DB.prepare(
      `UPDATE alliances SET endings = json_set(COALESCE(endings, '{}'), '$.' || ?1, ?2) WHERE id = ?3`
    ).bind(ch.system, ch.ending, allianceId), env.DB.prepare(
      `UPDATE alliance_trips SET status = 'lost', done_at = ? WHERE alliance_id = ? AND kind = 'chapter' AND to_system = ? AND chapter = ? AND status = 'sailing' AND id != ?`
    ).bind(now, allianceId, ch.system, ch.chapter, ch.id)] : []),
    notice(env, allianceId, last ? 'story_done' : 'chapter_done', null, chapterBody(ch, on.map((c) => c.name))),
  ]);
  return true;
}

// Zarpa: la alianza pasa a estar en el destino y quien no dijo que sí (`stay`)
// se queda en el sistema de origen, fuera de la alianza. El fundador nunca está
// entre ellos (sin su sí no se zarpa); `heir` queda por si acaso. Los navegantes de
// las naves que van (`go`, según su última tarjeta) acortan el salto de todos, y también la
// Astrometría de la nave insignia si ya está con la alianza. Por una ruta que la alianza ya
// conoce (ida y vuelta hechas), el salto dura knownDays.
async function sail(env, allianceId, trip, stay, at, go = []) {
  const ships = go.length
    ? (await env.DB.prepare(`SELECT ship FROM alliance_members WHERE alliance_id = ? AND user_id IN (${go.map(() => '?').join(', ')})`).bind(allianceId, ...go).all()).results
    : [];
  const cut = navCut(ships.map((r) => parseShip(r.ship)?.nav).filter((n) => Number.isInteger(n)), await flagNavLv(env, allianceId, at));
  const withKnown = await knownReady(env), route = routeOf(trip.from, trip.to);
  const isKnown = withKnown && (await routesOf(env, allianceId)).includes(route);
  const arrives = at + jumpMs(isKnown ? knownDays(route) : jumpDays(trip.from, trip.to), cut);
  const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'sailing', departed_at = ?, arrives_at = ?${withKnown ? ', known = ?' : ''} WHERE id = ? AND status = 'open'`)
    .bind(at, arrives, ...(withKnown ? [isKnown ? 1 : null] : []), trip.id).run();
  if (!res.meta.changes) return false;
  await env.DB.batch([
    env.DB.prepare('UPDATE alliances SET system = ? WHERE id = ?').bind(trip.to, allianceId),
    notice(env, allianceId, 'trip_sail', null, trip.to),
    // la nave insignia que iba de camino cambia de rumbo y llega con la alianza
    ...((await flagshipLive(env)) ? [env.DB.prepare('UPDATE alliance_flagship SET arrives_at = ?, bound = ? WHERE alliance_id = ? AND arrives_at > ?').bind(arrives, trip.to, allianceId, at)] : []),
    ...stay.flatMap((id) => [
      env.DB.prepare('DELETE FROM alliance_members WHERE user_id = ? AND alliance_id = ?').bind(id, allianceId),
      notice(env, allianceId, 'trip_stay', id, trip.from),
    ]),
    heir(env, allianceId),
  ]);
  return true;
}

// Cualquier miembro propone un viaje desde el sistema de la alianza, y vota sí.
async function propose(request, env, user, ctx) {
  const to = str((await readBody(request))?.to);
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  const now = Date.now();
  await settle(env, mine.id, now);
  if (await sailingTo(env, mine.id, now)) return fail('jumping', 409);
  if (await chapterOn(env, mine.id)) return fail('chapter_on', 409);
  const a = await membership(env, user.id), here = a?.system;
  if (!here) return fail('no_alliance', 409);
  if (!canJump(here, to)) return fail('bad_destination');
  if (to === HIDDEN && clueCount(storyOf(a.story)) < CLUE_SYSTEMS.length) return fail('no_clues', 409);
  const id = crypto.randomUUID();
  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO alliance_trips (id, alliance_id, from_system, to_system, proposed_by, created_at, closes_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(id, mine.id, here, to, user.id, now, now + VOTE_MS),
      env.DB.prepare(`INSERT INTO alliance_trip_votes (trip_id, user_id, vote, voted_at) VALUES (?, ?, 'yes', ?)`).bind(id, user.id, now),
      notice(env, mine.id, 'trip_propose', user.id, to),
    ]);
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail('trip_open', 409);
    throw err;
  }
  later(ctx, notifyAlliance(env, mine.id, user.id, { t: 'vote', body: voteText(user.name, `propone viajar ${sysPrep(to, 'a')}`) }));
  return snapshot(env, user, 201);   // la foto resuelve: una alianza de uno zarpa ya
}

// Votar o cambiar el voto mientras siga abierta. `tripId` evita votar otra
// propuesta distinta de la que se estaba viendo.
async function vote(request, env, user) {
  const body = await readBody(request);
  const v = str(body?.vote);
  if (v !== 'yes' && v !== 'no') return fail('bad_request');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await settle(env, mine.id);
  const trip = await openTrip(env, mine.id);
  if (!trip || trip.id !== str(body?.tripId)) return fail('no_trip', 404);
  // En el final con dos versiones, decir que sí es elegir una (`ending`).
  const options = trip.kind === 'chapter' && endingsOf(trip.to, trip.chapter);
  if (options) {
    if (!(await endingReady(env))) return fail('not_ready', 503);
    const e = v === 'yes' ? str(body?.ending) : null;
    if (v === 'yes' && !options.includes(e)) return fail('bad_ending');
    await env.DB.prepare(
      `INSERT INTO alliance_trip_votes (trip_id, user_id, vote, voted_at, ending) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(trip_id, user_id) DO UPDATE SET vote = excluded.vote, voted_at = excluded.voted_at, ending = excluded.ending`
    ).bind(trip.id, user.id, v, Date.now(), e).run();
    return snapshot(env, user);
  }
  await env.DB.prepare(
    `INSERT INTO alliance_trip_votes (trip_id, user_id, vote, voted_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(trip_id, user_id) DO UPDATE SET vote = excluded.vote, voted_at = excluded.voted_at`
  ).bind(trip.id, user.id, v, Date.now()).run();
  return snapshot(env, user);
}

// Solo quien la propuso la retira, y solo mientras está abierta.
async function withdraw(request, env, user) {
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await settle(env, mine.id);
  const trip = await openTrip(env, mine.id);
  if (!trip) return fail('no_trip', 404);
  if (trip.proposedBy !== user.id) return fail('not_proposer', 403);
  const res = await env.DB.prepare(`UPDATE alliance_trips SET status = 'withdrawn' WHERE id = ? AND status = 'open'`).bind(trip.id).run();
  if (res.meta.changes) {
    await (trip.kind === 'chapter' ? notice(env, mine.id, 'chapter_withdraw', user.id, chapterBody(trip)) : notice(env, mine.id, 'trip_withdraw', user.id, trip.to)).run();
  }
  return snapshot(env, user);
}

// «Lina propone viajar a Zeta Reticuli · tienes 3 días para votar»
const voteText = (name, what) => `${name} ${what} · tienes ${VOTE_DAYS} días para votar`;

/* ---------- capítulos de historia en grupo ---------- */

// Cualquier miembro propone el capítulo siguiente de la alianza en su sistema, y
// vota sí. Votar y retirar van por /trip/vote y /trip/withdraw. En el final con dos
// versiones, quien lo propone elige ya la suya (`ending`).
async function proposeChapter(request, env, user, ctx) {
  const ending = str((await readBody(request))?.ending);
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  const now = Date.now();
  await settle(env, mine.id, now);
  if (await sailingTo(env, mine.id, now)) return fail('jumping', 409);
  if (await chapterOn(env, mine.id)) return fail('chapter_on', 409);
  const a = await membership(env, user.id);
  if (!a) return fail('no_alliance', 409);
  const next = (storyOf(a.story)[a.system] || 0) + 1;
  if (next > (SYSTEM_CHAPTERS[a.system] || 0)) return fail('no_chapter');
  const options = endingsOf(a.system, next);
  if (options && !(await endingReady(env))) return fail('not_ready', 503);
  if (options && !options.includes(ending)) return fail('bad_ending');
  const id = crypto.randomUUID();
  const trip = { to: a.system, chapter: next };
  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO alliance_trips (id, alliance_id, kind, chapter, from_system, to_system, proposed_by, created_at, closes_at)
         VALUES (?, ?, 'chapter', ?, ?, ?, ?, ?, ?)`
      ).bind(id, mine.id, next, a.system, a.system, user.id, now, now + VOTE_MS),
      options
        ? env.DB.prepare(`INSERT INTO alliance_trip_votes (trip_id, user_id, vote, voted_at, ending) VALUES (?, ?, 'yes', ?, ?)`).bind(id, user.id, now, ending)
        : env.DB.prepare(`INSERT INTO alliance_trip_votes (trip_id, user_id, vote, voted_at) VALUES (?, ?, 'yes', ?)`).bind(id, user.id, now),
      notice(env, mine.id, 'chapter_propose', user.id, chapterBody(trip)),
    ]);
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail('trip_open', 409);
    throw err;
  }
  const what = options ? `propone el final de la historia ${sysPrep(a.system, 'de')}: cada uno elige el suyo` : `propone el capítulo ${next} de la historia ${sysPrep(a.system, 'de')}`;
  later(ctx, notifyAlliance(env, mine.id, user.id, { t: 'vote', body: voteText(user.name, what) }));
  return snapshot(env, user, 201);   // la foto resuelve: una alianza de uno sale ya
}

// Tu total de puntos en el capítulo (no la diferencia): reenviarlo no cuenta
// doble y deshacer lo baja. Como mucho, la cuota.
async function chapterProgress(request, env, user) {
  const body = await readBody(request);
  const points = body?.points;
  if (typeof points !== 'number' || !Number.isFinite(points) || points < 0 || points > POINTS_MAX) return fail('bad_request');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await settle(env, mine.id);
  const ch = await chapterById(env, mine.id, str(body?.tripId));
  if (!ch) return fail('no_chapter', 404);
  const res = await env.DB.prepare('UPDATE alliance_trip_crew SET points = ? WHERE trip_id = ? AND user_id = ? AND left_at IS NULL')
    .bind(Math.min(points, ch.quota), ch.id, user.id).run();
  if (!res.meta.changes) return fail('not_crew', 403);
  await settle(env, mine.id);   // puede que con esto se llegue a la cuota
  return snapshot(env, user);
}

// Abandonar: lo aportado sigue contando y la cuota baja la parte de quien se va.
async function leaveChapter(request, env, user) {
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  await settle(env, mine.id);
  const ch = await chapterById(env, mine.id, str((await readBody(request))?.tripId));
  if (!ch) return fail('no_chapter', 404);
  const res = await env.DB.prepare('UPDATE alliance_trip_crew SET left_at = ? WHERE trip_id = ? AND user_id = ? AND left_at IS NULL')
    .bind(Date.now(), ch.id, user.id).run();
  if (!res.meta.changes) return fail('not_crew', 403);
  await notice(env, mine.id, 'chapter_leave', user.id, chapterBody(ch)).run();
  await settle(env, mine.id);   // la cuota baja: puede que ya se llegue, o que no quede nadie
  return snapshot(env, user);
}

/* ---------- chat ---------- */

// Aviso del sistema en el chat: quién entra, sale o es expulsado, cómo va
// un viaje ('trip_propose', 'trip_withdraw', 'trip_cancel', 'trip_sail',
// 'trip_stay', quien se queda y sale de la alianza, y 'trip_arrive', la
// llegada) y cómo va un capítulo
// ('chapter_propose', 'chapter_withdraw', 'chapter_cancel', 'chapter_go',
// 'chapter_leave', 'chapter_done' y 'story_done', el final de la historia).
// Los hitos del juego ('rank', 'mission') entran por postEvent.
// Los avisos de viaje llevan en `body` el sistema del que se habla; los de
// capítulo, JSON con el sistema, el número y, al salir y al terminar, quiénes.
const notice = (env, allianceId, kind, userId, body = '') =>
  env.DB.prepare('INSERT INTO alliance_messages (alliance_id, user_id, kind, body, created_at) VALUES (?, ?, ?, ?, ?)').bind(allianceId, userId, kind, body, Date.now());

const MSG_COLS = `g.id, g.user_id AS userId, u.name, g.kind, g.body, g.created_at AS createdAt
       FROM alliance_messages g LEFT JOIN users u ON u.id = g.user_id`;

const posInt = (x) => (/^\d{1,15}$/.test(String(x ?? '')) ? Number(x) : null);

// Sin parámetros: los últimos. `after`: lo nuevo desde ese id. `before`: una
// página de anteriores. `more` dice si quedan más antiguos por pedir.
async function messages(env, user, url) {
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  // Está mirando el chat: mientras siga, no le llegan avisos.
  await chatSeen(env, user.id);

  const after = posInt(url.searchParams.get('after'));
  if (after !== null) {
    const { results } = await env.DB.prepare(`SELECT ${MSG_COLS} WHERE g.alliance_id = ? AND g.id > ? ORDER BY g.id LIMIT ${MSG_NEW}`)
      .bind(mine.id, after)
      .all();
    return json({ messages: results, lastRead: mine.lastRead });
  }

  const before = posInt(url.searchParams.get('before'));
  const page = before === null ? MSG_PAGE : MSG_OLDER;
  const { results } = await env.DB.prepare(
    `SELECT ${MSG_COLS} WHERE g.alliance_id = ?1 AND (?2 IS NULL OR g.id < ?2) ORDER BY g.id DESC LIMIT ${page + 1}`
  )
    .bind(mine.id, before)
    .all();
  const more = results.length > page;
  return json({ messages: results.slice(0, page).reverse(), more, lastRead: mine.lastRead });
}

// Saltos de línea sí; el resto de caracteres de control, fuera.
const cleanMessage = (x) =>
  str(x).normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n').trim();

async function postMessage(request, env, user, ctx) {
  const body = cleanMessage((await readBody(request))?.body);
  if (!body) return fail('empty');
  if ([...body].length > MSG_MAX) return fail('too_long');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);

  const now = Date.now();
  const [ins] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO alliance_messages (alliance_id, user_id, kind, body, created_at) VALUES (?, ?, 'text', ?, ?) RETURNING id`
    ).bind(mine.id, user.id, body, now),
    // Solo se conservan los últimos: lo anterior se va al escribir.
    env.DB.prepare(
      `DELETE FROM alliance_messages
        WHERE alliance_id = ?1
          AND id <= (SELECT id FROM alliance_messages WHERE alliance_id = ?1 ORDER BY id DESC LIMIT 1 OFFSET ${MSG_KEEP})`
    ).bind(mine.id),
  ]);
  later(ctx, notifyAlliance(env, mine.id, user.id, { t: 'chat', from: user.name, body: clip(`${user.name}: ${body}`) }, now));
  return json({ message: { id: ins.results[0].id, userId: user.id, name: user.name, kind: 'text', body, createdAt: now } }, 201);
}

// Solo avanza, y nunca más allá del último mensaje que existe.
async function markRead(request, env, user) {
  const id = posInt((await readBody(request))?.id);
  if (id === null) return fail('bad_request');
  await env.DB.prepare(
    `UPDATE alliance_members
        SET last_read_id = MAX(last_read_id, MIN(?1, COALESCE((SELECT MAX(id) FROM alliance_messages WHERE alliance_id = alliance_members.alliance_id), 0)))
      WHERE user_id = ?2`
  )
    .bind(id, user.id)
    .run();
  return json({ ok: true });
}

/* ---------- lo que comparte el juego de cada uno ---------- */

// El porcentaje lo calcula el cliente, igual que el resto del juego: el
// servidor solo guarda el número. {day: null} deja de compartir.
async function setProgress(request, env, user) {
  const body = await readBody(request);
  const day = body?.day ?? null;
  const pct = body?.pct ?? null;
  if (day !== null && !/^\d{4}-\d{2}-\d{2}$/.test(str(day))) return fail('bad_request');
  if (pct !== null && !(Number.isInteger(pct) && pct >= 0 && pct <= 100)) return fail('bad_request');
  const res = await env.DB.prepare('UPDATE alliance_members SET progress_day = ?, progress_pct = ? WHERE user_id = ?')
    .bind(day, day === null ? null : pct, user.id)
    .run();
  if (!res.meta.changes) return fail('no_alliance', 409);
  return json({ ok: true });
}

// La tarjeta de la nave (core/card.js en el juego). El servidor no sabe qué cascos,
// módulos o sistemas hay: comprueba la forma y los límites, y guarda solo esas claves.
// El juego vuelve a limpiarla al dibujarla. null deja de compartir.
const SHIP_SCENES = ['home', 'away', 'orbit', 'jump', 'refit'];
const SLUG = /^[a-z]{2,16}$/;
const SHIP_NAME_MAX = 20;
export function cleanShip(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const frac = (v) => typeof v === 'number' && v >= 0 && v <= 1;
  if (!SHIP_SCENES.includes(b.scene) || !SLUG.test(str(b.hull)) || !SLUG.test(str(b.system)) || !int(b.berths, 0, 20)) return null;
  if (typeof b.name !== 'string' || b.name.length > SHIP_NAME_MAX) return null;
  const mods = b.mods && typeof b.mods === 'object' && !Array.isArray(b.mods) ? Object.entries(b.mods) : null;
  if (!mods || mods.length > 12 || !mods.every(([k, m]) => SLUG.test(k) && Array.isArray(m) && m.length === 2 && int(m[0], 0, 5) && int(m[1], 0, 100))) return null;
  const out = { name: b.name, hull: b.hull, system: b.system, scene: b.scene, berths: b.berths, mods: Object.fromEntries(mods) };
  if (b.scene === 'jump') { if (!SLUG.test(str(b.to))) return null; out.to = b.to; }
  if (b.nav !== undefined) { if (!int(b.nav, 1, 4)) return null; out.nav = b.nav; }   // el mejor navegante trabajando
  if (b.scene === 'refit') {
    const r = b.refit;
    if (!r || !SLUG.test(str(r.from)) || !SLUG.test(str(r.to)) || typeof r.back !== 'boolean' || !frac(r.p) || !frac(r.was)) return null;
    out.refit = { from: r.from, to: r.to, back: r.back, p: r.p, was: r.was };
  }
  return out;
}
async function setShip(request, env, user) {
  const body = await readBody(request);
  const ship = body?.ship === null ? null : cleanShip(body?.ship);
  if (ship === null && body?.ship !== null) return fail('bad_request');
  const res = await env.DB.prepare('UPDATE alliance_members SET ship = ? WHERE user_id = ?')
    .bind(ship === null ? null : JSON.stringify(ship), user.id)
    .run();
  if (!res.meta.changes) return fail('no_alliance', 409);
  return json({ ok: true });
}

/* ---------- la nave insignia (docs/plan-nave-insignia.md) ---------- */

// Los cascos que puede elegir el fundador al encargarla. No se cambian después, salvo con flagRepick.
export const FLAGSHIP_HULLS = ['cuna', 'lanza', 'portanaves', 'goleta', 'ariete', 'ciudadela'];
// Lo que cuesta cada paso: las cuatro etapas de la obra ('build') y los niveles de cada
// sala. Son los de public/js/config.js (un test lo comprueba).
export const FLAGSHIP_COST = {
  build: [800, 1600, 1400, 1200],
  hangar: [1000, 1800, 2800, 4000, 5400],
  academy: [1200, 3000, 6000],
  nav: [1500, 3500, 7000, 11000, 15000],
  bridge: [500, 1200, 2500],
};
const FLAG_ROOMS = Object.keys(FLAGSHIP_COST);
const FLAG_STAGES = FLAGSHIP_COST.build.length;
const GIVE_MAX = 1e5;             // tope de una aportación, por si acaso
const FLAG_NAME_MAX = 20;         // como el nombre de una nave (SHIP_NAME_MAX)
const FLAG_TRIES = 5;             // intentos si otra aportación cambia el bote a la vez

const flagshipOn = (env) => env.FLAGSHIP_ON === '1';
// ¿Está aplicada la migración 0016? Sin ella, la foto no trae la nave insignia y sus rutas
// responden 503. Una vez lista, no se vuelve a mirar.
const flagCol = new WeakSet();
async function flagshipReady(env) {
  if (flagCol.has(env.DB)) return true;
  try { await env.DB.batch([env.DB.prepare('SELECT 1 FROM alliance_flagship LIMIT 0'), env.DB.prepare('SELECT 1 FROM alliance_flagship_rooms LIMIT 0')]); }
  catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  flagCol.add(env.DB);
  return true;
}
const flagshipLive = async (env) => flagshipOn(env) && (await flagshipReady(env));
// ¿Está aplicada la migración 0019? Sin ella nadie puede cambiar de casco y todo lo demás
// sigue igual: da igual desplegar antes o después de migrar.
const repickCol = new WeakSet();
async function repickReady(env) {
  if (repickCol.has(env.DB)) return true;
  try { await env.DB.prepare('SELECT repick FROM alliance_flagship LIMIT 0').all(); }
  catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  repickCol.add(env.DB);
  return true;
}

// La nave insignia de una alianza para la foto, o null si el fundador aún no la ha encargado.
// `rooms` trae siempre la obra y las cuatro salas, a 0 las que nadie ha tocado. `repick: true`
// solo si aún se puede cambiar de casco.
async function flagshipOf(env, allianceId) {
  const extra = (await repickReady(env)) ? ', repick' : '';
  const [ship, rooms] = await env.DB.batch([
    env.DB.prepare(`SELECT hull, name, ordered_at AS orderedAt, launched_at AS launchedAt, arrives_at AS arrivesAt, bound${extra} FROM alliance_flagship WHERE alliance_id = ?`).bind(allianceId),
    env.DB.prepare('SELECT room, lv, pot FROM alliance_flagship_rooms WHERE alliance_id = ?').bind(allianceId),
  ]);
  if (!ship.results[0]) return null;
  const { repick, ...f } = ship.results[0];
  const by = Object.fromEntries(rooms.results.map((x) => [x.room, { lv: x.lv, pot: x.pot }]));
  return { ...f, ...(repick ? { repick: true } : {}), rooms: Object.fromEntries(FLAG_ROOMS.map((k) => [k, by[k] ?? { lv: 0, pot: 0 }])) };
}

// Cuándo llega a la alianza (en `system`) una nave insignia que sale en `at` del astillero
// del Sistema Madre: lo que dura su salto (por ruta conocida, knownDays) o, si la alianza
// está saltando, lo último de las dos llegadas. null: ya está con ella.
async function flagArrival(env, allianceId, system, at) {
  const jump = await env.DB.prepare(`SELECT arrives_at AS arrivesAt FROM alliance_trips WHERE alliance_id = ? AND kind = 'trip' AND status = 'sailing' AND arrives_at > ?`).bind(allianceId, at).first();
  let own = at;
  if (system !== HOME) {
    const isKnown = (await knownReady(env)) && (await routesOf(env, allianceId)).includes(routeOf(HOME, system));
    own = at + jumpMs(isKnown ? knownDays(system) : jumpDays(HOME, system));
  }
  const arrives = Math.max(own, jump?.arrivesAt ?? 0);
  return arrives > at ? arrives : null;
}

// El nivel de la Astrometría que cuenta al zarpar en `at`: el de una nave insignia botada
// y ya con la alianza (sin hora de llegada, o ya pasada). 0 si no.
async function flagNavLv(env, allianceId, at) {
  if (!(await flagshipLive(env))) return 0;
  const r = await env.DB.prepare(
    `SELECT r.lv FROM alliance_flagship f JOIN alliance_flagship_rooms r ON r.alliance_id = f.alliance_id AND r.room = 'nav'
      WHERE f.alliance_id = ? AND f.launched_at IS NOT NULL AND (f.arrives_at IS NULL OR f.arrives_at <= ?)`
  ).bind(allianceId, at).first();
  return r?.lv || 0;
}

// La llegada de la nave insignia: si ya ha pasado su hora, el aviso del chat, una sola vez.
async function flagTick(env, allianceId, now) {
  if (!(await flagshipLive(env))) return;
  const f = await env.DB.prepare('SELECT bound FROM alliance_flagship WHERE alliance_id = ? AND arrives_at <= ?').bind(allianceId, now).first();
  if (!f) return;
  const res = await env.DB.prepare('UPDATE alliance_flagship SET arrives_at = NULL WHERE alliance_id = ? AND arrives_at <= ?').bind(allianceId, now).run();
  if (res.meta.changes) await notice(env, allianceId, 'flag_arrive', null, JSON.stringify({ s: f.bound })).run();
}

// {hull}: el fundador encarga la nave insignia, una sola vez.
async function flagOrder(request, env, user) {
  const hull = str((await readBody(request))?.hull);
  if (!FLAGSHIP_HULLS.includes(hull)) return fail('bad_hull');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (mine.founderId !== user.id) return fail('not_founder', 403);
  const res = await env.DB.prepare('INSERT INTO alliance_flagship (alliance_id, hull, ordered_at) VALUES (?, ?, ?) ON CONFLICT(alliance_id) DO NOTHING')
    .bind(mine.id, hull, Date.now()).run();
  if (!res.meta.changes) return fail('already_ordered', 409);
  await notice(env, mine.id, 'flag_order', user.id, hull).run();
  return snapshot(env, user);
}

// {room, mc}: los ¢ que pagas en tu partida para el paso siguiente de la obra ('build') o
// de una sala. Se acepta como mucho lo que falta; la respuesta es la foto con `given`, lo
// aceptado, y tu partida devuelve el resto. Las etapas van en orden, y las salas esperan a
// la botadura. Si el bote cambia a la vez por otra aportación, se vuelve a intentar.
async function flagGive(request, env, user) {
  const body = await readBody(request);
  const room = str(body?.room), mc = body?.mc;
  if (!FLAG_ROOMS.includes(room) || !(Number.isInteger(mc) && mc >= 1 && mc <= GIVE_MAX)) return fail('bad_request');
  let mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  const now = Date.now();
  // El sistema y el salto de la alianza al día: la botadura los necesita.
  if (await settle(env, mine.id, now)) mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  const f = await flagshipOf(env, mine.id);
  if (!f) return fail('no_flagship', 409);
  if (room !== 'build' && f.rooms.build.lv < FLAG_STAGES) return fail('not_launched', 409);
  await env.DB.prepare('INSERT INTO alliance_flagship_rooms (alliance_id, room) VALUES (?, ?) ON CONFLICT(alliance_id, room) DO NOTHING').bind(mine.id, room).run();
  for (let i = 0; i < FLAG_TRIES; i++) {
    const { lv, pot } = await env.DB.prepare('SELECT lv, pot FROM alliance_flagship_rooms WHERE alliance_id = ? AND room = ?').bind(mine.id, room).first();
    const cost = FLAGSHIP_COST[room][lv];
    if (cost === undefined) return fail('max_level', 409);
    const got = Math.min(mc, cost - pot), full = pot + got >= cost;
    const res = await env.DB.prepare('UPDATE alliance_flagship_rooms SET lv = ?, pot = ? WHERE alliance_id = ? AND room = ? AND lv = ? AND pot = ?')
      .bind(full ? lv + 1 : lv, full ? 0 : pot + got, mine.id, room, lv, pot).run();
    if (!res.meta.changes) continue;
    if (full) await flagStep(env, mine, room, lv + 1, now);
    return json({ ...(await overview(env, user)), given: got });
  }
  return fail('busy', 409);
}

// Un paso terminado: el aviso del chat y, con la última etapa, la botadura. La nave sale del
// Sistema Madre hacia el sistema de la alianza (`bound`) y llega cuando diga flagArrival.
async function flagStep(env, mine, room, lv, now) {
  if (room !== 'build' || lv < FLAG_STAGES) return notice(env, mine.id, 'flag_level', null, JSON.stringify({ r: room, l: lv })).run();
  const arrives = await flagArrival(env, mine.id, mine.system, now);
  await env.DB.batch([
    env.DB.prepare('UPDATE alliance_flagship SET launched_at = ?, arrives_at = ?, bound = ? WHERE alliance_id = ? AND launched_at IS NULL').bind(now, arrives, mine.system, mine.id),
    notice(env, mine.id, 'flag_launch', null, JSON.stringify({ s: mine.system, a: arrives })),
  ]);
}

// {name}: el fundador la bautiza. Vacío o null vuelve al nombre por defecto.
async function flagName(request, env, user) {
  const body = await readBody(request);
  if (body?.name !== null && typeof body?.name !== 'string') return fail('bad_request');
  const name = cleanName(body.name ?? '');
  if (name.length > FLAG_NAME_MAX) return fail('bad_name');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (mine.founderId !== user.id) return fail('not_founder', 403);
  const res = await env.DB.prepare('UPDATE alliance_flagship SET name = ? WHERE alliance_id = ?').bind(name || null, mine.id).run();
  if (!res.meta.changes) return fail('no_flagship', 409);
  await notice(env, mine.id, 'flag_name', user.id, name).run();
  return snapshot(env, user);
}

// {hull}: el fundador cambia el casco de la nave ya botada, gratis y al momento. Una sola vez, y
// solo con la migración 0019 (`repick`). Elegir el que ya tiene también gasta la elección, sin
// aviso en el chat: no ha cambiado nada. El nombre, las salas y el viaje no se tocan.
async function flagRepick(request, env, user) {
  if (!(await repickReady(env))) return fail('not_ready', 503);
  const hull = str((await readBody(request))?.hull);
  if (!FLAGSHIP_HULLS.includes(hull)) return fail('bad_hull');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  if (mine.founderId !== user.id) return fail('not_founder', 403);
  const f = await flagshipOf(env, mine.id);
  if (!f) return fail('no_flagship', 409);
  // La condición va en el UPDATE: con dos peticiones a la vez, solo vale la primera.
  const res = await env.DB.prepare('UPDATE alliance_flagship SET hull = ?, repick = 0 WHERE alliance_id = ? AND repick = 1 AND launched_at IS NOT NULL').bind(hull, mine.id).run();
  if (!res.meta.changes) return fail('no_repick', 409);
  if (hull !== f.hull) await notice(env, mine.id, 'flag_hull', user.id, hull).run();
  return snapshot(env, user);
}

/* ---------- reparar la nave de un aliado (docs/plan-impactos-tramos.md, fase 5) ---------- */

// ¿Está aplicada la migración 0013? Sin ella la foto no trae reparaciones y sus
// rutas responden 503. Una vez lista, no se vuelve a mirar.
const repairsOk = new WeakSet();
async function repairsReady(env) {
  if (repairsOk.has(env.DB)) return true;
  try {
    await env.DB.prepare('SELECT 1 FROM alliance_repairs LIMIT 0').all();
  } catch (err) {
    if (/no such (table|column)/i.test(String(err?.message))) return false;
    throw err;
  }
  repairsOk.add(env.DB);
  return true;
}
const REPAIR_MAX = 900;   // nueve módulos, de 0 a 100 cada uno
const REPAIR_ACK_MAX = 100;
// Lo que le falta a una nave según la última tarjeta que publicó: los puntos de
// estado que faltan a sus módulos construidos. Sin tarjeta, nada.
export function shipMissing(ship) {
  const s = parseShip(ship);
  if (!s?.mods || typeof s.mods !== 'object') return 0;
  return Object.values(s.mods).reduce((n, m) => n + (Array.isArray(m) && m[0] > 0 && m[1] >= 0 && m[1] < 100 ? 100 - m[1] : 0), 0);
}
const myRepairs = async (env, userId) => (await repairsReady(env))
  ? (await env.DB.prepare('SELECT id, from_name AS fromName, pts, created_at AS createdAt FROM alliance_repairs WHERE to_user = ? ORDER BY id').bind(userId).all()).results
  : [];

// {to, pts}: los puntos de estado que pagas en tu partida para la nave de otro
// miembro. Se aceptan como mucho los que le faltan según su tarjeta, menos lo
// que ya tiene pendiente; la respuesta es la foto con `repaired`, los aceptados,
// y tu partida devuelve los ¢ de lo que no se aceptó.
async function repair(request, env, user, ctx) {
  if (!(await repairsReady(env))) return fail('not_ready', 503);
  const body = await readBody(request);
  const to = str(body?.to), pts = body?.pts;
  if (!to || to === user.id || !(Number.isInteger(pts) && pts >= 1 && pts <= REPAIR_MAX)) return fail('bad_request');
  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);
  const target = await env.DB.prepare(
    `SELECT u.name, m.ship, (SELECT COALESCE(SUM(r.pts), 0) FROM alliance_repairs r WHERE r.to_user = m.user_id) AS pending
       FROM alliance_members m JOIN users u ON u.id = m.user_id
      WHERE m.user_id = ? AND m.alliance_id = ?`
  ).bind(to, mine.id).first();
  if (!target) return fail('not_member', 409);
  const got = Math.min(pts, shipMissing(target.ship) - target.pending);
  if (got < 1) return fail('nothing_to_repair', 409);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO alliance_repairs (from_user, from_name, to_user, pts, created_at) VALUES (?, ?, ?, ?, ?)').bind(user.id, user.name, to, got, now),
    notice(env, mine.id, 'repair', user.id, JSON.stringify({ to: target.name, pts: got })),
  ]);
  later(ctx, notifyAlliance(env, mine.id, user.id, { t: 'repair', body: clip(`${user.name} ha reparado tu nave: ${got} ${got === 1 ? 'punto' : 'puntos'} de estado`) }, now, to));
  return json({ ...(await overview(env, user)), repaired: got });
}

// {ids}: las reparaciones que tu partida ya ha aplicado. Solo borra las tuyas.
async function ackRepairs(request, env, user) {
  if (!(await repairsReady(env))) return fail('not_ready', 503);
  const body = await readBody(request);
  const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.filter((x) => Number.isInteger(x) && x > 0))].slice(0, REPAIR_ACK_MAX) : [];
  if (!ids.length) return fail('bad_request');
  const res = await env.DB.prepare(`DELETE FROM alliance_repairs WHERE to_user = ? AND id IN (${ids.map(() => '?').join(', ')})`).bind(user.id, ...ids).run();
  return json({ ok: true, n: res.meta.changes });
}

const RANK_MAX = 99;
const TOPIC_MAX = 40;

// Hitos del juego que el chat anuncia. 'rank' lleva el índice del rango y
// 'mission' el tema de la misión; el texto lo pone el cliente al pintarlo.
async function postEvent(request, env, user) {
  const body = await readBody(request);
  const kind = str(body?.kind);
  let text;
  if (kind === 'rank') {
    if (!(Number.isInteger(body.rank) && body.rank >= 1 && body.rank <= RANK_MAX)) return fail('bad_request');
    text = String(body.rank);
  } else if (kind === 'mission') {
    text = cleanMessage(body.topic).replace(/\n/g, ' ');
    if (!text || [...text].length > TOPIC_MAX) return fail('bad_request');
  } else return fail('bad_request');

  const mine = await membership(env, user.id);
  if (!mine) return fail('no_alliance', 409);

  // Un ascenso se anuncia una vez: desmarcar y volver a marcar una tarea puede
  // hacerte cruzar el mismo rango varias veces.
  const res = await env.DB.prepare(
    `INSERT INTO alliance_messages (alliance_id, user_id, kind, body, created_at)
     SELECT ?1, ?2, ?3, ?4, ?5
      WHERE ?3 != 'rank' OR NOT EXISTS (
        SELECT 1 FROM alliance_messages WHERE alliance_id = ?1 AND user_id = ?2 AND kind = 'rank' AND body = ?4)`
  )
    .bind(mine.id, user.id, kind, text, Date.now())
    .run();
  return json({ ok: true, posted: res.meta.changes === 1 }, 201);
}
