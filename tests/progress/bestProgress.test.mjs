import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBestProgress, getCalendarDaysSince } from '../../src/features/progress/domain/bestProgress.js';

test('el mejor registro es el mayor peso y un empate usa la fecha más reciente', () => {
  const firstBest = { entryId: 'old', weight: 100, date: '2026-10-09T15:00:00.000Z' };
  const recentBest = { entryId: 'recent', weight: 100, date: '2026-11-25T15:00:00.000Z' };
  const lower = { entryId: 'lower', weight: 60, date: '2026-12-01T15:00:00.000Z' };
  const undated = { entryId: 'undated', weight: 100 };
  assert.equal(getBestProgress([recentBest, firstBest, lower, undated]), recentBest);
});

test('el mejor registro acepta cero y pesos negativos y omite valores que no se pueden graficar', () => {
  const zero = { weight: 0 };
  const negative = { weight: -12.5 };
  assert.equal(getBestProgress([negative, { weight: Infinity }, null, zero]), zero);
  assert.equal(getBestProgress([negative]), negative);
  assert.equal(getBestProgress([{ weight: '60' }, { weight: null }, null]), null);
});

test('la antigüedad cuenta días del calendario local y contempla fechas ausentes', () => {
  const today = new Date(2026, 11, 2, 0, 10);
  assert.equal(getCalendarDaysSince(new Date(2026, 11, 2), today), 0);
  assert.equal(getCalendarDaysSince(new Date(2026, 11, 1, 23, 50), today), 1);
  assert.equal(getCalendarDaysSince(new Date(2026, 10, 25), today), 7);
  assert.equal(getCalendarDaysSince(new Date(2026, 11, 3), today), -1);
  assert.equal(getCalendarDaysSince(null, today), null);
  assert.equal(getCalendarDaysSince('sin fecha', today), null);
});
