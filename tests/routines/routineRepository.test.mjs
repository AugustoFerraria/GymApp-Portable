import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import * as repository from '../../src/features/routines/data/routineRepository.js';
import { STORAGE_KEYS as keys } from '../../src/infrastructure/storage/storageKeys.js';
import storage, { resetStorage, failNext } from '../support/asyncStorage.mjs';

beforeEach(() => resetStorage());
const first = { id: 'r1', name: 'Pecho', exercises: [{ exerciseId: 'e1', sets: 3, reps: 10 }] };
const second = { id: 'r2', name: 'Espalda', exercises: [] };
const third = { id: 'r3', name: 'Piernas', exercises: [] };
test('un almacenamiento vacío devuelve una lista vacía', async () => {
  assert.deepEqual(await repository.getRoutines(), []);
});
test('crea, lee, edita y elimina rutinas conservando sus ejercicios', async () => {
  await repository.saveRoutine(first);
  await repository.saveRoutine(second);
  assert.deepEqual(await repository.getRoutines(), [first, second]);
  const updated = { ...first, name: 'Pecho y hombros' };
  assert.deepEqual(await repository.updateRoutine(updated), [updated, second]);
  assert.deepEqual(await repository.deleteRoutine('r2'), [updated]);
  assert.deepEqual(JSON.parse(await storage.getItem(keys.routines)), [updated]);
});
test('editar o borrar un id inexistente no elimina otras rutinas', async () => {
  await repository.saveRoutine(first);
  assert.deepEqual(await repository.updateRoutine({ id: 'missing' }), [first]);
  assert.deepEqual(await repository.deleteRoutine('missing'), [first]);
});
test('los guardados simultáneos no pierden rutinas', async () => {
  await Promise.all([repository.saveRoutine(first), repository.saveRoutine(second)]);
  assert.deepEqual(await repository.getRoutines(), [first, second]);
});
test('abrir rutinas actualiza el orden persistido sin duplicarlas', async () => {
  resetStorage({ [keys.routines]: JSON.stringify([first, second, third]) });
  assert.equal(await repository.getLastOpenedRoutineId(), null);
  await repository.markRoutineOpened(first.id);
  assert.equal(await repository.getLastOpenedRoutineId(), first.id);

  await repository.markRoutineOpened(third.id);
  assert.deepEqual(await repository.getRoutines(), [third, first, second]);

  await Promise.all([
    repository.markRoutineOpened(second.id),
    repository.markRoutineOpened(third.id),
  ]);
  assert.deepEqual(await repository.getRoutines(), [third, second, first]);
  assert.equal((await repository.getRoutines()).length, 3);
  assert.equal(await repository.getLastOpenedRoutineId(), third.id);
  assert.deepEqual(JSON.parse(await storage.getItem(keys.routines)), [third, second, first]);
});
test('propaga errores de escritura y permite un guardado posterior', async () => {
  const error = new Error('Disk unavailable');
  failNext('setItem', error);
  await assert.rejects(repository.saveRoutine(first), caught => caught === error);
  await repository.saveRoutine(second);
  assert.deepEqual(await repository.getRoutines(), [second]);
});
test('informa JSON corrupto sin sobrescribirlo; la cola se recupera', async () => {
  resetStorage({ [keys.routines]: 'broken json' });
  await assert.rejects(repository.getRoutines(), SyntaxError);
  assert.equal(await storage.getItem(keys.routines), 'broken json');
  await storage.setItem(keys.routines, '[]');
  await repository.saveRoutine(first);
  assert.deepEqual(await repository.getRoutines(), [first]);
});

test('un formato guardado inválido no llega a las pantallas ni se sobrescribe al crear una rutina', async () => {
  for (const invalid of [null, {}]) {
    const stored = JSON.stringify(invalid);
    resetStorage({ [keys.routines]: stored });
    await assert.rejects(repository.getRoutines(), TypeError);
    await assert.rejects(repository.saveRoutine(second), TypeError);
    assert.equal(await storage.getItem(keys.routines), stored);
  }
});

test('las rutinas ilegibles no impiden editar las demás ni se pierden en disco', async () => {
  const unreadable = [null, { ...first, exercises: [null] }, { ...first, name: {} }];
  resetStorage({ [keys.routines]: JSON.stringify([...unreadable, second]) });
  assert.deepEqual(await repository.getRoutines(), [second]);
  await repository.saveRoutine({ ...first, id: 'extra' });
  const updated = { ...second, name: 'Actualizada' };
  await repository.updateRoutine(updated);
  await repository.deleteRoutine('extra');
  assert.deepEqual(JSON.parse(await storage.getItem(keys.routines)), [...unreadable, updated]);
});

test('un id repetido no crea otra rutina y editar conserva campos históricos', async () => {
  const old = { ...first, category: 'Fuerza' };
  await repository.saveRoutine(old);
  await assert.rejects(repository.saveRoutine({ ...second, id: first.id }), /ya existe/);
  await repository.updateRoutine({ ...first, name: 'Nombre nuevo' });
  assert.deepEqual(await repository.getRoutines(), [{ ...old, name: 'Nombre nuevo' }]);
});

test('si falla la consulta del catálogo, editar y borrar no aplican cambios parciales', async t => {
  const stored = JSON.stringify([first, second]);
  resetStorage({ [keys.routines]: stored });
  const read = storage.getItem.bind(storage);
  t.mock.method(storage, 'getItem', async key => {
    if (key === keys.exercises) throw new Error('Catálogo no disponible');
    return read(key);
  });
  await assert.rejects(repository.updateRoutine({ ...first, name: 'Modificada' }), /Catálogo/);
  await assert.rejects(repository.deleteRoutine(second.id), /Catálogo/);
  assert.equal(await read(keys.routines), stored);
});