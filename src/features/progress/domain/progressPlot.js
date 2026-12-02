// Al agrupar, mantener los extremos y una serie al fallo en sus posiciones originales.
// La tabla conserva el historial completo.
export function buildProgressPlot(data, metric, width, height) {
  const entries = data.filter(entry => Number.isFinite(entry?.[metric]));
  if (!entries.length || width <= 0 || height <= 0) return null;

  let min = 0;
  let max = 0;
  for (const entry of entries) {
    min = Math.min(min, entry[metric]);
    max = Math.max(max, entry[metric]);
  }
  if (max === min) max = 1;
  // Sólo hace falta reescalar si la resta de extremos finitos desborda.
  const scale = Number.isFinite(max - min) ? 1 : 2;
  const range = max / scale - min / scale;
  const toY = value => ((max / scale - value / scale) / range) * height;
  const point = index => ({
    x: width * (index / entries.length),
    y: toY(entries[index][metric]),
    value: entries[index][metric],
    failure: Boolean(entries[index].failure),
    index,
  });

  const points = [point(0)];
  const bins = Math.max(1, Math.floor(width / 8));
  // Los historiales habituales conservan cada serie, incluso con pesos repetidos.
  const showEveryEntry = entries.length <= Math.max(100, Math.floor(width / 2));
  const binSize = showEveryEntry ? 1 : Math.ceil((entries.length - 2) / bins);
  for (let start = 1; start < entries.length - 1; start += binSize) {
    const end = Math.min(start + binSize, entries.length - 1);
    let low = start;
    let high = start;
    let failureIndex = -1;
    for (let index = start; index < end; index++) {
      if (entries[index][metric] < entries[low][metric]) low = index;
      if (entries[index][metric] > entries[high][metric]) high = index;
      if (entries[index].failure) failureIndex = index;
    }
    const indices = new Set([low, high]);
    if (failureIndex >= 0) indices.add(failureIndex);
    for (const index of [...indices].sort((a, b) => a - b)) points.push(point(index));
  }
  if (entries.length > 1) points.push(point(entries.length - 1));

  const ticks = Array.from({ length: 5 }, (_, index) => {
    const fraction = index / 4;
    return { y: height * fraction, value: max * (1 - fraction) + min * fraction };
  });
  return { points, ticks, count: entries.length };
}
