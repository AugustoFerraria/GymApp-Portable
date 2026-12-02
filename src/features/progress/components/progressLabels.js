const weightFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const dateFormats = {
  day: new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }),
  full: new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }),
  numeric: new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
};

export function formatWeight(value) {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 10000) return value.toExponential(1);
  return weightFormat.format(value);
}

export function formatProgressDate(value, format = 'day') {
  const date = new Date(value);
  if (value == null || !Number.isFinite(date.getTime())) return 'Sin fecha';
  return dateFormats[format].format(date);
}
