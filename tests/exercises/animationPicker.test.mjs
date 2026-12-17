import test from 'node:test';
import assert from 'node:assert/strict';
import { animationOptions, animationDescription, nameForAnimation } from '../../src/features/exercises/domain/animationPicker.js';
import { atlasEntries, atlasEntry, atlasUrl } from '../../src/features/exercises/domain/atlas.js';
import { saveExercise, getExercises } from '../../src/features/exercises/data/exerciseRepository.js';
import { resetStorage } from '../support/asyncStorage.mjs';

test('el selector local encuentra cada animación por nombre, equipo y músculo principal', () => {
  const all = animationOptions('');
  assert.equal(all.length, atlasEntries.length);
  for (const { entry, equipment, muscles } of all) {
    for (const query of [entry.name, entry.gear, muscles]) {
      assert.ok(animationOptions(query).some(option => option.entry.id === entry.id), query);
    }
    assert.equal(animationDescription(entry), equipment + ' · ' + muscles);
  }
  assert.deepEqual(animationOptions('ejercicio que no existe'), []);
  const back = animationOptions('dorsal ancho polea').map(option => option.entry.id);
  assert(back.includes('latCable') && back.includes('rowCable'));
  assert.equal(animationOptions('TRICEPS cuerda')[0].entry.id, 'pushdown');
  assert.deepEqual(animationOptions('pullover', 'barPullover').map(x => x.entry.id),
    ['barPullover', 'pullover', 'pulloverDB', 'straightPulldown']);
});

test('elegir y cambiar de animación solo actualiza el nombre generado', () => {
  const first = atlasEntry({ atlasId: 'bench' });
  const second = atlasEntry({ atlasId: 'rowBar' });
  assert.equal(nameForAnimation(' ', null, first), first.name);
  assert.equal(nameForAnimation(first.name, first.name, second), second.name);
  assert.equal(nameForAnimation('Mi remo', null, first), 'Mi remo');
  assert.equal(nameForAnimation(first.name, null, second), first.name);
  assert.equal(nameForAnimation(first.name, first.name, undefined), first.name);
});

test('crear con animación, sin animación o en automático conserva la elección al volver a leer', async () => {
  resetStorage();
  for (const [id, name, atlasId, expected] of [
    ['custom-1', 'Remo de la rutina A', 'rowCable', 'rowCable'],
    ['custom-2', 'Pecho plano', null, null],
    ['custom-3', 'Pecho plano', undefined, 'bench'],
  ]) {
    await saveExercise({ id, name, atlasId, description: 'Una nota local' });
    const item = (await getExercises()).find(x => x.id === id);
    assert.equal(item.name, name);
    assert.equal(item.atlasId, atlasId);
    assert.equal(atlasEntry(item)?.id ?? null, expected);
    if (!expected) assert.equal(atlasUrl(item), null);
  }
});