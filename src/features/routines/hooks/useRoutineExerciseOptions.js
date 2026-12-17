import { useCallback, useState } from 'react';
import { Alert } from '../../../shared/feedback/appAlert';
import { useFocusEffect } from '@react-navigation/native';
import { exerciseLabels } from '../../exercises/domain/exerciseLabels';
import { getExercises } from '../../exercises/data/exerciseRepository';

export default function useRoutineExerciseOptions() {
  const [options, setOptions] = useState([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    getExercises({ includeArchived: true }).then(exercises => {
      if (!active) return;
      const labels = exerciseLabels(exercises);
      setOptions(exercises.map(({ name, id, archived }) => ({ label: labels.get(id), name, value: id, archived })));
    }).catch(() => {
      if (active) Alert.alert('Error', 'No se pudo cargar el catálogo de ejercicios.');
    });
    return () => { active = false; };
  }, []));

  return options;
}
