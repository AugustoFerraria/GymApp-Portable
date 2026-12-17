function nameKey(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

// La numeración sigue al identificador, independientemente del orden o filtro visible.
export function exerciseLabels(exercises) {
  const groups = new Map();
  for (const item of exercises) {
    const key = (item.archived ? 'archived:' : 'active:') + nameKey(item.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const labels = new Map();
  for (const items of groups.values()) {
    items.sort((a, b) => (typeof a.id + a.id).localeCompare(typeof b.id + b.id));
    items.forEach((item, index) => {
      const number = items.length > 1 ? ' · ' + (index + 1) : '';
      const status = item.archived ? ' (archivado)' : '';
      labels.set(item.id, item.name + number + status);
    });
  }
  return labels;
}

export function hasDuplicateName(exercises, name, id) {
  const key = nameKey(name);
  return !!key && exercises.some(item => item.id !== id && nameKey(item.name) === key);
}

export function historyExercises(exercises, records) {
  const used = new Set(records.map(record => record.exerciseId));
  return exercises.filter(item => !item.archived || used.has(item.id));
}
