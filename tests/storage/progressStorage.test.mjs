import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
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
  const enlarged = '[' + ' '.repeat(256 * 1024 - 3) + '"💪",' + legacy + ']';
  await writeProgressStorage(enlarged, before);
  const after = await readProgressStorage();
  assert.equal(after.json, enlarged);
  assert.ok(after.parts.length > 1);
  for (const part of after.parts) assert.equal(part, Buffer.from(part).toString());

  const appended = enlarged.slice(0, -1) + ',42]';
  await writeProgressStorage(appended, after);
  assert.equal(calls.at(-1).key.length, 2);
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

test('Android conserva las métricas de un historial grande al migrar, editar y volver a leer', async () => {
  const entries = Array.from({ length: 12000 }, (_, index) => ({
    exerciseId: String(index % 5), date: '2026-12-12T12:00:00Z',
    ...(index % 2 ? { reps: 10 } : { weight: 50 }),
  }));
  await storage.setItem(key, JSON.stringify(entries));
  const legacy = await readProgressStorage();
  assert.equal(legacy.parts.length, 0);
  entries.push({ exerciseId: '1', date: '2026-12-13T12:00:00Z', weight: 30, reps: 8 });
  await writeProgressStorage(JSON.stringify(entries), legacy);
  const fragmented = await readProgressStorage();
  assert.ok(fragmented.parts.length >= 3);
  assert.deepEqual(JSON.parse(fragmented.json), entries);
  entries[6001].reps = 11;
  await writeProgressStorage(JSON.stringify(entries), fragmented);
  assert.equal(calls.at(-1).key.length, 2);
  assert.deepEqual(JSON.parse((await readProgressStorage()).json), entries);
});
