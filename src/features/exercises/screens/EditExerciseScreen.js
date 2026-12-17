import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import AtlasPicker from '../components/AtlasPicker';
import ExerciseForm from '../components/ExerciseForm';
import MusclePicker from '../components/MusclePicker';
import { updateExercise } from '../data/exerciseRepository';

export default function EditExerciseScreen({ route, navigation }) {
  const { exercise } = route.params;

  const [name, setName] = useState('');
  const [description, setDesc] = useState('');
  const [atlasId, setAtlasId] = useState(exercise.atlasId);
  const [override, setOverride] = useState(exercise.muscleOverride);
  const [submitting, setSubmitting] = useState(false);
  const isSubmitting = useRef(false);

  useEffect(() => {
    setName(exercise.name);
    setAtlasId(exercise.atlasId);
    setDesc(exercise.description || '');
    setOverride(exercise.muscleOverride);
  }, [exercise]);

  const onSave = async () => {
    if (!name.trim()) {
      Alert.alert('Atención', 'El nombre es obligatorio.');
      return;
    }
    if (isSubmitting.current) return;

    isSubmitting.current = true;
    setSubmitting(true);
    Keyboard.dismiss();
    const updated = {
      ...exercise,
      name: name.trim(),
      description: description.trim(),
      muscleOverride: override,
      atlasId,
    };
    try {
      await updateExercise(updated);
      if (navigation.isFocused()) navigation.goBack();
    } catch {
      if (navigation.isFocused()) Alert.alert('Error', 'No se pudo actualizar el ejercicio. Intenta nuevamente.');
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  };

  return (
    <ExerciseForm
      exerciseId={exercise.id}
      name={name}
      description={description}
      onChangeName={setName}
      onChangeDescription={setDesc}
      onSubmit={onSave}
      submitLabel="Guardar cambios"
      namePlaceholder="Nombre"
      disabled={submitting}
    >
      <AtlasPicker disabled={submitting} name={name} description={description} atlasId={atlasId} onChange={id => setAtlasId(id)} />
      <MusclePicker disabled={submitting} atlasId={atlasId} name={name} description={description} override={override} onChange={setOverride} />
    </ExerciseForm>
  );
}