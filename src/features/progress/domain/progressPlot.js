// Keep both extremes in each horizontal interval, at their original positions.
// The complete history remains available to the table.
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
  // Normalize before subtracting so opposite large finite values stay finite.
  const scale = Math.max(Math.abs(min), Math.abs(max));
  const range = max / scale - min / scale;
  const toY = value => ((max / scale - value / scale) / range) * height;
  const point = index => ({
    x: width * (index / Math.max(1, entries.length - 1)),
    y: toY(entries[index][metric]),
    value: entries[index][metric],
    failure: Boolean(entries[index].failure),
    index,
  });

  const points = [point(0)];
  const bins = Math.max(1, Math.floor(width / 8));
  const binSize = Math.max(1, Math.ceil((entries.length - 2) / bins));
  for (let start = 1; start < entries.length - 1; start += binSize) {
    const end = Math.min(start + binSize, entries.length - 1);
    let low = start;
    let high = start;
    for (let index = start + 1; index < end; index++) {
      if (entries[index][metric] < entries[low][metric]) low = index;
      if (entries[index][metric] > entries[high][metric]) high = index;
    }
    points.push(point(Math.min(low, high)));
    if (low !== high) points.push(point(Math.max(low, high)));
  }
  if (entries.length > 1) points.push(point(entries.length - 1));

  const ticks = Array.from({ length: 5 }, (_, index) => {
    const fraction = index / 4;
    return { y: height * fraction, value: max * (1 - fraction) + min * fraction };
  });
  return { points, ticks, zeroY: toY(0), count: entries.length };
}
