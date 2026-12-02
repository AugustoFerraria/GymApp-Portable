import storageClient from '../../infrastructure/storage/storageClient';
import { STORAGE_KEYS } from '../../infrastructure/storage/storageKeys';
import { enqueueStorageOperation } from '../../infrastructure/storage/storageMutationQueue';

export async function getThemePreference() {
  const value = await storageClient.getItem(STORAGE_KEYS.themePreference);
  return value === null ? null : value === 'true';
}

export function saveThemePreference(isDark) {
  const key = STORAGE_KEYS.themePreference;
  return enqueueStorageOperation(key, () => storageClient.setItem(key, String(Boolean(isDark))));
}
