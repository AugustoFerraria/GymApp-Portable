export function parseProgressInput(weightText, repsText, original = null) {
  const weightInput = weightText.trim().replace(',', '.');
  const repsInput = repsText.trim();
  const values = {};

  // Solo se puede omitir una métrica si ya faltaba en el registro histórico.
  if (weightInput || !original || original.weight != null) {
    const weight = Number(weightInput);
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(weightInput) || !Number.isFinite(weight)) {
      return { error: 'Ingresá un peso válido en kg.' };
    }
    values.weight = weight;
  }
  if (repsInput || !original || original.reps != null || values.weight == null) {
    const reps = Number(repsInput);
    if (!/^\d+$/.test(repsInput) || !Number.isSafeInteger(reps)) {
      return { error: 'Ingresá un número entero de repeticiones.' };
    }
    values.reps = reps;
  }
  return values;
}
