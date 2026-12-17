import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Switch, Text, TextInput, Vibration, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { getExercises, getExercisesSortMode } from '../../exercises/data/exerciseRepository';
import { exerciseLabels, historyExercises } from '../../exercises/domain/exerciseLabels';
import { SORT_MODE } from '../../exercises/constants/sortModes';
import { sortExercises } from '../../exercises/domain/sortExercises';
import AtlasButton from '../../exercises/components/AtlasButton';
import MuscleMap from '../../exercises/components/MuscleMap';
import { getMuscles } from '../../exercises/domain/muscles';
import { AppButton, AppIconButton } from '../../../shared/components/AppButtons';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import AppSheet from '../../../shared/components/AppSheet';
import { PROGRESS_ROUTES } from '../../../shared/navigation/routeNames';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import DateRangeModal from '../components/DateRangeModal';
import ProgressChart from '../components/ProgressChart';
import ProgressTable from '../components/ProgressTable';
import ProgressPeriodSelector from '../components/ProgressPeriodSelector';
import {
  filterProgressByDateRange, getProgressDateRange, getExercisesWithProgressInRange,
  getAvailableProgressPeriods, hasProgressChartData,
} from '../domain/progressDateRange';
import { parseProgressInput } from '../domain/progressInput';
import { getPersonalRecord } from '../domain/bestProgress';
import RecordCelebration, { preloadTrophy } from '../components/RecordCelebration';
import { addProgress, getProgresses } from '../data/progressRepository';

function formatDate(date) {
  return date ? new Date(date).toLocaleDateString('es-AR') : '–/–/–';
}

