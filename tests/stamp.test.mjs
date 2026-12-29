import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { stamped } from '../tools/stamp.mjs';

test('sw.js conoce la versión actual de todos los archivos (si falla: npm run stamp)', async () => {
  assert.equal(await readFile(new URL('../sw.js', import.meta.url), 'utf8'), await stamped());
});
