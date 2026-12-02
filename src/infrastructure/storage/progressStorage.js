import storage from './storageClient';
import { STORAGE_KEYS } from './storageKeys';

export async function readProgressStorage() {
  return { json: await storage.getItem(STORAGE_KEYS.progresses) };
}

export function writeProgressStorage(json) {
  return storage.setItem(STORAGE_KEYS.progresses, json);
}
