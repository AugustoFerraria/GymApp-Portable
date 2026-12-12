function timestamp(date) {
  return date == null ? NaN : new Date(date).getTime();
}

export function getBestProgress(entries, metric = 'weight') {
  let best = null;
  let bestTime = -Infinity;

  for (const entry of entries) {
    if (!Number.isFinite(entry?.[metric])) continue;
    const time = timestamp(entry.date);
    const recordedTime = Number.isFinite(time) ? time : -Infinity;
    if (!best || entry[metric] > best[metric] || (entry[metric] === best[metric] && recordedTime >= bestTime)) {
      best = entry;
      bestTime = recordedTime;
    }
  }

  return best;
}

export function getPersonalRecord(history) {
  const latest = history.at(-1);
  if (!Number.isFinite(latest?.weight)) return null;
  const previous = getBestProgress(history.slice(0, -1));
  if (!previous || latest.weight <= previous.weight) return null;
  return { id: latest.entryId, weight: latest.weight, difference: latest.weight - previous.weight };
}

function localCalendarDay(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function getCalendarDaysSince(value, today = new Date()) {
  const time = timestamp(value);
  if (!Number.isFinite(time)) return null;
  return localCalendarDay(today) - localCalendarDay(new Date(time));
}