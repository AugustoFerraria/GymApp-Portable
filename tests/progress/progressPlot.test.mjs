import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildProgressPlot } from '../../src/features/progress/domain/progressPlot.js';
import { parseProgressInput } from '../../src/features/progress/domain/progressInput.js';

test('el primer registro y el peso corporal de cero producen coordenadas finitas', () => {
  for (const weight of [0, 12.5, -12.5]) {
    const plot = buildProgressPlot([{ weight, failure: true }], 'weight', 280, 225);
    assert.equal(plot.points.length, 1);
    assert.equal(plot.points[0].x, 0);
    assert.equal(plot.points[0].failure, true);
    assert.ok(plot.points[0].y >= 0 && plot.points[0].y <= 225);
    assert.ok(plot.ticks.every(tick => Number.isFinite(tick.value) && Number.isFinite(tick.y)));
  }
});

test('la escala incluye cero y el peso máximo del período', () => {
  const entries = [{ weight: 60 }, { weight: 100 }, { weight: 110 }];
  const plot = buildProgressPlot(entries, 'weight', 280, 225);
  assert.deepEqual(plot.ticks.map(tick => tick.value), [110, 82.5, 55, 27.5, 0]);
  const visibleSubset = buildProgressPlot(entries.slice(0, 2), 'weight', 280, 225);
  assert.deepEqual(visibleSubset.ticks.map(tick => tick.value), [100, 75, 50, 25, 0]);
});

test('un historial de 96 series conserva cada marcador, su peso y el fallo incluso si se repiten', () => {
  const entries = Array.from({ length: 96 }, (_, i) => ({
    weight: i % 3 ? 80 : 100,
    failure: i % 8 === 4,
  }));
  const { points } = buildProgressPlot(entries, 'weight', 280, 225);
  assert.deepEqual(points.map(({ index, value, failure }) => [index, value, failure]),
    entries.map(({ weight, failure }, i) => [i, weight, failure]));
});

test('un historial extenso se dibuja con puntos acotados y conserva extremos y orden', () => {
  const data = Array.from({ length: 10000 }, () => ({ weight: 10 }));
  data[501] = { weight: 100, failure: true };
  data[520] = { weight: -5 };
  data[900] = { weight: 10, failure: true };
  const { points, count } = buildProgressPlot(data, 'weight', 280, 225);
  assert.equal(count, 10000);
  assert.equal(points[0].index, 0);
  assert.equal(points.at(-1).index, 9999);
  assert.ok(points.length <= 72);
  assert.ok(points.some(point => point.index === 900 && point.failure));
  assert.deepEqual(points.filter(point => point.index === 501 || point.index === 520).map(point => point.y), [0, 225]);
  assert.ok(points.every((point, index) => index === 0 || points[index - 1].x < point.x));
  assert.equal(data.length, 10000);
});

test('conserva métricas válidas y escala valores extremos sin enviar NaN al SVG', () => {
  const data = [null, { weight: NaN }, { weight: Infinity }, { reps: 10 }];
  assert.equal(buildProgressPlot(data, 'weight', 300, 225), null);
  assert.equal(buildProgressPlot(data, 'reps', 300, 225).points.length, 1);
  const extremes = [{ weight: -Number.MAX_VALUE }, { weight: 0 }, { weight: Number.MAX_VALUE }];
  const plot = buildProgressPlot(extremes, 'weight', 300, 225);
  assert.deepEqual(plot.points.map(point => point.y), [225, 112.5, 0]);
  assert.ok(plot.ticks.every(tick => Number.isFinite(tick.value)));
});

test('alta y edición aceptan comas decimales y rechazan cantidades truncadas o infinitas', () => {
  assert.deepEqual(parseProgressInput(' 12,5 ', '8'), { weight: 12.5, reps: 8 });
  assert.deepEqual(parseProgressInput('0', '0'), { weight: 0, reps: 0 });
  for (const [weight, reps] of [['12kg', '8'], ['', '8'], ['Infinity', '8'], ['9'.repeat(400), '5'], ['12', '8,5'], ['12', '8reps'], ['12', '-2']]) {
    assert.ok(parseProgressInput(weight, reps).error);
  }
});
