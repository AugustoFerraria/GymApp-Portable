const pendingOperations = new Map();

export function enqueueStorageOperation(key, operation) {
  const previous = pendingOperations.get(key) ?? Promise.resolve();
  const result = previous.then(operation);
  const tail = result.then(
    () => undefined,
    () => undefined
  );

  pendingOperations.set(key, tail);
  tail.then(() => {
    if (pendingOperations.get(key) === tail) {
      pendingOperations.delete(key);
    }
  });

  return result;
}