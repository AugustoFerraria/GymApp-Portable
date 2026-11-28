import defaultExercises from './defaultExercises.json';
import storageClient from '../../../infrastructure/storage/storageClient';
import { STORAGE_KEYS } from '../../../infrastructure/storage/storageKeys';
import { enqueueStorageOperation } from '../../../infrastructure/storage/storageMutationQueue';
import { SORT_MODE } from '../constants/sortModes';

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function isExercise(item) {
  return item != null && (typeof item.id === 'string' || Number.isFinite(item.id))
    && typeof item.name === 'string'
    && (item.description == null || typeof item.description === 'string');
}

function reorderByIds(items, ids) {
  const itemsById = new Map();
  for (const item of items) {
    // Los registros ilegibles permanecen en disco y no llegan a la lista nativa.
    if (isExercise(item) && !itemsById.has(item.id)) {
      itemsById.set(item.id, item);
    }
  }
  const ordered = [];

  for (const id of normalizeArray(ids)) {
    const item = itemsById.get(id);
    if (item) {
      ordered.push(item);
      itemsById.delete(id);
    }
  }

  return ordered.concat(Array.from(itemsById.values()));
}

async function getCustomOrderIds() {
  const json = await storageClient.getItem(STORAGE_KEYS.exerciseCustomOrder);
  if (!json) return null;

  try {
    const ids = JSON.parse(json);
    return Array.isArray(ids) ? ids : null;
  } catch {
    return null;
  }
}

function setCustomOrderIds(ids) {
  return storageClient.setItem(
    STORAGE_KEYS.exerciseCustomOrder,
    JSON.stringify(ids)
  );
}

async function ensureSeededExercises() {
  const json = await storageClient.getItem(STORAGE_KEYS.exercises);
  if (json !== null) {
    try {
      const exercises = JSON.parse(json);
      if (Array.isArray(exercises)) return exercises;
    } catch {
      // Conserva el comportamiento previo: una colección inválida se reemplaza por defaults.
    }
  }

  await storageClient.setItem(
    STORAGE_KEYS.exercises,
    JSON.stringify(defaultExercises)
  );
  return defaultExercises;
}

/**
 * Devuelve siempre el orden CUSTOM persistido. Esta lectura también siembra y
 * reconcilia los datos, tal como hacía el servicio original.
 */
async function reconcileOrder(exercises) {
  const storedIds = await getCustomOrderIds();
  const ordered = reorderByIds(exercises, storedIds);
  if (storedIds?.length !== ordered.length || ordered.some((item, i) => item.id !== storedIds[i])) {
    await setCustomOrderIds(ordered.map(item => item.id));
  }
  return ordered;
}

export function getExercises() {
  return enqueueStorageOperation(
    STORAGE_KEYS.exercises,
    async () => reconcileOrder(await ensureSeededExercises())
  );
}

async function writeCatalog(exercises, ids) {
  const ordered = reorderByIds(exercises, ids);
  await storageClient.multiSet([
    [STORAGE_KEYS.exercises, JSON.stringify(exercises)],
    [STORAGE_KEYS.exerciseCustomOrder, JSON.stringify(ordered.map(item => item.id))],
  ]);
  return ordered;
}

function changeCatalog(transform) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, async () => {
    const exercises = await ensureSeededExercises();
    const ids = await getCustomOrderIds();
    return writeCatalog(transform(exercises), ids);
  });
}

export async function saveExercise(exercise) {
  await changeCatalog(exercises => {
    if (!isExercise(exercise)) throw new Error('El ejercicio es inválido.');
    if (exercises.some(item => item?.id === exercise.id)) {
      throw new Error('El identificador del ejercicio ya existe.');
    }
    return [...exercises, exercise];
  });
}

export function deleteExercise(exerciseId) {
  return changeCatalog(exercises => {
    const index = exercises.findIndex(item => isExercise(item) && item.id === exerciseId);
    return exercises.filter((_, i) => i !== index);
  });
}

export function updateExercise(updatedExercise) {
  return changeCatalog(exercises => {
    if (!isExercise(updatedExercise)) throw new Error('El ejercicio es inválido.');
    const index = exercises.findIndex(item => isExercise(item) && item.id === updatedExercise.id);
    return exercises.map((item, i) => i === index ? { ...item, ...updatedExercise } : item);
  });
}

// Un arrastre sólo cambia el orden: un listado viejo no puede reemplazar el catálogo.
export function reorderExercises(ids) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, async () => {
    const ordered = reorderByIds(await ensureSeededExercises(), ids);
    await setCustomOrderIds(ordered.map(item => item.id));
    return ordered;
  });
}

export function saveExercisesOrder(exercises) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, () => writeCatalog(normalizeArray(exercises), []));
}

export async function getExercisesSortMode() {
  const mode = await storageClient.getItem(STORAGE_KEYS.exerciseSortMode);
  const isValid = Object.values(SORT_MODE).includes(mode);
  return isValid ? mode : SORT_MODE.CUSTOM;
}

export async function saveExercisesSortMode(mode) {
  const safeMode = Object.values(SORT_MODE).includes(mode)
    ? mode
    : SORT_MODE.CUSTOM;

  await storageClient.setItem(STORAGE_KEYS.exerciseSortMode, safeMode);
  return safeMode;
}
