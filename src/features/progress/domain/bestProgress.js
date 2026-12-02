function timestamp(date) {
  return date == null ? NaN : new Date(date).getTime();
}

export function getBestProgress(entries) {
  let best = null;
  let bestTime = -Infinity;

  for (const entry of entries) {
    if (!Number.isFinite(entry?.weight)) continue;
    const time = timestamp(entry.date);
    const recordedTime = Number.isFinite(time) ? time : -Infinity;
    if (!best || entry.weight > best.weight || (entry.weight === best.weight && recordedTime >= bestTime)) {
      best = entry;
      bestTime = recordedTime;
    }
  }

  return best;
}

function localCalendarDay(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function getCalendarDaysSince(value, today = new Date()) {
  const time = timestamp(value);
  if (!Number.isFinite(time)) return null;
  return localCalendarDay(today) - localCalendarDay(new Date(time));
}
