import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import { nameForAnimation } from '../domain/animationPicker';
import AtlasPicker from '../components/AtlasPicker';
import ExerciseForm from '../components/ExerciseForm';
import { saveExercise } from '../data/exerciseRepository';

export default function CreateExerciseScreen({ navigation }) {
  const [atlasId, setAtlasId] = useState();
  const generatedName = useRef(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmitting = useRef(false);

  const handleCrear = async () => {
    if (!nombre.trim()) {
      Alert.alert('Atención', 'El nombre es obligatorio.');
      return;
    }
    if (isSubmitting.current) return;

    isSubmitting.current = true;
    setSubmitting(true);
    Keyboard.dismiss();
    const nuevo = {
      id: Date.now().toString(),
      name: nombre.trim(),
      description: descripcion.trim(),
      atlasId,
    };
    try {
      await saveExercise(nuevo);
      if (navigation.isFocused()) navigation.goBack();
    } catch {
      if (navigation.isFocused()) Alert.alert('Error', 'No se pudo guardar el ejercicio. Intenta nuevamente.');
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  };

  return (
    <ExerciseForm
      name={nombre}
      description={descripcion}
      onChangeName={value => { generatedName.current = null; setNombre(value); }}
      onChangeDescription={setDescripcion}
      onSubmit={handleCrear}
      submitLabel="Crear ejercicio"
      namePlaceholder="Nombre del ejercicio"
      inputHeight={44}
      disabled={submitting}
    >
      <AtlasPicker disabled={submitting} name={nombre} description={descripcion} atlasId={atlasId}
        onChange={(id, entry) => {
          setAtlasId(id);
          const next = nameForAnimation(nombre, generatedName.current, entry);
          if (next !== nombre) {
            generatedName.current = next;
            setNombre(next);
          }
        }} />
    </ExerciseForm>
  );
}