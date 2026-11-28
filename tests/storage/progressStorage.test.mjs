import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { readProgressStorage, writeProgressStorage } from '../../src/infrastructure/storage/progressStorage.android.js';
import { STORAGE_KEYS } from '../../src/infrastructure/storage/storageKeys.js';
import storage, { calls, failNext, resetStorage } from '../support/asyncStorage.mjs';

const key = STORAGE_KEYS.progresses;
beforeEach(() => resetStorage());

test('Android puede ampliar un historial anterior y releer el JSON completo', async () => {
  const legacy = JSON.stringify([{ exerciseId: 'a', date: '2026-11-27', weight: 20 }]);
  await storage.setItem(key, legacy);
  const before = await readProgressStorage();
  assert.equal(before.json, legacy);
  // Se fuerza un corte entre las dos unidades UTF-16 de un emoji.
  const enlarged = '[' + ' '.repeat(256 * 1024 - 3) + '"💪",' + legacy + ']';
  await writeProgressStorage(enlarged, before);
  const after = await readProgressStorage();
  assert.equal(after.json, enlarged);
  assert.ok(after.parts.length > 1);
  for (const part of after.parts) assert.equal(part, Buffer.from(part).toString());

  const appended = enlarged.slice(0, -1) + ',42]';
  await writeProgressStorage(appended, after);
  assert.equal(calls.at(-1).key.length, 2); // la última parte y el índice
  const updated = await readProgressStorage();
  assert.equal(updated.json, appended);
  await writeProgressStorage(legacy, updated);
  assert.equal(await storage.getItem(key), legacy);
  assert.equal(await storage.getItem(key + '/part/0'), '');
});

test('una escritura fallida preserva el historial y una parte faltante se informa', async () => {
  const old = JSON.stringify('x'.repeat(650_000));
  await writeProgressStorage(old, await readProgressStorage());
  const snapshot = await readProgressStorage();
  failNext('multiSet');
  await assert.rejects(writeProgressStorage('[]', snapshot), /storage failure/);
  assert.equal((await readProgressStorage()).json, old);
  await storage.setItem(key + '/part/1', '');
  await assert.rejects(readProgressStorage(), /Falta una parte/);
});
