import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import * as repository from '../../src/features/exercises/data/exerciseRepository.js';
import defaults from '../../src/features/exercises/data/defaultExercises.json';
import { SORT_MODE } from '../../src/features/exercises/constants/sortModes.js';
import { STORAGE_KEYS as keys } from '../../src/infrastructure/storage/storageKeys.js';
import storage, { calls, failNext, resetStorage } from '../support/asyncStorage.mjs';

beforeEach(() => resetStorage());
const samples = [{ id: 'a', name: 'Remo' }, { id: 'b', name: 'Curl' }];
test('siembra el catálogo inicial y guarda el orden personalizado', async () => {
  assert.deepEqual(await repository.getExercises(), defaults);
  assert.deepEqual(JSON.parse(await storage.getItem(keys.exercises)), defaults);
  assert.deepEqual(JSON.parse(await storage.getItem(keys.exerciseCustomOrder)), defaults.map(item => item.id));
});
test('no vuelve a sembrar una lista vacía guardada por el usuario', async () => {
  resetStorage({ [keys.exercises]: '[]' });
  assert.deepEqual(await repository.getExercises(), []);
});
test('un catálogo ilegible bloquea lecturas y escrituras sin reemplazar datos ni orden', async () => {
  for (const invalid of ['broken json', '{}', 'null', '', '{"version":2,"items":[{"id":"x"}]}']) {
    resetStorage({ [keys.exercises]: invalid, [keys.exerciseCustomOrder]: '["x"]' });
    await assert.rejects(repository.getExercises());
    await assert.rejects(repository.saveExercise(samples[0]));
    await assert.rejects(repository.deleteExercise('x'));
    await assert.rejects(repository.updateExercise(samples[0]));
    await assert.rejects(repository.reorderExercises([]));
    await assert.rejects(repository.saveExercisesOrder([]));
    assert.equal(await storage.getItem(keys.exercises), invalid);
    assert.equal(await storage.getItem(keys.exerciseCustomOrder), '["x"]');
    assert.ok(calls.every(call => call.operation === 'getItem'));
  }
});
test('reconcilia el orden, descarta ids eliminados e incorpora ejercicios nuevos', async () => {
  resetStorage({ [keys.exercises]: JSON.stringify(samples), [keys.exerciseCustomOrder]: '["b","deleted"]' });
  assert.deepEqual((await repository.getExercises()).map(item => item.id), ['b', 'a']);
  assert.equal(await storage.getItem(keys.exerciseCustomOrder), '["b","a"]');
});
test('un orden guardado inválido se reconstruye con el catálogo', async () => {
  for (const invalid of ['broken json', '{}']) {
    resetStorage({ [keys.exercises]: JSON.stringify(samples), [keys.exerciseCustomOrder]: invalid });
    assert.deepEqual(await repository.getExercises(), samples);
    assert.equal(await storage.getItem(keys.exerciseCustomOrder), '["a","b"]');
  }
});
test('crear, editar y borrar conserva los demás ejercicios y su orden', async () => {
  await repository.saveExercisesOrder(samples);
  await repository.saveExercise({ id: 'c', name: 'Press' });
  const changed = { id: 'b', name: 'Curl actualizado', description: 'Mancuernas' };
  assert.deepEqual(await repository.updateExercise(changed), [samples[0], changed, { id: 'c', name: 'Press' }]);
  assert.deepEqual(await repository.deleteExercise('c'), [samples[0], changed]);
  assert.equal(await storage.getItem(keys.exerciseCustomOrder), '["a","b"]');
});
test('guarda un nuevo orden y normaliza entradas que no sean arrays', async () => {
  assert.deepEqual(await repository.saveExercisesOrder([...samples].reverse()), [...samples].reverse());
  assert.deepEqual(await repository.getExercises(), [...samples].reverse());
  assert.deepEqual(await repository.saveExercisesOrder(null), []);
  assert.deepEqual(await repository.getExercises(), []);
});
test('valida y persiste todos los modos de orden', async () => {
  assert.equal(await repository.getExercisesSortMode(), SORT_MODE.CUSTOM);
  for (const mode of Object.values(SORT_MODE)) {
    assert.equal(await repository.saveExercisesSortMode(mode), mode);
    assert.equal(await repository.getExercisesSortMode(), mode);
  }
  assert.equal(await repository.saveExercisesSortMode('invalid'), SORT_MODE.CUSTOM);
  await storage.setItem(keys.exerciseSortMode, 'invalid');
  assert.equal(await repository.getExercisesSortMode(), SORT_MODE.CUSTOM);
});
test('altas simultáneas no pierden ejercicios ni ids del orden', async () => {
  await repository.saveExercisesOrder([]);
  await Promise.all(samples.map(repository.saveExercise));
  assert.deepEqual(await repository.getExercises(), samples);
  assert.equal(await storage.getItem(keys.exerciseCustomOrder), '["a","b"]');
});

test('leer un catálogo ya ordenado no escribe nada', async () => {
  await repository.saveExercisesOrder(samples);
  const before = calls.length;
  assert.deepEqual(await repository.getExercises(), samples);
  assert.ok(calls.slice(before).every(call => call.operation === 'getItem'));
});

test('un arrastre anterior a un alta, edición o baja sólo reordena ejercicios vigentes', async () => {
  await repository.saveExercisesOrder(samples);
  const renamed = { ...samples[0], name: 'Remo nuevo' };
  await repository.updateExercise(renamed);
  await repository.saveExercise({ id: 'c', name: 'Press' });
  await repository.deleteExercise('b');
  const expected = [renamed, { id: 'c', name: 'Press' }];
  assert.deepEqual(await repository.reorderExercises(['b', 'a']), expected);
  assert.deepEqual(await repository.getExercises(), expected);
});

test('un orden con ids repetidos no duplica filas; un ejercicio dañado se conserva en disco', async () => {
  const raw = [null, ...samples];
  resetStorage({ [keys.exercises]: JSON.stringify(raw), [keys.exerciseCustomOrder]: '["b","b","a"]' });
  assert.deepEqual(await repository.getExercises(), [samples[1], samples[0]]);
  await repository.saveExercise({ id: 'c', name: 'Press' });
  assert.deepEqual(JSON.parse(await storage.getItem(keys.exercises)), [...raw, { id: 'c', name: 'Press' }]);
});

test('una escritura de catálogo fallida mantiene el orden y permite reintentar el alta', async () => {
  await repository.saveExercisesOrder(samples);
  await repository.reorderExercises(['b', 'a']);
  const extra = { id: 'c', name: 'Press' };
  failNext('multiSet');
  await assert.rejects(repository.saveExercise(extra));
  assert.deepEqual(await repository.getExercises(), [samples[1], samples[0]]);
  await repository.saveExercise(extra);
  assert.deepEqual(await repository.getExercises(), [samples[1], samples[0], extra]);
});
