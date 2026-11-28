import React, { useState, useLayoutEffect, useCallback, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Button,
  StyleSheet,
} from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import DraggableFlatList from 'react-native-draggable-flatlist';
import useRoutineExerciseOptions from '../hooks/useRoutineExerciseOptions';
import { parseRoutineCount } from '../domain/parseRoutineCount';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import ExercisePickerModal from '../components/ExercisePickerModal';
import RoutineExerciseEditModal from '../components/RoutineExerciseEditModal';
import RoutineExerciseRow from '../components/RoutineExerciseRow';
import { saveRoutine } from '../data/routineRepository';

export default function CreateRoutineScreen({ navigation }) {
  const { isDark } = useAppTheme();

  const [nombre, setNombre]                     = useState('');
  const [descripcion, setDescripcion]           = useState('');
  const allExercises = useRoutineExerciseOptions();
  const [seleccion, setSeleccion]               = useState(null); // id ejercicio
  const [seriesInput, setSeriesInput]           = useState('');
  const [repsInput, setRepsInput]               = useState('');
  const [routineExercises, setRoutineExercises] = useState([]);

  // Modales
  const [selectVisible, setSelectVisible] = useState(false);
  const [editVisible, setEditVisible]     = useState(false);

  // Edición de ítem
  const [editingItem, setEditingItem] = useState(null);
  const [editSeries, setEditSeries]   = useState('');
  const [editReps, setEditReps]       = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmitting = useRef(false);

  // Colores
  const bgScreen = isDark ? "#0B0F14" : "#FFFFFF";
  const cardBg = isDark ? "#131922" : "#FFFFFF";
  const labelColor = isDark ? "#E6E6E6" : "#111827";
  const borderColor = "#FFD700";
  const inputBg = isDark ? "#1A1F29" : "#FFFFFF";
  const inputColor = isDark ? "#F3F4F6" : "#111827";
  const placeholder = isDark ? "#fff" : "#666666";

  // Header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle:     { backgroundColor: '#FFD700' },
      headerTintColor: '#fff',
      headerRight: () => (
        <Icon
          name="add"
          color="#fff"
          size={28}
          style={{ marginRight: 16 }}
          onPress={() => navigation.navigate(ROUTINE_ROUTES.CREATE_EXERCISE)}
        />
      ),
    });
  }, [navigation]);

  const selectedExercise = allExercises.find(e => e.value === seleccion);
  const displayLabel = selectedExercise?.label ?? 'Selecciona ejercicio';

  const handleAddExercise = () => {
    const s = parseRoutineCount(seriesInput);
    const r = parseRoutineCount(repsInput);
    if (!selectedExercise || s === null || r === null) {
      return Alert.alert('Atención', 'Selecciona ejercicio, series y repeticiones válidas.');
    }
    if (routineExercises.some(e => e.id === seleccion)) {
      return Alert.alert('Atención', 'Ese ejercicio ya está en la rutina.');
    }
    setRoutineExercises(prev => [...prev, { id: seleccion, name: selectedExercise.label, series: s, reps: r }]);
    setSeleccion(null);
    setSeriesInput('');
    setRepsInput('');
  };

  const handleRemove = (item) =>
    setRoutineExercises(prev => prev.filter(e => e !== item));

  const openEdit = (item) => {
    setEditingItem(item);
    setEditSeries(String(item.series ?? ''));
    setEditReps(String(item.reps ?? ''));
    setEditVisible(true);
  };

  const saveEdit = () => {
    const s = parseRoutineCount(editSeries);
    const r = parseRoutineCount(editReps);
    if (s === null || r === null) {
      return Alert.alert('Atención', 'Series y repeticiones deben ser válidas.');
    }
    setRoutineExercises(prev => prev.map(x => (x.id === editingItem.id ? { ...x, series: s, reps: r } : x)));
    setEditVisible(false);
    setEditingItem(null);
  };

  const onDragEnd = useCallback(({ data }) => {
    setRoutineExercises(data);
  }, []);

  const renderRow = ({ item, drag, isActive }) => (
    <RoutineExerciseRow
      item={item}
      drag={drag}
      isActive={isActive}
      backgroundColor={cardBg}
      borderColor={borderColor}
      textColor={labelColor}
      mutedColor={placeholder}
      repetitionsLabel="repeticiones"
      onEdit={openEdit}
      onRemove={handleRemove}
    />
  );

  const handleCrear = async () => {
    if (!nombre.trim() || routineExercises.length === 0) {
      return Alert.alert('Atención', 'Falta nombre o ejercicios en la rutina.');
    }
    if (isSubmitting.current) return;

    isSubmitting.current = true;
    setSubmitting(true);
    const nueva = {
      id:          Date.now().toString(),
      name:        nombre.trim(),
      description: descripcion.trim(),
      exercises:   routineExercises,
    };
    try {
      await saveRoutine(nueva);
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'No se pudo guardar la rutina. Intenta nuevamente.');
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgScreen }]}>
      <DraggableFlatList
        data={routineExercises}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderRow}
        onDragEnd={onDragEnd}
        activationDistance={6}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={[styles.container, { backgroundColor: bgScreen }]}>
            <Text style={[styles.label, { color: labelColor }]}>Nombre de la rutina:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor, color: inputColor }]}
              placeholder="Ej. Día de pecho"
              placeholderTextColor={placeholder}
              value={nombre}
              onChangeText={setNombre}
            />

            <Text style={[styles.label, { color: labelColor }]}>Descripción (opcional):</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor, color: inputColor }]}
              placeholder="Detalles..."
              placeholderTextColor={placeholder}
              value={descripcion}
              onChangeText={setDescripcion}
            />

            <Text style={[styles.label, { color: labelColor }]}>Agregar ejercicio:</Text>

            {/* Selector mediante Modal */}
            <TouchableOpacity
              style={[styles.dropdownBtn, { backgroundColor: inputBg, borderColor }]}
              onPress={() => setSelectVisible(true)}
            >
              <Text style={{ color: seleccion ? inputColor : placeholder }}>
                {displayLabel}
              </Text>
              <Icon name="keyboard-arrow-down" color={placeholder} size={24} />
            </TouchableOpacity>

            <View style={styles.row}>
              <TextInput
                style={[styles.smallInput, { backgroundColor: inputBg, borderColor, color: inputColor }]}
                placeholder="Series"
                placeholderTextColor={placeholder}
                keyboardType="numeric"
                value={seriesInput}
                onChangeText={setSeriesInput}
              />
              <TextInput
                style={[styles.smallInput, { backgroundColor: inputBg, borderColor, color: inputColor }]}
                placeholder="Reps"
                placeholderTextColor={placeholder}
                keyboardType="numeric"
                value={repsInput}
                onChangeText={setRepsInput}
              />
            </View>

            <View style={styles.btnWrapper}>
              <Button title="＋ Agregar a la rutina" onPress={handleAddExercise} color={borderColor} />
            </View>
          </View>
        }
        ListFooterComponent={
          <View style={[styles.container, { backgroundColor: bgScreen }]}>
            <View style={styles.createBtn}>
              <Button
                title="Crear rutina"
                onPress={handleCrear}
                color={borderColor}
                disabled={submitting}
              />
            </View>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />

      <ExercisePickerModal
        visible={selectVisible}
        exercises={allExercises}
        onSelect={exerciseId => {
          setSeleccion(exerciseId);
          setSelectVisible(false);
        }}
        onClose={() => setSelectVisible(false)}
        cardBackground={cardBg}
        modalBackground={inputBg}
        borderColor={borderColor}
        textColor={labelColor}
        mutedColor={placeholder}
      />

      <RoutineExerciseEditModal
        visible={editVisible}
        exercise={editingItem}
        series={editSeries}
        repetitions={editReps}
        onSeriesChange={setEditSeries}
        onRepetitionsChange={setEditReps}
        onSave={saveEdit}
        onClose={() => setEditVisible(false)}
        backgroundColor={inputBg}
        borderColor={borderColor}
        textColor={labelColor}
        mutedColor={placeholder}
        inputColor={inputColor}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:            { flex: 1 },
  container:       { padding: 20 },
  label:           { fontSize: 16, marginBottom: 8 },
  input:           { borderWidth: 1, borderRadius: 10, padding: 8, marginBottom: 16 },
  dropdownBtn:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 12 },
  row:             { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  smallInput:      { flex: 1, borderWidth: 1, borderRadius: 10, padding: 8, marginRight: 8 },
  btnWrapper:      { marginTop: 8, marginBottom: 16 },
  createBtn:       { marginTop: 10 },
});