export default function ProgressScreen() {
  const navigation = useNavigation();
  const { isDark, colors } = useAppTheme();

  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [toFailure, setToFailure] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordError, setRecordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const isSubmitting = useRef(false);
  const pendingChartEntry = useRef(null);
  const [celebration, setCelebration] = useState(null);
  useEffect(preloadTrophy, []);
  const clearCelebration = useCallback(() => setCelebration(null), []);
  const transition = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();

  const [allExercises, setAllExercises] = useState([]);
  const [allProgresses, setAllProgresses] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState('');
  const [loadError, setLoadError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const refreshRequestId = useRef(0);

  const [headerDateRange, setHeaderDateRange] = useState(null);
  const isFilterActive = headerDateRange !== null;
  const [filterStart, setFilterStart] = useState(null);
  const [filterEnd, setFilterEnd] = useState(null);
  const [period, setPeriod] = useState('all');

  const [isRangeModalOpen, setIsRangeModalOpen] = useState(false);
  const [rangeTarget, setRangeTarget] = useState('chart');
  const [rangeError, setRangeError] = useState('');
  const [tempStart, setTempStart] = useState(null);
  const [tempEnd, setTempEnd] = useState(null);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const refresh = useCallback(async () => {
    const requestId = ++refreshRequestId.current;
    try {
      const [mode, customOrdered] = await Promise.all([getExercisesSortMode(), getExercises({ includeArchived: true })]);
      const progresses = await getProgresses();
      if (requestId !== refreshRequestId.current) return;

      const exercises = mode === SORT_MODE.CUSTOM ? customOrdered : sortExercises(customOrdered, mode);
      setAllExercises(exercises);
      setAllProgresses(progresses);
      setLoadError('');
    } catch {
      if (requestId === refreshRequestId.current) setLoadError('No se pudieron cargar los datos de progreso.');
    }
  }, []);

  useFocusEffect(useCallback(() => {
    refresh();
    return () => {
      refreshRequestId.current += 1;
      clearCelebration();
    };
  }, [refresh, clearCelebration]));

  function chooseExercise(id) {
    setDropdownOpen(false);
    setNotice('');
    if (id === selectedExercise) return;
    setWeight('');
    setReps('');
    setToFailure(false);
    clearCelebration();
    setSelectedExercise(id);
    if (!reduced) {
      transition.setValue(0);
      Animated.timing(transition, {
        toValue: 1, duration: 320, useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  }

  const labels = useMemo(() => exerciseLabels(allExercises), [allExercises]);
  const dropdownExercises = useMemo(
    () => getExercisesWithProgressInRange(historyExercises(allExercises, allProgresses), allProgresses, headerDateRange),
    [allExercises, allProgresses, headerDateRange]
  );
  const selectedItem = dropdownExercises.find(exercise => exercise.id === selectedExercise);
  const muscles = useMemo(() => getMuscles(selectedItem), [selectedItem]);
  const data = useMemo(
    () => selectedItem ? allProgresses.filter(entry => entry.exerciseId === selectedExercise) : [],
    [allProgresses, selectedExercise, selectedItem]
  );
  const today = new Date().setHours(0, 0, 0, 0);
  const dateRange = useMemo(
    () => headerDateRange ?? getProgressDateRange(period, filterStart, filterEnd, today),
    [headerDateRange, period, filterStart, filterEnd, today]
  );
  useEffect(() => {
    if (selectedExercise !== '' && !selectedItem) {
      setSelectedExercise('');
      setDropdownOpen(false);
    }
    if (!headerDateRange && period !== 'all') {
      if (!hasProgressChartData(data, dateRange)) setPeriod('all');
    }
  }, [selectedExercise, selectedItem, headerDateRange, period, dateRange, data]);

  const dataAsc = useMemo(
    () => [...filterProgressByDateRange(data, dateRange)].sort((a, b) => new Date(a.date) - new Date(b.date)),
    [data, dateRange]
  );
  const dataDesc = useMemo(() => [...dataAsc].reverse(), [dataAsc]);
  const availablePeriods = useMemo(() => getAvailableProgressPeriods(data, today), [data, today]);

  function openRecord() {
    clearCelebration();
    setNotice('');
    if (!selectedItem) {
      setDropdownOpen(true);
      return;
    }
    setRecordError('');
    setRecordOpen(true);
  }

  async function handleAdd() {
    if (isSubmitting.current || selectedItem?.archived) return;
    if (!selectedItem) {
      setRecordError('Debes seleccionar un ejercicio.');
      return;
    }
    const parsed = parseProgressInput(weight, reps);
    if (parsed.error) {
      setRecordError(parsed.error);
      return;
    }

    isSubmitting.current = true;
    setSubmitting(true);
    const entry = { date: new Date().toISOString(), ...parsed, failure: toFailure };
    try {
      const updatedHistory = await addProgress(selectedExercise, entry);
      refreshRequestId.current += 1;
      pendingChartEntry.current = updatedHistory.at(-1)?.entryId;
      setAllProgresses(current => [...current.filter(progress => progress.exerciseId !== selectedExercise), ...updatedHistory]);
      setWeight('');
      setReps('');
      setToFailure(false);
      setRecordError('');
      setRecordOpen(false);
      if (!filterProgressByDateRange([entry], dateRange).length) {
        setNotice('Registro guardado fuera del período mostrado.');
      }
      const record = getPersonalRecord(updatedHistory);
      if (record && navigation.isFocused()) {
        setCelebration(record);
        if (Platform.OS !== 'web') Vibration.vibrate(45);
      } else if (Platform.OS === 'android') Vibration.vibrate(18);
    } catch {
      setRecordError('No se pudo guardar el progreso. Intenta nuevamente.');
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  }

  const openRangeModal = useCallback((target = 'chart') => {
    setRangeError('');
    setRangeTarget(target);
    setDropdownOpen(false);
    const start = target === 'header' ? headerDateRange?.start : filterStart;
    const end = target === 'header' ? headerDateRange?.end : filterEnd;
    setTempStart(start ?? new Date());
    setTempEnd(end ?? new Date());
    setShowStartPicker(false);
    setShowEndPicker(false);
    setIsRangeModalOpen(true);
  }, [headerDateRange, filterStart, filterEnd]);

  const closeRangeModal = useCallback(() => {
    setRangeError('');
    setIsRangeModalOpen(false);
    setShowStartPicker(false);
    setShowEndPicker(false);
  }, []);

  const applyRange = useCallback(() => {
    setRangeError('');
    if (!tempStart || !tempEnd) {
      setRangeError('Seleccioná fecha desde y hasta.');
      return;
    }
    const s = new Date(tempStart);
    const e = new Date(tempEnd);
    s.setHours(0, 0, 0, 0);
    e.setHours(0, 0, 0, 0);
    if (e < s) {
      setRangeError("La fecha 'hasta' no puede ser anterior a 'desde'.");
      return;
    }

    const nextRange = getProgressDateRange('custom', s, e);
    if (rangeTarget === 'header') {
      setHeaderDateRange(nextRange);
    } else {
      if (!hasProgressChartData(data, nextRange)) {
        setRangeError('No hay registros para este ejercicio en el período elegido.');
        return;
      }
      setFilterStart(s);
      setFilterEnd(e);
      setPeriod('custom');
    }
    setNotice('');
    Vibration.vibrate([0, 35, 60, 35]);
    closeRangeModal();
  }, [tempStart, tempEnd, rangeTarget, data, closeRangeModal]);

  function onPressCalendar() {
    if (isFilterActive) {
      setHeaderDateRange(null);
      setNotice('');
      Vibration.vibrate([0, 25]);
    } else {
      openRangeModal('header');
    }
  }

  function selectPeriod(nextPeriod) {
    if (availablePeriods[nextPeriod] === false) return;
    if (nextPeriod === 'custom') {
      openRangeModal();
      return;
    }
    setPeriod(nextPeriod);
    setNotice('');
    Vibration.vibrate([0, 25]);
  }

  const displayLabel = labels.get(selectedItem?.id) ?? (isFilterActive && !dropdownExercises.length ? 'Sin ejercicios en rango' : 'Selecciona ejercicio');
  const rangeLabel = dateRange ? `${formatDate(dateRange.start)} – ${formatDate(dateRange.end)}` : null;
  const inputStyle = [typography.body, styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppScreenHeader
        title="Progreso"
        titleStyle={styles.title}
        action={<AppButton label="Registro" icon="plus" accessibilityLabel="Agregar registro" disabled={!dropdownExercises.length || !!selectedItem?.archived} onPress={openRecord} />}
        toolbar={(
          <>
            <AppIconButton label="Gestionar progreso" icon="pencil-outline" onPress={() => navigation.navigate(PROGRESS_ROUTES.MANAGE)} />
            <AppIconButton
              label={isFilterActive ? 'Quitar filtro de ejercicios por fecha' : 'Filtrar ejercicios por fecha'}
              icon={isFilterActive ? 'calendar-remove-outline' : 'calendar-range'}
              active={isFilterActive}
              onPress={onPressCalendar}
            />
          </>
        )}
      />

      <Animated.View style={[styles.screen, {
        opacity: transition,
        transform: [{ translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [7, 0] }) }],
      }]}>
        <ProgressTable data={dataDesc} contentContainerStyle={styles.content} header={(
          <>
            {isFilterActive && (
              <View style={[styles.filter, { backgroundColor: colors.surfaceRaised }]}>
                <Icon name="calendar-range" color={colors.muted} size={16} accessible={false} />
                <Text style={[typography.meta, styles.wrap, { color: colors.text }]}>{rangeLabel}</Text>
              </View>
            )}
            <Text style={[typography.meta, styles.exerciseLabel, { color: colors.muted }]}>Ejercicio</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={displayLabel}
                accessibilityHint="Elegir ejercicio para ver su progreso"
                accessibilityState={{ expanded: dropdownOpen, disabled: !dropdownExercises.length }}
                disabled={!dropdownExercises.length}
                onPress={() => setDropdownOpen(true)}
                style={({ pressed }) => [styles.select, { flex: 1, backgroundColor: pressed ? colors.surfaceRaised : colors.surface, borderColor: colors.border }]}
              >
                <Text style={[typography.medium, styles.wrap, { color: selectedItem ? colors.text : colors.muted }]}>{displayLabel}</Text>
                <Icon name="chevron-down" size={20} color={colors.muted} accessible={false} />
              </Pressable>
              <AtlasButton compact exercise={selectedItem} />
            </View>
            {(loadError || notice) && (
              <Text accessibilityLiveRegion="polite" style={[typography.meta, styles.notice, { color: loadError ? colors.danger : colors.text }]}>{loadError || notice}</Text>
            )}

            <ProgressChart
              key={typeof selectedExercise + selectedExercise}
              pendingEntry={pendingChartEntry}
              animationKey={`${isFilterActive ? 'header' : period}-${rangeLabel ?? 'all'}`}
              data={dataAsc}
              emptyMessage={selectedItem ? 'Todavía no hay registros en este período.' : 'Elegí un ejercicio para ver su progreso.'}
              periodSelector={!isFilterActive && (
                <ProgressPeriodSelector period={period} availablePeriods={availablePeriods} onSelect={selectPeriod} rangeLabel={rangeLabel} />
              )}
            />
          </>
        )} footer={muscles.primary.length || muscles.secondary.length ? (
          <>
            <Text accessibilityRole="header" style={[typography.section, styles.muscleHeading, { color: colors.text }]}>
              Músculos trabajados
            </Text>
            <MuscleMap groups={muscles} exercise={selectedItem} />
          </>
        ) : null} />
      </Animated.View>
      {celebration && <RecordCelebration key={celebration.id} record={celebration} onFinish={clearCelebration} />}

      <AppSheet visible={dropdownOpen} title="Elegir ejercicio" onDismiss={() => setDropdownOpen(false)}>
        {dropdownOpen && dropdownExercises.map(exercise => {
          const selected = exercise.id === selectedExercise;
          return (
            <Pressable
              key={`${typeof exercise.id}:${exercise.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => chooseExercise(exercise.id)}
              style={({ pressed }) => [styles.exerciseOption, { borderBottomColor: colors.border, backgroundColor: pressed ? colors.surfaceRaised : 'transparent' }]}
            >
              <Text style={[typography.medium, styles.wrap, { color: selected ? colors.accent : colors.text }]}>{labels.get(exercise.id)}</Text>
              {selected && <Icon name="check" size={20} color={colors.accent} accessible={false} />}
            </Pressable>
          );
        })}
      </AppSheet>

      <AppSheet visible={recordOpen} title="Agregar registro" onDismiss={() => setRecordOpen(false)} dismissible={!submitting}>
        <Text style={[typography.medium, styles.recordExercise, { color: colors.muted }]}>{displayLabel}</Text>
        <View style={styles.formRow}>
          <View style={styles.field}>
            <Text style={[typography.meta, { color: colors.text }]}>Peso (kg)</Text>
            <TextInput accessibilityLabel="Peso (kg)" style={inputStyle} keyboardType="numeric" editable={!submitting}
              placeholder="0,0" placeholderTextColor={colors.muted} value={weight} onChangeText={setWeight} />
          </View>
          <View style={styles.field}>
            <Text style={[typography.meta, { color: colors.text }]}>Repeticiones</Text>
            <TextInput accessibilityLabel="Repeticiones" style={inputStyle} keyboardType="number-pad" editable={!submitting}
              placeholder="0" placeholderTextColor={colors.muted} value={reps} onChangeText={setReps} />
          </View>
        </View>
        <View style={styles.switchRow}>
          <Text style={[typography.medium, styles.wrap, { color: colors.text }]}>Llegó al fallo</Text>
          <Switch accessibilityLabel="Llegó al fallo" disabled={submitting} value={toFailure} onValueChange={setToFailure}
            trackColor={{ false: colors.border, true: colors.failure }} thumbColor={toFailure ? colors.background : colors.muted} />
        </View>
        {recordError ? <Text accessibilityLiveRegion="polite" style={[typography.meta, styles.recordError, { color: colors.danger }]}>{recordError}</Text> : null}
        <AppButton label={submitting ? 'Guardando…' : 'Guardar registro'} icon="check" disabled={submitting} onPress={handleAdd} />
      </AppSheet>

      <DateRangeModal
        errorMessage={rangeError}
        helpText={rangeTarget === 'header' ? 'Elegí un “desde” y “hasta”. Solo aparecerán los ejercicios con registros en ese intervalo, y su gráfico e historial se limitarán a esas fechas.' : undefined}
        visible={isRangeModalOpen}
        onDismiss={closeRangeModal}
        isDark={isDark}
        labelColor={colors.text}
        borderColor={colors.border}
        inputBg={colors.surfaceRaised}
        tempStart={tempStart}
        tempEnd={tempEnd}
        showStartPicker={showStartPicker}
        showEndPicker={showEndPicker}
        formatDate={formatDate}
        onOpenStartPicker={() => setShowStartPicker(true)}
        onOpenEndPicker={() => setShowEndPicker(true)}
        onStartPickerChange={(event, selected) => {
          if (Platform.OS !== 'ios') setShowStartPicker(false);
          if (event?.type === 'set' && selected) {
            setTempStart(selected);
            setRangeError('');
          }
        }}
        onEndPickerChange={(event, selected) => {
          if (Platform.OS !== 'ios') setShowEndPicker(false);
          if (event?.type === 'set' && selected) {
            setTempEnd(selected);
            setRangeError('');
          }
        }}
        onCancel={closeRangeModal}
        onApply={applyRange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 42, lineHeight: 51 },
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 18 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 10, padding: 9, marginBottom: 11 },
  exerciseLabel: { marginBottom: 4 },
  muscleHeading: { marginTop: 19, marginBottom: 8 },
  select: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 46, gap: 9, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 11, borderWidth: 1 },
  wrap: { flexShrink: 1 },
  notice: { marginTop: 9 },
  exerciseOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 48, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth },
  recordExercise: { marginBottom: 13 },
  formRow: { flexDirection: 'row', gap: 10 },
  field: { flex: 1, gap: 5 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 11, paddingVertical: 8, paddingHorizontal: 12 },
  switchRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginVertical: 8 },
  recordError: { marginBottom: 9 },
});