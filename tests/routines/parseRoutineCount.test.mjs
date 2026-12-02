import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRoutineCount } from '../../src/features/routines/domain/parseRoutineCount.js';

test('las series y repeticiones aceptan enteros positivos representables', () => {
  for (const input of ['3', ' 03 ', '15']) {
    assert.equal(parseRoutineCount(input), Number(input));
  }
  for (const input of ['', '0', '-1', '1.5', '1,5', '8reps', '2e2', '9007199254740992']) {
    assert.equal(parseRoutineCount(input), null);
  }
});
