// El workflow de OpenCode debe usar el modelo gratis de opencode
// (DeepSeek V4.1 Flash Free) y dejar el modelo de OpenRouter como comentario.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const wf = readFileSync(new URL('../.github/workflows/opencode.yml', import.meta.url), 'utf8');
const lines = wf.split('\n');

test('el workflow usa el modelo gratuito opencode/deepseek-v4.1-flash-free', () => {
  assert.ok(lines.includes('          model: opencode/deepseek-v4.1-flash-free'), 'falta la línea del modelo gratuito');
});

test('el modelo de OpenRouter queda como comentario', () => {
  assert.ok(lines.some((l) => l.trim() === '# model: openrouter/nvidia/nemotron-3-ultra-550b-a55b:free'), 'falta el comentario del modelo de OpenRouter');
  assert.ok(!/^\s*model: openrouter\//.test(wf), 'el modelo de OpenRouter no debe estar activo');
});
