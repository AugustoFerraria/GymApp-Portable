import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from 'react';
import {
  Keyboard,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import DraggableFlatList from 'react-native-draggable-flatlist';
import useRoutineExerciseOptions from '../hooks/useRoutineExerciseOptions';
import { parseRoutineCount } from '../domain/parseRoutineCount';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { AppButton } from '../../../shared/components/AppButtons';
import AppSheet from '../../../shared/components/AppSheet';
import RoutineExerciseRow from '../components/RoutineExerciseRow';
import { getRoutines, updateRoutine } from '../data/routineRepository';

export default function EditRoutineScreen({ route, navigation }) {
  const { routineId } = route.params;
  const { isDark, colors } = useAppTheme();

  const [nombre, setNombre]                     = useState('');
  const [descripcion, setDescripcion]           = useState('');
  const catalog = useRoutineExerciseOptions();
  const allExercises = catalog.filter(option => !option.archived);
  const rowLabel = item => catalog.find(option => option.value === (item.exerciseId ?? item.id))?.label ?? item.name;
  const [loaded, setLoaded] = useState(false);
  const [seleccion, setSeleccion]               = useState(null);
  const [routineExercises, setRoutineExercises] = useState([]);
  const nextRowKey = useRef(0);

  const [picking, setPicking] = useState(false);
  const [editVisible, setEditVisible]     = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [editSeries, setEditSeries]   = useState('');
  const [editReps, setEditReps]       = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmitting = useRef(false);

  const bgScreen = colors.background;
  const cardBg = colors.surface;
  const labelColor = colors.text;
  const borderColor = colors.border;
  const inputBg = colors.surfaceRaised;
  const inputColor = colors.text;
  const placeholder = colors.muted;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle:     { backgroundColor: isDark ? colors.navigation : colors.primary },
      headerTintColor: colors.text,
      headerRight: () => (
        <Icon
          name="add"
          color={isDark ? colors.accent : colors.text}
          size={28}
          style={{ marginRight: 16 }}
          accessibilityRole="button" accessibilityLabel="Crear ejercicio"
          accessibilityState={{ disabled: !loaded || submitting }}
          onPress={!loaded || submitting ? undefined : () => navigation.navigate(ROUTINE_ROUTES.CREATE_EXERCISE)}
        />
      ),
    });
  }, [navigation, isDark, colors, loaded, submitting]);

  useEffect(() => {
    let isActive = true;
    setLoaded(false);

    (async () => {
      const routines = await getRoutines();
      const rt = routines.find(r => r.id === routineId);
      if (!isActive) return;

      if (!rt) {
        if (!navigation.isFocused()) return;
        Alert.alert('Error', 'Rutina no encontrada');
        navigation.goBack();
        return;
      }
      setNombre(rt.name || '');
      setDescripcion(rt.description || '');
      setRoutineExercises((rt.exercises ?? []).map(entry => ({
        key: String(nextRowKey.current++),
        exercise: entry,
      })));
      setLoaded(true);
    })().catch(() => {
      if (isActive && navigation.isFocused()) {
        Alert.alert('Error', 'No se pudo cargar la rutina.');
        navigation.goBack();
      }
    });

    return () => {
      isActive = false;
    };
  }, [navigation, routineId]);

  const selectedExercise = allExercises.find(e => e.value === seleccion);
  const openAdd = () => {
    Keyboard.dismiss();
    setEditingItem(null);
    setSeleccion(null);
    setEditSeries('');
    setEditReps('');
    setPicking(true);
    setEditVisible(true);
  };

  const handleRemove = (item) =>
    setRoutineExercises(prev => prev.filter(row => row.exercise !== item));

  const openEdit = (item) => {
    setPicking(false);
    setEditingItem(item);
    setEditSeries(String(item.series ?? item.sets ?? ''));
    setEditReps(String(item.reps ?? ''));
    setEditVisible(true);
  };

  const saveEdit = () => {
    const s = parseRoutineCount(editSeries);
    const r = parseRoutineCount(editReps);
    if (s === null || r === null) {
      return Alert.alert('Atención', 'Series y repeticiones deben ser válidas.');
    }
    if (!editingItem) {
      if (!selectedExercise) return Alert.alert('Atención', 'Seleccioná un ejercicio.');
      if (routineExercises.some(({ exercise }) => (exercise.exerciseId ?? exercise.id) === seleccion)) {
        return Alert.alert('Atención', 'Ese ejercicio ya está en la rutina.');
      }
      const row = {
        key: String(nextRowKey.current++),
        exercise: { id: seleccion, name: selectedExercise.name, series: s, reps: r },
      };
      setRoutineExercises(prev => [...prev, row]);
      setEditVisible(false);
      return;
    }
    const exercise = { ...editingItem, reps: r };
    if ('series' in exercise || !('sets' in exercise)) exercise.series = s;
    if ('sets' in exercise) exercise.sets = s;
    setRoutineExercises(prev => prev.map(row => row.exercise === editingItem ? { ...row, exercise } : row));
    setEditVisible(false);
    setEditingItem(null);
  };

  const onDragEnd = useCallback(({ data }) => {
    setRoutineExercises(data);
  }, []);

  const renderRow = ({ item, drag, isActive }) => (
    <RoutineExerciseRow
      item={item.exercise}
      disabled={submitting}
      label={rowLabel(item.exercise)}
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

  const handleSave = async () => {
    if (!nombre.trim() || routineExercises.length === 0) {
      return Alert.alert('Atención', 'Nombre y al menos un ejercicio son obligatorios.');
    }
    if (isSubmitting.current) return;

    isSubmitting.current = true;
    setSubmitting(true);
    const updated = {
      id:          routineId,
      name:        nombre.trim(),
      description: descripcion.trim(),
      exercises:   routineExercises.map(row => row.exercise),
    };
    try {
      await updateRoutine(updated);
      if (navigation.isFocused()) navigation.goBack();
    } catch {
      if (navigation.isFocused()) Alert.alert('Error', 'No se pudo actualizar la rutina. Intenta nuevamente.');
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: bgScreen }]}>
      <DraggableFlatList
        data={routineExercises}
        keyExtractor={row => row.key}
        renderItem={renderRow}
        onDragEnd={onDragEnd}
        activationDistance={6}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={[styles.container, { backgroundColor: bgScreen }]}>
            <Text style={[typography.medium, styles.label, { color: labelColor }]}>Nombre:</Text>
            <TextInput
              editable={loaded && !submitting}
              style={[styles.input, typography.body, { backgroundColor: inputBg, borderColor, color: inputColor }]}
              placeholder="Nombre"
              placeholderTextColor={placeholder}
              value={nombre}
              onChangeText={setNombre}
            />

            <Text style={[typography.medium, styles.label, { color: labelColor }]}>Descripción:</Text>
            <TextInput
              editable={loaded && !submitting}
              style={[styles.input, typography.body, { backgroundColor: inputBg, borderColor, color: inputColor }]}
              placeholder="Descripción (opcional)"
              placeholderTextColor={placeholder}
              value={descripcion}
              onChangeText={setDescripcion}
            />

            <Text style={[typography.section, { color: labelColor }]}>Ejercicios</Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <AppButton label="Agregar ejercicio" icon="plus" variant="secondary" onPress={openAdd}
              disabled={!loaded || submitting} />
            <AppButton label="Guardar cambios" icon="check" onPress={handleSave} disabled={!loaded || submitting} />
          </View>
        }
        contentContainerStyle={styles.content}
      />

      <AppSheet visible={editVisible} onDismiss={() => setEditVisible(false)}
        title={editingItem ? 'Editar ejercicio' : picking ? 'Elegir ejercicio' : 'Agregar ejercicio'}>
        {editVisible && (picking ? (
          <>
            {allExercises.map(option => (
              <Pressable key={`${typeof option.value}:${option.value}`} accessibilityRole="button"
                style={[styles.option, { borderBottomColor: borderColor }]}
                onPress={() => { setSeleccion(option.value); setPicking(false); }}>
                <Text style={[typography.medium, { color: labelColor }]}>{option.label}</Text>
              </Pressable>
            ))}
            <AppButton label="Crear ejercicio" icon="plus" variant="secondary" style={styles.create}
              onPress={() => { setEditVisible(false); navigation.navigate(ROUTINE_ROUTES.CREATE_EXERCISE); }} />
          </>
        ) : (
          <>
            {editingItem ? (
              <Text style={[typography.section, { color: labelColor }]}>{rowLabel(editingItem)}</Text>
            ) : (
              <AppButton label={selectedExercise?.label ?? 'Elegir ejercicio'} variant="secondary"
                trailingIcon="chevron-down" onPress={() => setPicking(true)} />
            )}
            <View style={styles.fields}>
              {['Series', 'Repeticiones'].map((label, i) => (
                <View key={label} style={styles.field}>
                  <Text style={[typography.meta, { color: labelColor }]}>{label}</Text>
                  <TextInput accessibilityLabel={label} placeholder={label} keyboardType="number-pad"
                    placeholderTextColor={placeholder} value={i ? editReps : editSeries}
                    onChangeText={i ? setEditReps : setEditSeries}
                    style={[styles.input, typography.body, { backgroundColor: bgScreen, borderColor, color: inputColor }]} />
                </View>
              ))}
            </View>
            <AppButton label={editingItem ? 'Guardar' : 'Agregar a la rutina'} icon="check" onPress={saveEdit} />
          </>
        ))}
      </AppSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 24 },
  container: { paddingTop: 16, paddingBottom: 5 },
  label: { marginBottom: 5 },
  input: { minWidth: 0, minHeight: 44, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 14 },
  footer: { paddingTop: 16, gap: 20 },
  option: { paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  create: { marginTop: 14 },
  fields: { flexDirection: 'row', gap: 10, marginTop: 15 },
  field: { flex: 1, minWidth: 0, gap: 5 },
});