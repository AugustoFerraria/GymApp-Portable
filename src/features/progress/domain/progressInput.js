export function parseProgressInput(weightText, repsText) {
  const weightInput = weightText.trim().replace(',', '.');
  const weight = Number(weightInput);
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(weightInput) || !Number.isFinite(weight)) {
    return { error: 'Ingresá un peso válido en kg.' };
  }

  const repsInput = repsText.trim();
  const reps = Number(repsInput);
  if (!/^\d+$/.test(repsInput) || !Number.isSafeInteger(reps)) {
    return { error: 'Ingresá un número entero de repeticiones.' };
  }

  return { weight, reps };
}
