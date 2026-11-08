import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'vite';

test('Vite builds the React entry point without Supabase credentials', async () => {
  const result = await build({ build: { write: false }, logLevel: 'silent' });
  assert.ok(result.output.some((file) => file.fileName === 'index.html'));
  assert.ok(result.output.some((file) => file.fileName.endsWith('.js')));
});
