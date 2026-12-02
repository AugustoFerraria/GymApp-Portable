import React, { useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import ExerciseForm from '../components/ExerciseForm';
import { saveExercise } from '../data/exerciseRepository';

export default function CreateExerciseScreen({ navigation }) {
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
      onChangeName={setNombre}
      onChangeDescription={setDescripcion}
      onSubmit={handleCrear}
      submitLabel="Crear ejercicio"
      namePlaceholder="Nombre del ejercicio"
      inputHeight={44}
      disabled={submitting}
    />
  );
}
