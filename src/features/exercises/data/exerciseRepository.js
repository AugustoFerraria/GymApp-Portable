import defaultExercises from './defaultExercises.json';
import storageClient from '../../../infrastructure/storage/storageClient';
import { STORAGE_KEYS } from '../../../infrastructure/storage/storageKeys';
import { enqueueStorageOperation } from '../../../infrastructure/storage/storageMutationQueue';
import { getProgress } from '../../progress/data/progressRepository';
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

    if (isExercise(item) && !item.archived && !itemsById.has(item.id)) {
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
    const exercises = JSON.parse(json);
    if (!Array.isArray(exercises)) throw new TypeError('El catálogo guardado tiene un formato desconocido.');
    return exercises;
  }

  await storageClient.setItem(
    STORAGE_KEYS.exercises,
    JSON.stringify(defaultExercises)
  );
  return defaultExercises;
}

async function reconcileOrder(exercises) {
  const storedIds = await getCustomOrderIds();
  const ordered = reorderByIds(exercises, storedIds);
  if (storedIds?.length !== ordered.length || ordered.some((item, i) => item.id !== storedIds[i])) {
    await setCustomOrderIds(ordered.map(item => item.id));
  }
  return ordered;
}

export function getExercises({ includeArchived = false } = {}) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, async () => {
    const items = await ensureSeededExercises();
    const active = await reconcileOrder(items);
    if (!includeArchived) return active;
    return active.concat(items.filter(item => isExercise(item) && item.archived));
  });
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
    return writeCatalog(await transform(exercises), ids);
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

async function isReferenced(exerciseId) {
  // Leer la instantánea directamente evita reentrar en la cola del catálogo
  // al resolver nombres de rutinas. Las mutaciones de rutinas también la usan.
  const raw = await storageClient.getItem(STORAGE_KEYS.routines);
  const routines = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(routines)) throw new TypeError('La lista de rutinas guardada es inválida.');
  if (routines.some(routine => Array.isArray(routine?.exercises) && routine.exercises.some(entry =>
    (entry?.exerciseId ?? entry?.id) === exerciseId))) return true;
  return (await getProgress(exerciseId)).length > 0;
}

export function deleteExercise(exerciseId) {
  return changeCatalog(async exercises => {
    const index = exercises.findIndex(item => isExercise(item) && item.id === exerciseId);
    if (index < 0) return exercises;
    if (await isReferenced(exerciseId)) {
      return exercises.map((item, i) => i === index ? { ...item, archived: true } : item);
    }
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

export function reorderExercises(ids) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, async () => {
    const ordered = reorderByIds(await ensureSeededExercises(), ids);
    await setCustomOrderIds(ordered.map(item => item.id));
    return ordered;
  });
}

export function saveExercisesOrder(exercises) {
  return enqueueStorageOperation(STORAGE_KEYS.exercises, async () => {
    const current = await ensureSeededExercises();
    const items = normalizeArray(exercises);
    const ids = new Set(items.map(item => item?.id));
    const archived = current.filter(item => item?.archived && !ids.has(item.id));
    return writeCatalog([...items, ...archived], []);
  });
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