import { useCallback, useState } from 'react';
import { Alert } from '../../../shared/feedback/appAlert';
import { useFocusEffect } from '@react-navigation/native';
import { deleteRoutine, getRoutines, getLastOpenedRoutineId } from '../data/routineRepository';

export default function useRoutineList() {
  const [routines, setRoutines] = useState([]);
  const [lastOpenedId, setLastOpenedId] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getRoutines(), getLastOpenedRoutineId().catch(() => null)]).then(([result, id]) => {
      if (active) {
        setLastOpenedId(id);
        setRoutines(result);
        setLoadError(false);
      }
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, []));

  function confirmDeleteRoutine(routine, onDeleted) {
    Alert.alert('Eliminar rutina', `¿Eliminar la rutina «${routine.name}»?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            setRoutines(await deleteRoutine(routine.id));
            setLoadError(false);
            onDeleted?.();
          } catch {
            Alert.alert('Error', 'No se pudo eliminar la rutina. Intenta nuevamente.');
          }
        },
      },
    ]);
  }

  return { routines, lastOpenedId, confirmDeleteRoutine, loadError };
}