import storageClient from '../../../infrastructure/storage/storageClient';
import { STORAGE_KEYS } from '../../../infrastructure/storage/storageKeys';
import { enqueueStorageOperation } from '../../../infrastructure/storage/storageMutationQueue';
import { getExercises } from '../../exercises/data/exerciseRepository';

function hasId(id) {
  return (typeof id === 'string' && id !== '') || Number.isSafeInteger(id);
}

function isCountField(value) {
  return value == null || typeof value === 'number' || typeof value === 'string';
}

function isRoutine(routine) {
  return hasId(routine?.id) &&
    (routine.name == null || typeof routine.name === 'string') &&
    (routine.description == null || typeof routine.description === 'string') &&
    (routine.exercises == null || (Array.isArray(routine.exercises) && routine.exercises.every(entry =>
      hasId(entry?.exerciseId ?? entry?.id) &&
      (entry.name == null || typeof entry.name === 'string') &&
      isCountField(entry.series ?? entry.sets) && isCountField(entry.reps)
    )));
}

async function getRoutinesUnlocked() {
  const json = await storageClient.getItem(STORAGE_KEYS.routines);
  const routines = json === null ? [] : JSON.parse(json);
  if (!Array.isArray(routines)) {
    throw new TypeError('La lista de rutinas guardada es inválida.');
  }
  return routines;
}

async function resolveExerciseNames(storedRoutines) {

  const routines = storedRoutines.filter(isRoutine);
  if (!routines.some(routine => routine.exercises?.length)) return routines;

  const exercisesById = new Map((await getExercises({ includeArchived: true })).map(exercise => [exercise.id, exercise]));
  return routines.map(routine => {
    if (!Array.isArray(routine.exercises)) return routine;
    return {
      ...routine,
      exercises: routine.exercises.map(entry => {
        const exercise = exercisesById.get(entry.exerciseId ?? entry.id);
        return exercise ? { ...entry, name: exercise.name } : entry;
      }),
    };
  });
}

export async function getRoutines() {
  const routines = await enqueueStorageOperation(STORAGE_KEYS.routines, getRoutinesUnlocked);
  return resolveExerciseNames(routines);
}

export function markRoutineOpened(routineId) {
  return enqueueStorageOperation(STORAGE_KEYS.routines, async () => {
    const routines = await getRoutinesUnlocked();
    const index = routines.findIndex(routine => routine?.id === routineId && isRoutine(routine));
    if (index < 0) return;
    const writes = [[STORAGE_KEYS.lastOpenedRoutine, JSON.stringify(routineId)]];
    if (index > 0) {
      const [opened] = routines.splice(index, 1);
      routines.unshift(opened);
      writes.push([STORAGE_KEYS.routines, JSON.stringify(routines)]);
    }
    await storageClient.multiSet(writes);
  });
}

export function getLastOpenedRoutineId() {
  return enqueueStorageOperation(STORAGE_KEYS.routines, async () => {
    const raw = await storageClient.getItem(STORAGE_KEYS.lastOpenedRoutine);
    return raw ? JSON.parse(raw) : null;
  });
}

export function saveRoutine(routine) {
  return enqueueStorageOperation(STORAGE_KEYS.routines, async () => {
    const routines = await getRoutinesUnlocked();
    if (!isRoutine(routine)) throw new TypeError('La rutina es inválida.');
    if (routines.some(item => item?.id === routine.id)) throw new Error('La rutina ya existe.');
    routines.push(routine);
    await storageClient.setItem(
      STORAGE_KEYS.routines,
      JSON.stringify(routines)
    );
  });
}

export function deleteRoutine(routineId) {
  return enqueueStorageOperation(STORAGE_KEYS.routines, async () => {
    const routines = await getRoutinesUnlocked();
    const filtered = routines.filter(routine => routine?.id !== routineId || !isRoutine(routine));
    const result = await resolveExerciseNames(filtered);

    if (filtered.length !== routines.length) {
      await storageClient.setItem(STORAGE_KEYS.routines, JSON.stringify(filtered));
    }
    return result;
  });
}

export function updateRoutine(updatedRoutine) {
  return enqueueStorageOperation(STORAGE_KEYS.routines, async () => {
    const routines = await getRoutinesUnlocked();
    const index = routines.findIndex(routine => routine?.id === updatedRoutine.id && isRoutine(routine));
    if (index === -1) return resolveExerciseNames(routines);
    const draft = { ...routines[index], ...updatedRoutine };
    if (!isRoutine(draft)) throw new TypeError('La rutina es inválida.');
    routines[index] = draft;
    const result = await resolveExerciseNames(routines);

    await storageClient.setItem(
      STORAGE_KEYS.routines,
      JSON.stringify(routines)
    );
    return result;
  });
}