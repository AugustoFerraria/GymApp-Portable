import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './storageKeys';

const key = STORAGE_KEYS.progresses;
const prefix = '@gymapp/chunks/1/';
// Incluso con caracteres multibyte, cada fila entra en una ventana del cursor de Android.
const chunkSize = 256 * 1024;
const partKey = index => `${key}/part/${index}`;

export async function readProgressStorage() {
  const value = await AsyncStorage.getItem(key);
  if (!value?.startsWith(prefix)) return { json: value, parts: [] };

  const count = Number(value.slice(prefix.length));
  if (!Number.isSafeInteger(count) || count < 2) {
    throw new Error('El índice del historial es inválido.');
  }
  const parts = [];
  for (let offset = 0; offset < count; offset += 32) {
    const keys = Array.from({ length: Math.min(32, count - offset) }, (_, i) => partKey(offset + i));
    const rows = new Map(await AsyncStorage.multiGet(keys));
    for (const part of keys) {
      const chunk = rows.get(part);
      if (!chunk) throw new Error('Falta una parte del historial.');
      parts.push(chunk);
    }
  }
  return { json: parts.join(''), parts };
}

// El repositorio mantiene bloqueada la cola de progresos desde la lectura de snapshot.
export async function writeProgressStorage(json, snapshot) {
  if (json.length <= chunkSize && !snapshot.parts.length) {
    return AsyncStorage.setItem(key, json);
  }

  const changes = [];
  let count = 0;
  if (json.length > chunkSize) {
    for (let start = 0; start < json.length; count++) {
      let end = Math.min(start + chunkSize, json.length);
      const last = json.charCodeAt(end - 1);
      if (end < json.length && last >= 0xd800 && last <= 0xdbff) end--;
      const chunk = json.slice(start, end);
      if (chunk !== snapshot.parts[count]) changes.push([partKey(count), chunk]);
      start = end;
    }
  }
  // Vaciar las filas sobrantes en la misma transacción libera el contenido y permite reusarlas.
  for (let i = count; i < snapshot.parts.length; i++) changes.push([partKey(i), '']);
  changes.push([key, count ? prefix + count : json]);
  // multiSet usa una sola transacción SQLite en la implementación Android de AsyncStorage.
  await AsyncStorage.multiSet(changes);
}
