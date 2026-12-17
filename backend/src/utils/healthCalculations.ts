export const MMOL_TO_MG_DL = 18.0182;

export type GlucoseUnit = 'mg/dL' | 'mmol/L';
export type GlucoseStatus = 'very_low' | 'low' | 'normal' | 'high' | 'very_high';

export const toMgDl = (value: number, unit: GlucoseUnit): number =>
  unit === 'mmol/L' ? value * MMOL_TO_MG_DL : value;

// Project thresholds currently encoded by the original implementation. The SRS
// does not define clinical boundaries; see BACKEND_COMPLIANCE.md for that open issue.
export const classifyGlucose = (value: number, unit: GlucoseUnit): GlucoseStatus => {
  const mgDl = toMgDl(value, unit);
  if (mgDl < 54) return 'very_low';
  if (mgDl < 70) return 'low';
  if (mgDl <= 180) return 'normal';
  if (mgDl <= 250) return 'high';
  return 'very_high';
};

export const isGlucoseValueInRange = (value: number, unit: GlucoseUnit): boolean => {
  if (!Number.isFinite(value)) return false;
  const mgDl = toMgDl(value, unit);
  return mgDl >= 20 && mgDl <= 600;
};

export const durationInMinutes = (duration: number, unit: 'minutes' | 'hours'): number =>
  unit === 'hours' ? duration * 60 : duration;

export const sumNutrition = (items: Array<{
  calories?: number;
  carbohydrates?: number;
  sugar?: number;
}>): { calories: number; carbohydrates: number; sugar: number } => items.reduce<{ calories: number; carbohydrates: number; sugar: number }>(
  (total, item) => ({
    calories: total.calories + (item.calories ?? 0),
    carbohydrates: total.carbohydrates + (item.carbohydrates ?? 0),
    sugar: total.sugar + (item.sugar ?? 0),
  }),
  { calories: 0, carbohydrates: 0, sugar: 0 }
);

export const expectedMedicationOccurrences = (
  frequency: string,
  intakeTimes: string[],
  medicationStart: Date,
  medicationEnd: Date | undefined,
  rangeStart: Date,
  rangeEnd: Date
): number => {
  if (frequency === 'as_needed' || rangeEnd < rangeStart) return 0;
  const start = new Date(Math.max(medicationStart.getTime(), rangeStart.getTime()));
  const end = new Date(Math.min(medicationEnd?.getTime() ?? rangeEnd.getTime(), rangeEnd.getTime()));
  if (end < start) return 0;
  // UTC is the only deterministic boundary until per-user time zones are stored.
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);
  const days = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (frequency === 'weekly') return Math.ceil(days / 7) * Math.max(1, intakeTimes.length);
  return days * intakeTimes.length;
};
