import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyGlucose,
  durationInMinutes,
  expectedMedicationOccurrences,
  isGlucoseValueInRange,
  sumNutrition,
  toMgDl,
} from '../src/utils/healthCalculations';

test('glucose classification handles every boundary in mg/dL', () => {
  assert.deepEqual(
    [53, 54, 69, 70, 180, 181, 250, 251].map((value) => classifyGlucose(value, 'mg/dL')),
    ['very_low', 'low', 'low', 'normal', 'normal', 'high', 'high', 'very_high']
  );
});

test('mmol/L readings normalize before classification and range validation', () => {
  assert.ok(Math.abs(toMgDl(10, 'mmol/L') - 180.182) < 0.001);
  assert.equal(classifyGlucose(10, 'mmol/L'), 'high');
  assert.equal(isGlucoseValueInRange(1.1, 'mmol/L'), false);
  assert.equal(isGlucoseValueInRange(1.2, 'mmol/L'), true);
  assert.equal(isGlucoseValueInRange(33.4, 'mmol/L'), false);
});

test('activity duration uses minutes as the aggregation unit', () => {
  assert.equal(durationInMinutes(2, 'hours'), 120);
  assert.equal(durationInMinutes(45, 'minutes'), 45);
});

test('nutrition totals are derived from food items', () => {
  assert.deepEqual(sumNutrition([
    { calories: 100, carbohydrates: 20, sugar: 3 },
    { calories: 50, carbohydrates: 5 },
  ]), { calories: 150, carbohydrates: 25, sugar: 3 });
});

test('scheduled medication occurrences exclude as-needed doses', () => {
  const start = new Date('2026-01-01T00:00:00Z');
  const end = new Date('2026-01-03T23:59:59Z');
  assert.equal(expectedMedicationOccurrences('twice_daily', ['08:00', '20:00'], start, undefined, start, end), 6);
  assert.equal(expectedMedicationOccurrences('as_needed', ['08:00'], start, undefined, start, end), 0);
});
