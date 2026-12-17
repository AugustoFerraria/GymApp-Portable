import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import catalog from '../../src/features/exercises/data/atlasCatalog.json';
import defaults from '../../src/features/exercises/data/defaultExercises.json';
import { atlasEntry, atlasLabels, atlasGroups, atlasUrl } from '../../src/features/exercises/domain/atlas.js';
import { getMuscles, getRoutineMuscles, MUSCLES } from '../../src/features/exercises/domain/muscles.js';
import { getExercises, updateExercise } from '../../src/features/exercises/data/exerciseRepository.js';
import storage, { calls, resetStorage } from '../support/asyncStorage.mjs';
import { STORAGE_KEYS as keys } from '../../src/infrastructure/storage/storageKeys.js';

test('cada guía y alias conserva su identidad, porciones y ambos roles', () => {
  const { revision, ...payload } = catalog;
  assert.equal(revision, createHash('sha256').update(JSON.stringify(payload)).digest('hex'));
  assert(catalog.entries.length >= 105);
  for (const entry of catalog.entries) {
    const groups = atlasGroups(entry);
    const linked = getMuscles({ name: entry.name });
    for (const role of ['primary', 'secondary']) {
      assert.deepEqual(linked[role], [...new Set(groups[role])].filter(k => role === 'primary' || !linked.primary.includes(k)), entry.name);
      assert(groups[role].every(area => MUSCLES[area]), entry.name);
      const labels = atlasLabels(entry, role);
      assert.equal(labels.length, entry[role].length);
      entry[role].forEach((id, i) => {
        assert(labels[i].startsWith(catalog.muscles[id]));
        if (entry.portions[id]) assert(labels[i].includes(entry.portions[id].label.toLowerCase()));
      });
    }
    for (const name of [entry.name, ...entry.aliases]) {
      assert.equal(atlasEntry({ name })?.id, entry.id, name);
      assert.deepEqual(getMuscles({ name }), linked, name);
      assert.equal(atlasUrl({ name }), 'https://mapa-muscular-made-by-ferraria.gleamingmetal3.chatgpt.site/#ejercicio/id/' + entry.id);
    }
  }
});

test('distingue variantes, no fuerza coincidencias y respeta la decisión manual', () => {
  for (const [name, id] of [
    ['Pullover', null], ['Pullover con mancuerna', 'pulloverDB'], ['Pull over de calistenia', 'barPullover'],
    ['Pullover en máquina', 'pullover'], ['Jalón al pecho en polea', 'latCable'], ['Remo con barra supino', 'rowSup'],
    ['Press de banca 4x8 (82,5 kg)', 'bench'], ['Press de banca en máquina', null],
    ['Dominadas', null], ['Pecho inclinado con barra', 'inclineBar'], ['Pecho inclinado', 'inclineDB'],
    ['Press cerrado inventado', null], ['Muscle up', 'muscleUp'],
  ]) assert.equal(atlasEntry({ name })?.id ?? null, id, name);
  assert.equal(atlasEntry({ name: 'Máquina de pectoral', description: 'Empujo con las manos' }).id, 'chestPress');
  assert.equal(atlasEntry({ name: 'Máquina de pectoral', description: 'Brazos estirados' }).id, 'flyMachine');
  assert.equal(atlasEntry({ name: 'Remo con barra', description: 'Agarre supino' }).id, 'rowSup');
  assert.equal(atlasEntry({ name: 'Pecho plano', description: 'Mancuernas' }).id, 'benchDB');
  assert.equal(atlasEntry({ name: 'Peso muerto', description: 'Agarre mixto' }), null);
  assert.equal(atlasEntry({ name: 'Pecho plano', description: 'En Smith' }), null);
  assert.deepEqual(defaults.filter(item => !atlasEntry(item)).map(item => item.name), []);
  for (const atlasId of [null, 'missing', 'https://example.org', '__proto__']) {
    assert.equal(atlasUrl({ name: 'Pecho plano', atlasId }), null);
  }
  assert.deepEqual(getMuscles({ name: 'Mi nombre', atlasId: 'bench' }), getMuscles({ name: 'Pecho plano' }));
  assert.deepEqual(getMuscles({ name: 'Pecho plano', muscleOverride: { primary: [], secondary: [] } }), { primary: [], secondary: [] });
});

test('los campos personales no viajan a la web y el vínculo no modifica rutinas, orden ni registros repetidos', async () => {
  const exercise = { id: 'local-x', name: 'Mi referencia', description: 'Nota personal', muscleOverride: { primary: ['abs'], secondary: [] } };
  const items = [exercise, { id: 'local-y', name: 'Pecho plano' }];
  const blocks = [{ exerciseId: exercise.id, sets: 4, reps: 10 }, { id: exercise.id, series: 2, reps: 12 }];
  const progress = { exerciseId: exercise.id, date: '2026-12-01', weight: 72.5, reps: 8 };
  const unchanged = {
    [keys.progresses]: JSON.stringify([{ ...progress, entryId: 'a' }, { ...progress, entryId: 'b' }, progress, progress]),
    [keys.routines]: JSON.stringify([{ id: 'A', exercises: blocks }, { id: 'B', exercises: [...blocks].reverse() }]),
    [keys.lastOpenedRoutine]: 'A',
    [keys.exerciseCustomOrder]: JSON.stringify(['local-y', 'local-x']),
  };
  resetStorage({ ...unchanged, [keys.exercises]: JSON.stringify(items) });
  assert.equal(atlasUrl(items[0]), null);
  getRoutineMuscles(blocks, items);
  assert.equal(calls.length, 0);
  for (const atlasId of ['bench', 'rowDB', null, undefined]) {
    await updateExercise({ ...exercise, atlasId });
    const saved = await getExercises();
    const item = saved.find(x => x.id === exercise.id);
    assert.deepEqual(item, atlasId === undefined ? exercise : { ...exercise, atlasId });
    assert.deepEqual(getRoutineMuscles(blocks, saved), ['abs']);
    assert.equal(atlasUrl(item), atlasId ? 'https://mapa-muscular-made-by-ferraria.gleamingmetal3.chatgpt.site/#ejercicio/id/' + atlasId : null);
    for (const [key, value] of Object.entries(unchanged)) assert.equal(await storage.getItem(key), value, key);
  }
});