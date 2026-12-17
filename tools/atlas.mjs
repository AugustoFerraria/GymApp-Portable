import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { atlasGroups, atlasKey } from '../src/features/exercises/domain/atlas.js';
import { MUSCLES } from '../src/features/exercises/domain/muscles.js';

const source = process.argv.slice(2).find(arg => !arg.startsWith('--'));
const url = 'https://mapa-muscular-made-by-ferraria.gleamingmetal3.chatgpt.site/catalog-v1.json';
const local = new URL('../src/features/exercises/data/atlasCatalog.json', import.meta.url);
const current = JSON.parse(await readFile(local, 'utf8'));
async function download() {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('Catálogo no disponible (' + response.status + ')');
  return response.json();
}
const data = source ? JSON.parse(await readFile(source, 'utf8')) : await download();
const { revision, ...payload } = data;
assert.equal(payload.schema, 1);
assert.equal(createHash('sha256').update(JSON.stringify(payload)).digest('hex'), revision);
const ids = new Set();
const names = new Map();
for (const entry of data.entries) {
  assert.match(entry.id, /^[a-zA-Z0-9]+$/);
  assert(!ids.has(entry.id) && entry.primary.length > 0, entry.id);
  ids.add(entry.id);
  for (const label of [entry.name, ...entry.aliases]) {
    const key = atlasKey(label);
    assert(key && (!names.has(key) || names.get(key) === entry.id), label);
    names.set(key, entry.id);
  }
  const codes = [...entry.primary, ...entry.secondary];
  assert(codes.length === new Set(codes).size && codes.every(k => data.muscles[k]), entry.name);
  const groups = atlasGroups(entry);
  for (const value of [...groups.primary, ...groups.secondary]) assert(Object.hasOwn(MUSCLES, value), entry.name);
}
for (const old of current.entries) assert(ids.has(old.id), 'Falta una guía anterior. Revisar ' + old.id);
if (process.argv.includes('--sync')) {
  const temp = new URL('./atlasCatalog.' + process.pid + '.tmp', local);
  await writeFile(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
  await rename(temp, local);
} else {
  assert.equal(current.revision, revision, 'El catálogo cambió. Revisar con npm run atlas:sync');
  assert.deepEqual(current, data);
}
console.log(ids.size, 'guías ·', names.size, 'nombres ·', revision.slice(0, 12));