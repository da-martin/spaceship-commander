#!/usr/bin/env node
/**
 * Cifra de una vez los secretos que aún están en claro en D1: las URL de los
 * calendarios y las claves de TaskHero guardadas antes de src/lib/secrets.js.
 *
 *   SECRETS_KEY=... node scripts/seal-secrets.mjs           # base de producción
 *   SECRETS_KEY=... node scripts/seal-secrets.mjs --local   # base local
 *
 * El Worker ya los cifra al usarlos; esto es para los de cuentas que no han
 * vuelto a entrar. SECRETS_KEY tiene que ser la misma que la del Worker (la que
 * guardaste con `wrangler secret put SECRETS_KEY`): con otra, esas cuentas
 * tendrían que volver a conectar sus calendarios y TaskHero. Se puede repetir:
 * solo toca lo que no empieza por «aes1$».
 */

import { execFileSync } from 'node:child_process';
import { seal } from '../src/lib/secrets.js';

const DB = 'spaceship-commander';
const local = process.argv.includes('--local');
const target = local ? '--local' : '--remote';
const dónde = local ? 'base local' : 'PRODUCCIÓN';
const env = { SECRETS_KEY: process.env.SECRETS_KEY };

if (!env.SECRETS_KEY) {
  console.error('\n  Falta SECRETS_KEY: SECRETS_KEY=... node scripts/seal-secrets.mjs\n');
  process.exit(1);
}

// wrangler d1 execute no acepta parámetros, así que los valores se interpolan.
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

function d1(sql, read = false) {
  let out;
  try {
    out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, target, ...(read ? ['--json'] : []), '--command', sql], {
      stdio: ['inherit', 'pipe', 'pipe'],
    }).toString();
  } catch (err) {
    console.error(`\nNo se pudo hablar con la ${dónde}.\n`);
    console.error((err.stderr || err.stdout || err.message).toString().trim());
    process.exit(1);
  }
  if (!read) return null;
  return JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1)).flatMap((r) => r.results ?? []);
}

const cals = d1("SELECT id, url FROM calendars WHERE url NOT LIKE 'aes1$%';", true);
const links = d1("SELECT user_id, api_key FROM taskhero_links WHERE api_key NOT LIKE 'aes1$%';", true);

// Cada UPDATE comprueba el valor de antes: si entretanto el Worker ya lo cifró
// (o la persona lo cambió), no se pisa.
const sql = [
  ...(await Promise.all(cals.map(async (c) =>
    `UPDATE calendars SET url = ${q(await seal(env, c.url))} WHERE id = ${q(c.id)} AND url = ${q(c.url)};`))),
  ...(await Promise.all(links.map(async (l) =>
    `UPDATE taskhero_links SET api_key = ${q(await seal(env, l.api_key))} WHERE user_id = ${q(l.user_id)} AND api_key = ${q(l.api_key)};`))),
];
if (sql.length) d1(sql.join('\n'));
console.log(`\n  ${dónde}: ${cals.length} calendarios y ${links.length} claves de TaskHero cifrados.\n`);
