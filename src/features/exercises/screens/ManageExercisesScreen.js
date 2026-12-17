import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback, useLayoutEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Vibration,
} from 'react-native';
import DraggableFlatList, { ScaleDecorator } from 'react-native-draggable-flatlist';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialIcons as Icon } from '@expo/vector-icons';

import { Portal, Modal, RadioButton, Button } from 'react-native-paper';

import {
  getExercises,
  deleteExercise,
  reorderExercises,
  getExercisesSortMode,
  saveExercisesSortMode,
} from '../data/exerciseRepository';
import { SORT_MODE } from '../constants/sortModes';
import { exerciseLabels } from '../domain/exerciseLabels';
import { sortExercises } from '../domain/sortExercises';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { Alert } from '../../../shared/feedback/appAlert';

export default function ManageExercisesScreen() {
  const navigation = useNavigation();
  const { isDark, colors } = useAppTheme();
  const [exercises, setExercises] = useState([]);
  const labels = useMemo(() => exerciseLabels(exercises), [exercises]);
  const [sortMode, setSortMode] = useState(SORT_MODE.CUSTOM);

  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [pendingMode, setPendingMode] = useState(SORT_MODE.CUSTOM);

  const vibrateConfirm = useCallback(() => {
    Vibration.vibrate([0, 35, 60, 35]);
  }, []);

  const refreshExercises = useCallback(async () => {
    try {
      const [mode, customOrdered] = await Promise.all([getExercisesSortMode(), getExercises()]);
      if (navigation.isFocused()) {
        setSortMode(mode);
        setExercises(sortExercises(customOrdered, mode));
      }
    } catch {
      if (navigation.isFocused()) Alert.alert('Error', 'No se pudieron cargar los ejercicios.');
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      refreshExercises();
    }, [refreshExercises])
  );

  const isDragEnabled = sortMode === SORT_MODE.CUSTOM && !isSortModalOpen;

  const openSortModal = useCallback(() => {
    setPendingMode(sortMode);
    setIsSortModalOpen(true);
  }, [sortMode]);

  const closeSortModal = useCallback(() => {
    setIsSortModalOpen(false);
  }, []);

  const applyPendingMode = useCallback(async () => {
    try {
      const customOrdered = await getExercises();
      await saveExercisesSortMode(pendingMode);
      setSortMode(pendingMode);
      setExercises(sortExercises(customOrdered, pendingMode));
      vibrateConfirm();
      closeSortModal();
    } catch {
      Alert.alert('Error', 'No se pudo aplicar el orden de los ejercicios.');
    }
  }, [pendingMode, closeSortModal, vibrateConfirm]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ marginRight: 12, alignItems: 'center' }}>
            <Icon
              name="sort"
              color={colors.text}
              size={26}
              style={{ opacity: isSortModalOpen ? 0.5 : 1 }}
              onPress={isSortModalOpen ? undefined : openSortModal}
            />
            <Text style={[typography.meta, { color: isDark ? colors.muted : colors.text, marginTop: 2 }]}>
              {sortMode === SORT_MODE.CUSTOM ? 'Custom' : sortMode === SORT_MODE.AZ ? 'A–Z' : 'Z–A'}
            </Text>
          </View>

          <Icon
            name="add"
            color={isDark ? colors.accent : colors.text}
            size={28}
            style={{ marginRight: 16 }}
            onPress={() => navigation.navigate(ROUTINE_ROUTES.CREATE_EXERCISE)}
          />
        </View>
      ),
      headerStyle: { backgroundColor: isDark ? colors.navigation : colors.primary },
      headerTintColor: colors.text,
    });
  }, [navigation, isDark, colors, openSortModal, isSortModalOpen, sortMode]);

  const handleDragEnd = useCallback(
    async ({ data }) => {

      if (sortMode !== SORT_MODE.CUSTOM) return;

      setExercises(data);

      try {
        const ordered = await reorderExercises(data.map(item => item.id));
        setExercises(ordered);
      } catch {
        Alert.alert('Error', 'No se pudo guardar el orden de los ejercicios.');
        await refreshExercises();
      }
    },
    [sortMode, refreshExercises]
  );

  const handleDelete = useCallback(
    (item) => {
      Alert.alert('Eliminar ejercicio', 'Se quitará del catálogo. Si tiene rutinas o progresos, su ficha quedará archivada para conservarlos.', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: async () => {
            try {
              const remaining = await deleteExercise(item.id);
              setExercises(sortExercises(remaining, sortMode));
            } catch {
              Alert.alert('Error', 'No se pudo eliminar el ejercicio.');
            }
          },
        },
      ]);
    },
    [sortMode]
  );

  const renderItem = useCallback(
    ({ item, drag, isActive }) => {
      const cardBg = colors.surface;
      const cardActiveBg = colors.surfaceRaised;
      const textColor = colors.text;
      const descColor = colors.muted;

      return (
        <ScaleDecorator>
          <View style={[styles.card, { backgroundColor: isActive ? cardActiveBg : cardBg }]}>
            <TouchableOpacity
              onPressIn={isDragEnabled ? drag : undefined}
              style={[styles.dragHandle, { opacity: isDragEnabled ? 1 : 0.25 }]}
              disabled={!isDragEnabled}
            >
              <Icon name="drag-handle" color={colors.muted} size={24} />
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Ver detalle de ${labels.get(item.id)}`}
              disabled={isActive}
              onPress={() => navigation.navigate(ROUTINE_ROUTES.EXERCISE_DETAIL, { exercise: item })}
              style={styles.cardContent}
            >
              <Text style={[typography.section, styles.name, { color: textColor }]}>{labels.get(item.id)}</Text>
              {item.description ? (
                <Text style={[typography.body, styles.desc, { color: descColor }]}>{item.description}</Text>
              ) : null}
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                accessibilityLabel={`Editar ${labels.get(item.id)}`}
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate(ROUTINE_ROUTES.EDIT_EXERCISE, { exercise: item })
                }
                style={styles.iconSpacing}
              >
                <Icon name="edit" size={28} color={colors.accent} />
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Eliminar ${labels.get(item.id)}`} onPress={() => handleDelete(item)}>
                <Icon name="delete" size={28} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        </ScaleDecorator>
      );
    },
    [navigation, colors, isDragEnabled, handleDelete, labels]
  );

  const modalBg = colors.surface;
  const modalText = colors.text;
  const modalSub = colors.muted;

  const modeHelpText =
    pendingMode === SORT_MODE.CUSTOM
      ? 'Custom: podés reordenar manualmente. Se conserva tu último orden.'
      : pendingMode === SORT_MODE.AZ
        ? 'A–Z: orden alfabético ascendente. No se puede reordenar manualmente.'
        : 'Z–A: orden alfabético descendente. No se puede reordenar manualmente.';

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.container, { backgroundColor: colors.background }]}>
      <DraggableFlatList
        data={exercises}
        onDragEnd={handleDragEnd}
        keyExtractor={item => typeof item.id + item.id}
        renderItem={renderItem}
        scrollEnabled={!isSortModalOpen}
      />

      <Portal>
        <Modal
          visible={isSortModalOpen}
          onDismiss={closeSortModal}
          contentContainerStyle={[
            styles.modalContainer,
            { backgroundColor: modalBg, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.section, styles.modalTitle, { color: modalText }]}>Ordenar ejercicios</Text>
          <Text style={[typography.meta, styles.modalHelp, { color: modalSub }]}>{modeHelpText}</Text>

          <RadioButton.Group onValueChange={setPendingMode} value={pendingMode}>
            <View style={styles.radioRow}>
              <RadioButton value={SORT_MODE.CUSTOM} color={colors.accent} />
              <Text style={[typography.body, styles.radioLabel, { color: modalText }]}>Custom (reordenable)</Text>
            </View>

            <View style={styles.radioRow}>
              <RadioButton value={SORT_MODE.AZ} color={colors.accent} />
              <Text style={[typography.body, styles.radioLabel, { color: modalText }]}>A–Z</Text>
            </View>

            <View style={styles.radioRow}>
              <RadioButton value={SORT_MODE.ZA} color={colors.accent} />
              <Text style={[typography.body, styles.radioLabel, { color: modalText }]}>Z–A</Text>
            </View>
          </RadioButton.Group>

          <View style={styles.modalActions}>
            <Button mode="text" onPress={closeSortModal}>
              Cancelar
            </Button>
            <Button mode="contained" onPress={applyPendingMode}>
              Aplicar
            </Button>
          </View>
        </Modal>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 8,
    elevation: 2,
  },
  dragHandle: {
    padding: 8,
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
  },
  desc: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSpacing: {
    marginRight: 16,
  },

  modalContainer: {
    marginHorizontal: 18,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalHelp: {
    fontSize: 12,
    marginBottom: 12,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  radioLabel: {
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
    gap: 8,
  },
});