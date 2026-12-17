import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { getExercises, saveExercise, deleteExercise, reorderExercises, saveExercisesOrder } from '../../src/features/exercises/data/exerciseRepository.js';
import { exerciseLabels, hasDuplicateName, historyExercises } from '../../src/features/exercises/domain/exerciseLabels.js';
import { getMuscles, getRoutineMuscles } from '../../src/features/exercises/domain/muscles.js';
import { atlasEntry } from '../../src/features/exercises/domain/atlas.js';
import { saveRoutine, getRoutines } from '../../src/features/routines/data/routineRepository.js';
import { addProgress, getProgresses } from '../../src/features/progress/data/progressRepository.js';
import { STORAGE_KEYS as keys } from '../../src/infrastructure/storage/storageKeys.js';
import storage, { resetStorage } from '../support/asyncStorage.mjs';

const full = () => getExercises({ includeArchived: true });
const base = { id: 'x', name: 'Pecho plano' };
const progress = { date: '2026-12-12T12:00:00Z', weight: 60, reps: 8 };
beforeEach(() => resetStorage({ [keys.exercises]: '[]' }));

test('una rutina conserva la ficha archivada sin reactivar Atlas ni músculos desmarcados', async () => {
  const item = { ...base, atlasId: null, muscleOverride: { primary: [], secondary: [] } };
  await saveExercise(item);
  await saveRoutine({ id: 'r', exercises: [{ id: item.id, name: item.name, series: 3, reps: 10 }] });
  const raw = await storage.getItem(keys.routines);
  await deleteExercise(item.id);
  assert.deepEqual(await getExercises(), []);
  const archived = await full();
  assert.deepEqual(archived, [{ ...item, archived: true }]);
  assert.equal(atlasEntry(archived[0]), null);
  assert.deepEqual(getMuscles(archived[0]), item.muscleOverride);
  assert.deepEqual(getRoutineMuscles((await getRoutines())[0].exercises, archived), []);
  assert.deepEqual(historyExercises(archived, []), []);
  assert.equal(await storage.getItem(keys.routines), raw);
  assert.deepEqual(getRoutineMuscles([{ id: 'missing', name: 'Pecho plano' }], []), []);
});

test('solo progreso también conserva selección explícita, historial y nombre tras ordenar', async () => {
  const item = { ...base, atlasId: 'benchDB', muscleOverride: { primary: ['abs'], secondary: [] } };
  const other = { id: 'y', name: 'Remo' };
  await saveExercisesOrder([item, other]);
  const history = await addProgress(item.id, progress);
  const raw = await storage.getItem(keys.progresses);
  assert.deepEqual(await deleteExercise(item.id), [other]);
  assert.deepEqual(await reorderExercises(['x', 'y']), [other]);
  await saveExercisesOrder([other]);
  const all = await full();
  assert.equal(atlasEntry(all[1]).id, 'benchDB');
  assert.deepEqual(getMuscles(all[1]), item.muscleOverride);
  assert.equal(exerciseLabels(all).get('x'), 'Pecho plano (archivado)');
  assert.deepEqual(historyExercises(all, history), all);
  assert.deepEqual(await getProgresses(), history);
  assert.equal(await storage.getItem(keys.progresses), raw);
  assert.deepEqual(JSON.parse(await storage.getItem(keys.exerciseCustomOrder)), ['y']);
  await assert.rejects(saveExercise(item));
});

test('el formato exerciseId y sets sigue resolviendo la ficha automática con id cero', async () => {
  await saveExercise({ ...base, id: 0 });
  await saveRoutine({ id: 'r', exercises: [{ exerciseId: 0, sets: 4, reps: 8 }] });
  await deleteExercise(0);
  const all = await full();
  assert.equal(atlasEntry(all[0]).id, 'bench');
  const [routine] = await getRoutines();
  assert.equal(routine.exercises[0].name, base.name);
  assert.deepEqual(getRoutineMuscles(routine.exercises, all), ['chest']);
});

test('borrar sin referencias elimina la ficha, pero un fallo al comprobarlas conserva el original', async () => {
  await saveExercise(base);
  await storage.setItem(keys.progresses, 'broken');
  await assert.rejects(deleteExercise('x'));
  assert.deepEqual(await full(), [base]);
  await storage.setItem(keys.progresses, '[]');
  await deleteExercise('x');
  assert.deepEqual(await full(), []);
});

test('dos homónimos tienen etiquetas estables al ordenar sin cambiar sus nombres ni historiales', async () => {
  const items = [{ ...base, id: 0 }, { ...base, id: '0', atlasId: 'benchDB' }];
  await saveExercisesOrder(items);
  assert.equal(hasDuplicateName(items, '  PECHO   pláno  '), true);
  assert.equal(hasDuplicateName([base], base.name, base.id), false);
  const labels = exerciseLabels(items);
  assert.notEqual(labels.get(0), labels.get('0'));
  assert.deepEqual(exerciseLabels(await reorderExercises(['0', 0])), labels);
  assert.deepEqual((await getExercises()).map(item => item.name), [base.name, base.name]);
  await addProgress(0, progress);
  await addProgress('0', { ...progress, weight: 40 });
  assert.deepEqual((await getProgresses()).map(item => item.exerciseId), [0, '0']);
  await deleteExercise(0);
  assert.equal(exerciseLabels(await full()).get('0'), exerciseLabels(await getExercises()).get('0'));
});
