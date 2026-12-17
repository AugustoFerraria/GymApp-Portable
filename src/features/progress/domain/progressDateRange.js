export const PROGRESS_PERIODS = Object.freeze([
  { value: 'all', label: 'Todos los tiempos' },
  { value: 'year', label: '1 año', months: 12 },
  { value: 'sixMonths', label: '6 meses', months: 6 },
  { value: 'twoMonths', label: '2 meses', months: 2 },
  { value: 'month', label: '1 mes', months: 1 },
  { value: 'custom', label: 'Personalizado' },
]);

export function getProgressDateRange(period, start, end, now = new Date()) {
  if (period === 'all') return null;

  let from;
  let to;
  if (period === 'custom') {
    if (!start || !end) return null;
    from = new Date(start);
    to = new Date(end);
  } else {
    const months = PROGRESS_PERIODS.find(option => option.value === period)?.months;
    if (!months) return null;
    to = new Date(now);
    from = new Date(now);
    const day = from.getDate();
    from.setDate(1);
    from.setMonth(from.getMonth() - months);
    const lastDay = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
    from.setDate(Math.min(day, lastDay));
  }

  from.setHours(0, 0, 0, 0);
  to.setHours(23, 59, 59, 999);
  return { start: from, end: to };
}

export function filterProgressByDateRange(data, range) {
  if (!range) return data;
  return data.filter(entry => {
    if (!entry?.date) return false;
    const date = new Date(entry.date);
    return date >= range.start && date <= range.end;
  });
}

function hasMetric(entry) {
  return Number.isFinite(entry?.weight) || Number.isFinite(entry?.reps);
}

export function chartMetric(data, preferReps = false) {
  const weight = data.some(entry => Number.isFinite(entry?.weight));
  const reps = data.some(entry => Number.isFinite(entry?.reps));
  return {
    metric: reps && (preferReps || !weight) ? 'reps' : 'weight',
    canToggle: weight && reps,
  };
}

export function hasProgressChartData(data, range) {
  return data.some(entry => {
    if (!hasMetric(entry)) return false;
    if (!range) return true;
    const date = new Date(entry.date);
    return entry.date != null && date >= range.start && date <= range.end;
  });
}

export function getAvailableProgressPeriods(data, now = new Date()) {
  const end = new Date(now).setHours(23, 59, 59, 999);
  let latest = -Infinity;
  let hasData = false;
  for (const entry of data) {
    if (!hasMetric(entry)) continue;
    hasData = true;
    if (entry.date == null) continue;
    const timestamp = new Date(entry.date).getTime();
    if (timestamp <= end && timestamp > latest) latest = timestamp;
  }

  return Object.fromEntries(PROGRESS_PERIODS.map(option => [
    option.value,
    option.months
      ? latest >= getProgressDateRange(option.value, null, null, now).start.getTime()
      : option.value === 'custom' || hasData,
  ]));
}

export function getExercisesWithProgressInRange(exercises, progresses, range) {
  if (!range) return exercises;
  const eligibleIds = new Set(
    filterProgressByDateRange(progresses, range).map(progress => progress.exerciseId)
  );
  return exercises.filter(exercise => eligibleIds.has(exercise.id));
}