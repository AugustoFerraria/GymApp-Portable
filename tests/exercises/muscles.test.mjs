import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMuscles, getRoutineMuscles, toggleMuscle, MUSCLES } from '../../src/features/exercises/domain/muscles.js';
import defaults from '../../src/features/exercises/data/defaultExercises.json';
import db from '../../src/features/exercises/data/exerciseMuscles.json';
import aliases from '../../src/features/exercises/data/exerciseAliases.json';
import { getExercises, saveExercise, updateExercise } from '../../src/features/exercises/data/exerciseRepository.js';
import { resetStorage } from '../support/asyncStorage.mjs';

test('cada nombre del catálogo y del conjunto inicial tiene al menos un grupo principal', () => {
  assert.ok(db.length >= 880);
  for (const [name, primary, secondary] of db) {
    assert.ok(primary.length && [...primary, ...secondary].every(key => Object.hasOwn(MUSCLES, key)), name);
    assert.ok(getMuscles({ name }).primary.length, name);
  }
  for (const entry of defaults) assert.ok(getMuscles(entry).primary.length, entry.name);
});

test('sin guía, cada variante local conserva sus músculos principales y secundarios sin colisiones', () => {
  const seen = new Set();
  for (const { names, primary, secondary } of aliases) {
    for (const name of names) {
      assert.ok(!seen.has(name), name);
      seen.add(name);
      assert.deepEqual(getMuscles({ name, atlasId: null }), { primary, secondary }, name);
    }
  }
  assert.ok(seen.size >= 1900);
});

test('las anotaciones y el orden de las palabras conservan las variantes específicas', () => {
  for (const [name, canonical] of [
    ['Press de banca con barra agarre cerrado 4x10 (22,5 kg)', 'Press banca agarre cerrado'],
    ['Press inclinado 30° c/mancuernas 12.5kg', 'Press inclinado'],
    ['Banca press plano en smith', 'Press banca plano'],
    ['Sentadilla búlgara 3 x 10 por lado', 'Sentadilla búlgara'],
    ['Ext. de cuádriceps en máquina', 'Extensión cuádriceps'],
    ['Curl de bíceps agarre neutro (4x12)', 'Curl bíceps agarre neutro'],
    ['Abducción de cadera en polea baja', 'Abducción cadera'],
    ['Aducción de cadera en polea baja', 'Aducción cadera'],
    ['Remo en punta con barra 45 kg', 'Remo en punta con barra'],
  ]) {
    assert.ok(getMuscles({ name }).primary.length, name);
    const sorted = groups => ({ primary: groups.primary.sort(), secondary: groups.secondary.sort() });
    assert.deepEqual(sorted(getMuscles({ name })), sorted(getMuscles({ name: canonical })), name);
  }
});

test('nombres locales, abreviaturas y variantes con equipamiento conservan el movimiento', () => {
  const samples = {
    chest: ['Press banca', 'Press de pecho', 'Pecho plano', 'Bench press', 'Press plano con barra',
      ' PRESS  DE BANCA (MÁQUINA) ', 'DB bench press', 'cruce de poleas'],
    upperChest: ['press inclinado c/mancuernas'],
    triceps: ['Press de banca agarre cerrado', 'Extensión de tríceps en polea alta con soga', 'Press francés con barra Z'],
    sideDelt: ['Vuelos laterales con mancuerna', 'Remo al mentón'],
    frontDelt: ['Press militar sentado en Smith', 'OHP'],
    quads: ['Sillón de cuádriceps', 'Búlgaras con mancuernas', 'Prensa 45° unilateral'],
    hamstrings: ['Camilla de isquios', 'Peso muerto rumano con barra', 'curl femoral sentado', 'RDL'],
    lats: ['Remo con barra T', 'Dominadas con lastre', 'Jalón al pecho agarre neutro', 'Remo con mancuerna a una mano'],
    biceps: ['Curl de bíceps con barra EZ', 'Curl alternado con mancuernas', 'Curl en banco Scott'],
    glutes: ['Hip thrust en máquina', 'Patada de glúteo en polea baja'],
  };
  for (const [id, names] of Object.entries(samples)) {
    for (const name of names) assert.ok(getMuscles({ name }).primary.includes(id), name);
  }
});

test('evita adivinar ante ejercicios desconocidos y nombres ambiguos', () => {
  for (const name of ['', 'Press', 'curl', 'barra', 'mi ejercicio', 'banco', 'press banca y remo', 'trencito']) {
    assert.deepEqual(getMuscles({ name }), { primary: [], secondary: [] }, name);
  }
});

test('prioriza cambios manuales, evita duplicados y permite desactivar o restablecer la sugerencia', async () => {
  resetStorage();
  const entry = { id: 'custom', name: 'Ejercicio de hoy' };
  await saveExercise(entry);
  const primary = toggleMuscle(getMuscles(entry), 'primary', 'back');
  const changed = toggleMuscle(primary, 'secondary', 'back');
  assert.deepEqual(changed, { primary: [], secondary: ['back'] });
  await updateExercise({ ...entry, muscleOverride: primary });
  await updateExercise({ id: entry.id, name: 'Pecho plano' });
  const stored = (await getExercises()).find(e => e.id === entry.id);
  assert.deepEqual(getMuscles(stored), primary);
  assert.deepEqual(getRoutineMuscles([{ id: entry.id }, { exerciseId: entry.id }, { name: 'Press militar' }], [stored]), ['back', 'shoulders']);
  await updateExercise({ ...stored, muscleOverride: { primary: [], secondary: [] } });
  assert.deepEqual(getMuscles((await getExercises()).at(-1)).primary, []);
  await updateExercise({ ...stored, muscleOverride: null });
  assert.deepEqual(getMuscles((await getExercises()).at(-1)).primary, ['chest']);
});

