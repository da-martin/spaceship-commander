// P5: cambiar un hábito de libre a diario (o al revés) debe devolver las ¢ de
// los días que ya tienen marcas, al desmarcar esos días.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tapFree, checkHabit, revokeHabitMarks } from '../public/js/core/rewards.js';
import { fresh } from './helpers.js';

test('revokeHabitMarks devuelve las ¢ de un hábito libre y limpia sus marcas', () => {
  const s = fresh();
  const h = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: ['Health'], log: {} };
  s.habits.push(h);
  tapFree(h, '2026-11-14');
  assert.equal(s.wallet.mc, 4);   // 1 toque = 4 ¢ (2 por toque × 2 puntos)
  revokeHabitMarks(h);
  assert.equal(s.wallet.mc, 0);  // la ¢ del toque se devolvió
  assert.ok(Object.values(h.log).every(n => n === 0));   // ningún día con marcas
  assert.equal(h.g?.['2026-11-14'], undefined);
});

test('revokeHabitMarks devuelve las ¢ de un hábito de comprobación', () => {
  const s = fresh();
  const h = { id: 'd', title: 'Meditar', type: 'daily', diff: 'normal', areas: [], log: {} };
  s.habits.push(h);
  h.log['2026-11-14'] = 1;
  checkHabit(h, '2026-11-14');
  assert.equal(s.wallet.mc, 5);   // el día marcado paga 5 ¢
  revokeHabitMarks(h);
  assert.equal(s.wallet.mc, 0);  // las ¢ del día se devolvieron
  assert.equal(h.log['2026-11-14'], 0);
  assert.equal(h.g?.['2026-11-14'], undefined);
});

test('el modal llama a revokeHabitMarks al cambiar entre libre y de comprobación', async () => {
  const src = await readFile(new URL('../public/js/ui/modal.js', import.meta.url), 'utf8');
  assert.ok(src.includes("import { revokeHabitMarks } from '../core/rewards.js'"), 'import de revokeHabitMarks');
  assert.ok(src.includes("if((h.type==='free')!==(type==='free')) revokeHabitMarks(h);"), 'llamada al cambiar de tipo');
});
