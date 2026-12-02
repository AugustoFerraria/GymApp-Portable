import { readProgressStorage, writeProgressStorage } from '../../../infrastructure/storage/progressStorage';
import { STORAGE_KEYS } from '../../../infrastructure/storage/storageKeys';
import { enqueueStorageOperation } from '../../../infrastructure/storage/storageMutationQueue';

const key = STORAGE_KEYS.progresses;
let idSequence = 0;

function isMetric(value) {
  return value == null || typeof value === 'string' || Number.isFinite(value);
}

function isReadable(entry) {
  return entry != null
    && (typeof entry.exerciseId === 'string' || Number.isFinite(entry.exerciseId))
    && (typeof entry.date === 'string' || Number.isFinite(entry.date))
    && isMetric(entry.weight) && isMetric(entry.reps);
}

// Una lectura antigua siempre genera los mismos ids. La primera escritura los persiste
// junto con el cambio solicitado, incluso si se quita o desplaza una fila.
function identifyEntries(entries) {
  let reserved;
  const seen = new Set();
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!isReadable(entry)) continue;
    if (typeof entry.entryId !== 'string' || !entry.entryId || seen.has(entry.entryId)) {
      reserved ??= new Set(entries.map(row => row?.entryId));
      let id = `legacy-${index}`;
      while (reserved.has(id)) id += '-';
      entry.entryId = id;
      reserved.add(id);
    }
    seen.add(entry.entryId);
  }
  return seen;
}

function accessProgresses(change) {
  return enqueueStorageOperation(key, async () => {
    const snapshot = await readProgressStorage();
    const json = snapshot.json;
    const entries = json === null ? [] : JSON.parse(json);
    if (!Array.isArray(entries)) throw new Error('El historial guardado no es una lista.');

    const ids = identifyEntries(entries);
    if (change?.(entries, ids)) {
      await writeProgressStorage(JSON.stringify(entries), snapshot);
    }
    // Una fila dañada queda intacta en disco sin romper las pantallas de los demás registros.
    return entries.filter(isReadable);
  });
}

export function getProgresses() {
  return accessProgresses();
}

function appendProgress(progress) {
  return accessProgresses((entries, ids) => {
    if (!isReadable(progress)) throw new Error('El registro de progreso es inválido.');
    let id = progress.entryId;
    while (typeof id !== 'string' || !id || ids.has(id)) {
      id = `p-${Date.now().toString(36)}-${(++idSequence).toString(36)}`;
    }
    entries.push({ ...progress, entryId: id });
    return true;
  });
}

export async function saveProgress(progress) {
  await appendProgress(progress);
}

export async function getProgress(exerciseId) {
  const entries = await getProgresses();
  return entries.filter(entry => entry.exerciseId === exerciseId);
}

export async function addProgress(exerciseId, entry) {
  const entries = await appendProgress({ ...entry, exerciseId });
  return entries.filter(progress => progress.exerciseId === exerciseId);
}

function findEntryIndex(entries, target) {
  if (target.entryId) {
    return entries.findIndex(entry => isReadable(entry)
      && entry.entryId === target.entryId && entry.exerciseId === target.exerciseId);
  }
  // Compatibilidad con llamadas que todavía envían un registro anterior a la migración.
  return entries.findIndex(entry => isReadable(entry)
    && entry.exerciseId === target.exerciseId && entry.date === target.date
    && (!('weight' in target) || entry.weight === target.weight)
    && (!('reps' in target) || entry.reps === target.reps)
    && (!('failure' in target) || entry.failure === target.failure));
}

export function deleteProgress(progressEntry) {
  return accessProgresses(entries => {
    const index = findEntryIndex(entries, progressEntry);
    if (index < 0) return false;
    entries.splice(index, 1);
    return true;
  });
}

export function updateProgress(progressEntry, newValues) {
  return accessProgresses(entries => {
    const index = findEntryIndex(entries, progressEntry);
    if (index < 0) return false;
    const current = entries[index];
    const updated = { ...current, ...newValues, entryId: current.entryId };
    if (!isReadable(updated)) throw new Error('El registro de progreso es inválido.');
    entries[index] = updated;
    return true;
  });
}