test('reconoce los nombres de máquinas y variantes locales solicitados', () => {
  for (const [id, names] of Object.entries({
    quads: ['Máquina de cuádriceps', 'Maquina de cuádriceps con discos', 'Prensa', 'Sentadilla hack', 'Sentadillas'],
    hamstrings: ['Máquina de isquios'],
    chest: ['Máquina de pectoral', 'Pecho plano', 'Aperturas con mancuerna', 'Aperturas con maquina'],
    upperChest: ['Pecho inclinado', 'Pecho inclinado con barra'],
    lats: ['Maquina de pullover con discos', 'Pulldown en maquina guiada', 'Dominadas', 'Dominadas supinas', 'Dorsalera pendular', 'Jalón al pecho', 'Remo con mancuernas unilateral'],
    midBack: ['Maquina de remo sentado', 'Remo acostado en T', 'Remo con barra', 'Remo en polea'],
    glutes: ['Peso muerto', 'Hip thrust'],
    frontDelt: ['Press militar', 'Press militar maquina', 'Press militar maquina Smith'],
    triceps: ['Press francés', 'Tríceps en polea', 'Tríceps sobre cabeza'],
    brachialis: ['Curl prono con barra W', 'Curl de bíceps martillo'],
    calves: ['Gemelos en máquina'],
    abs: ['Abdominales colgado'],
    biceps: ['Curl de biceps', 'Curl de biceps alternado', 'Curl de biceps con barra', 'Curl de bíceps en polea', 'Curl de bíceps predicador'],
  })) {
    for (const name of names) assert.ok(getMuscles({ name }).primary.includes(id), name);
  }
  assert.ok(getMuscles({ name: 'Fondos en paralelas', description: 'Triceps' }).primary.includes('triceps'));
});

test('la descripción aclara la variante, sin desplazar la corrección manual', () => {
  const name = 'Máquina de pectoral';
  const fly = { name, description: 'Máquina que juntas los brazos estirados adelante' };
  assert.deepEqual(getMuscles(fly), { primary: ['chest'], secondary: ['frontDelt', 'coracobrachialis'] });
  assert.ok(getMuscles({ name, description: 'Empujo las manijas hacia adelante' }).secondary.includes('triceps'));
  const muscleOverride = { primary: ['rearDelt'], secondary: [] };
  assert.deepEqual(getMuscles({ ...fly, muscleOverride }), muscleOverride);
  assert.deepEqual(getMuscles({ name: 'Dominadas', description: 'Agarre supino' }).primary, ['lats', 'biceps']);
  assert.deepEqual(getMuscles({ name: 'Dominadas con agarre supino y lastre'.replace(' y ', ' ') }).primary, ['lats', 'biceps']);
  assert.deepEqual(getMuscles({ name: 'Dominadas', description: 'Agarre prono' }).primary, ['lats']);
});

test('las variantes conservan las diferencias de agarre, apoyo y recorrido', () => {
  const groups = name => getMuscles({ name });
  assert.deepEqual(groups('Curl prono con barra W'), { primary: ['brachioradialis', 'brachialis'], secondary: ['biceps'] });
  assert.deepEqual(groups('Curl de bíceps martillo').primary, ['brachialis', 'brachioradialis', 'biceps']);
  assert.deepEqual(groups('Máquina de pullover con discos'), { primary: ['lats'], secondary: ['teresMajor', 'chest', 'longTriceps'] });
  assert.deepEqual(groups('Remo acostado en T'), groups('Remo T acostado'));
  assert.ok(groups('Remo con barra').secondary.includes('lowerBack'));
  assert.ok(!groups('Máquina de remo sentado').secondary.includes('lowerBack'));
  assert.deepEqual(groups('Abdominales colgado').primary, ['abs', 'hipFlexors']);
  assert.deepEqual(groups('Sentadilla hack').primary, ['quads', 'glutes']);
  assert.deepEqual(groups('Sentadillas').primary, ['quads', 'glutes']);
  assert.deepEqual(groups('Gemelos sentado').primary, ['soleus']);
  assert.deepEqual(groups('Dorsalera pendular'), { primary: ['lats'], secondary: [] });
});

test('editar una región sustituye al grupo amplio y mantiene las etiquetas de rutina', () => {
  const wide = { primary: ['shoulders'], secondary: ['triceps'] };
  const precise = toggleMuscle(wide, 'secondary', 'rearDelt');
  assert.deepEqual(precise, { primary: [], secondary: ['triceps', 'rearDelt'] });
  assert.deepEqual(toggleMuscle(precise, 'primary', 'shoulders'), wide);
  assert.deepEqual(getRoutineMuscles([{ name: 'Pecho inclinado' }, { name: 'Pecho plano' }, { name: 'Remo en polea' }], []), ['chest', 'back']);
});