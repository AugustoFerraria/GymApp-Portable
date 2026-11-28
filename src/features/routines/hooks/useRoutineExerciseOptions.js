import { useCallback, useState } from 'react';
import { Alert } from '../../../shared/feedback/appAlert';
import { useFocusEffect } from '@react-navigation/native';
import { getExercises } from '../../exercises/data/exerciseRepository';

export default function useRoutineExerciseOptions() {
  const [options, setOptions] = useState([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    getExercises().then(exercises => {
      if (active) setOptions(exercises.map(({ name, id }) => ({ label: name, value: id })));
    }).catch(() => {
      if (active) Alert.alert('Error', 'No se pudo cargar el catálogo de ejercicios.');
    });
    return () => { active = false; };
  }, []));

  return options;
}
