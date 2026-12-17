import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartMetric, getAvailableProgressPeriods, getProgressDateRange, hasProgressChartData, filterProgressByDateRange } from '../../src/features/progress/domain/progressDateRange.js';
import { parseProgressInput } from '../../src/features/progress/domain/progressInput.js';
import { buildProgressPlot } from '../../src/features/progress/domain/progressPlot.js';
import { getProgress, updateProgress } from '../../src/features/progress/data/progressRepository.js';
import { resetStorage } from '../support/asyncStorage.mjs';
import { STORAGE_KEYS } from '../../src/infrastructure/storage/storageKeys.js';

const now = new Date(2026, 11, 12, 12);
const recent = { exerciseId: 'x', reps: 10, date: now.toISOString() };
const old = { exerciseId: 'x', weight: 20, date: new Date(2025, 3, 12).toISOString() };

test('una ventana de solo repeticiones permite graficar aunque exista un peso anterior', () => {
  const data = [old, recent];
  const month = getProgressDateRange('month', null, null, now);
  assert.equal(getAvailableProgressPeriods(data, now).month, true);
  assert.equal(hasProgressChartData(data, month), true);
  const visible = filterProgressByDateRange(data, month);
  const result = chartMetric(visible);
  assert.deepEqual(result, { metric: 'reps', canToggle: false });
  assert.equal(buildProgressPlot(visible, result.metric, 300, 150).points[0].value, 10);
  assert.deepEqual(chartMetric([old], true), { metric: 'weight', canToggle: false });
  assert.deepEqual(chartMetric(data), { metric: 'weight', canToggle: true });
  assert.deepEqual(chartMetric(data, true), { metric: 'reps', canToggle: true });
  assert.equal(hasProgressChartData([{ ...recent, reps: '10' }], month), false);
});

test('editar registros antiguos de una sola métrica conserva el campo ausente y la identidad', async () => {
  resetStorage({ [STORAGE_KEYS.progresses]: JSON.stringify([recent, old]) });
  const [reps, weight] = await getProgress('x');
  await updateProgress(reps, parseProgressInput('', '11', reps));
  await updateProgress(weight, parseProgressInput('20,5', '', weight));
  assert.deepEqual(await getProgress('x'), [{ ...reps, reps: 11 }, { ...weight, weight: 20.5 }]);
});

test('altas y ediciones completas siguen exigiendo ambas métricas', () => {
  for (const input of [['', '10'], ['50', ''], ['', '']]) {
    assert.ok(parseProgressInput(...input).error);
    assert.ok(parseProgressInput(...input, { weight: 50, reps: 10 }).error);
  }
  assert.ok(parseProgressInput('', '', recent).error);
  assert.ok(parseProgressInput('', '-2', recent).error);
  assert.deepEqual(parseProgressInput('0', '8', recent), { weight: 0, reps: 8 });
});
