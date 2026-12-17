import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
} from "react-native";
import { Alert } from "../../../shared/feedback/appAlert";
import { parseProgressInput } from "../domain/progressInput";
import { useFocusEffect } from "@react-navigation/native";
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {
  getExercises,
  getExercisesSortMode,
} from "../../exercises/data/exerciseRepository";
import { exerciseLabels, historyExercises } from '../../exercises/domain/exerciseLabels';
import { SORT_MODE } from "../../exercises/constants/sortModes";
import { sortExercises } from "../../exercises/domain/sortExercises";
import { useAppTheme } from "../../../shared/theme/ThemeContext";
import { typography } from "../../../shared/theme/design";
import {
  deleteProgress,
  getProgresses,
  updateProgress,
} from "../data/progressRepository";

export default function ManageProgressScreen() {
  const { colors } = useAppTheme();

  const [allProgresses, setAllProgresses] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [error, setError] = useState("");
  const mutating = useRef(false);
  const [busy, setBusy] = useState(false);

  const [editingKey, setEditingKey] = useState(null);
  const [editWeight, setEditWeight] = useState("");
  const [editReps, setEditReps] = useState("");
  const [editFailure, setEditFailure] = useState(false);

  const bgScreen = colors.background;
  const filterBg = colors.surface;
  const cardBg = colors.surface;
  const labelColor = colors.text;
  const subTextColor = colors.muted;
  const inputBg = colors.surfaceRaised;
  const inputTextColor = colors.text;
  const placeholderColor = colors.muted;
  const borderColor = colors.border;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        try {
          const [mode, customOrdered] = await Promise.all([getExercisesSortMode(), getExercises({ includeArchived: true })]);
          const progresses = await getProgresses();
          if (!active) return;
          setExercises(mode === SORT_MODE.CUSTOM ? customOrdered : sortExercises(customOrdered, mode));
          setAllProgresses(progresses);
          setError("");
        } catch {
          if (active) setError("No se pudieron cargar los registros.");
        }
      }
      void load();
      return () => { active = false; };
    }, [])
  );

  const options = useMemo(() => historyExercises(exercises, allProgresses), [exercises, allProgresses]);
  const selected = options.some(item => item.id === selectedExercise) ? selectedExercise : "";
  const displayed = useMemo(() => allProgresses
    .filter(p => selected === "" || p.exerciseId === selected)
    .sort((a, b) => new Date(b.date) - new Date(a.date)), [allProgresses, selected]);
  const names = useMemo(() => exerciseLabels(exercises), [exercises]);

  async function applyChange(operation, message) {
    if (mutating.current) return;
    mutating.current = true;
    setBusy(true);
    try {
      setAllProgresses(await operation());
      setEditingKey(null);
      setError("");
    } catch {
      setError(message);
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  }

  const handleDelete = (item) => {
    Alert.alert("Confirmar eliminación", "¿Eliminar este progreso?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => void applyChange(() => deleteProgress(item), "No se pudo eliminar el registro."),
      },
    ]);
  };

  const handleEditStart = (item) => {
    setError("");
    setEditingKey(item.entryId);
    setEditWeight(String(item.weight ?? ""));
    setEditReps(String(item.reps ?? ""));
    setEditFailure(Boolean(item.failure));
  };

  const handleEditSave = item => {
    const parsed = parseProgressInput(editWeight, editReps, item);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    void applyChange(
      () => updateProgress(item, { ...parsed, failure: editFailure }),
      "No se pudo guardar el cambio. Intenta nuevamente."
    );
  };

  const displayLabel = selected !== ""
    ? names.get(selected)
    : "Todos los ejercicios";

  const renderItem = ({ item }) => {
    const name = names.get(item.exerciseId) ?? ("Ejercicio eliminado · " + item.exerciseId);
    const date = new Date(item.date).toLocaleDateString();
    const isEd = editingKey === item.entryId;

    return (
      <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: labelColor }]}>{name}</Text>
        <Text style={[styles.sub, { color: subTextColor }]}>{date}</Text>

        {isEd ? (
          <>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: inputTextColor, borderColor }]}
              editable={!busy}
              value={editWeight}
              onChangeText={setEditWeight}
              keyboardType="numeric"
              placeholder="Peso"
              placeholderTextColor={placeholderColor}
            />
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: inputTextColor, borderColor }]}
              editable={!busy}
              value={editReps}
              onChangeText={setEditReps}
              keyboardType="numeric"
              placeholder="Repeticiones"
              placeholderTextColor={placeholderColor}
            />
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: labelColor }]}>Llegó al fallo</Text>
              <Switch
                disabled={busy}
                value={editFailure}
                onValueChange={setEditFailure}
                trackColor={{ false: colors.border, true: colors.failure }}
                thumbColor={colors.surface}
              />
            </View>
          </>
        ) : (
          <Text style={[styles.value, { color: labelColor }]}>
            {item.weight ?? '—'} kg — <Text style={{ color: item.failure ? colors.failure : labelColor }}>{item.reps ?? '—'} reps — {item.failure ? "Fallo: Sí" : "Fallo: No"}</Text>
          </Text>
        )}

        <View style={styles.actions}>
          {isEd ? (
            <>
              <TouchableOpacity disabled={busy} onPress={() => handleEditSave(item)}>
                <Text style={[styles.btnText, { color: colors.accent }]}>Guardar</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => setEditingKey(null)}>
                <Text style={[styles.btnText, { color: colors.accent }]}>Cancelar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity disabled={busy} onPress={() => handleEditStart(item)}>
                <Text style={[styles.btnText, { color: colors.accent }]}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => handleDelete(item)}>
                <Text style={[styles.btnText, { color: colors.danger }]}>Eliminar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: bgScreen }]}>
      <View style={[styles.filters, { backgroundColor: filterBg }]}>
        <TouchableOpacity
          style={[styles.dropdownBtn, { backgroundColor: inputBg, borderColor }]}
          onPress={() => setDropdownOpen((o) => !o)}
        >
          <Text style={[styles.dropdownBtnText, { color: labelColor }]}>
            {displayLabel}
          </Text>

          <Icon
            name={dropdownOpen ? "keyboard-arrow-up" : "keyboard-arrow-down"}
            color={placeholderColor}
            size={24}
          />
        </TouchableOpacity>

        {dropdownOpen && (
          <ScrollView
            style={[styles.dropdownContainer, { backgroundColor: bgScreen, borderColor }]}
            nestedScrollEnabled
          >
            <TouchableOpacity
              style={[styles.dropdownItem, { backgroundColor: cardBg, borderBottomColor: borderColor }]}
              onPress={() => {
                setSelectedExercise("");
                setDropdownOpen(false);
              }}
            >
              <Text style={[styles.dropdownItemText, { color: labelColor }]}>Todos los ejercicios</Text>
            </TouchableOpacity>

            {options.map((opt) => (
              <TouchableOpacity
                key={typeof opt.id + opt.id}
                style={[styles.dropdownItem, { backgroundColor: cardBg, borderBottomColor: borderColor }]}
                onPress={() => {
                  setSelectedExercise(opt.id);
                  setDropdownOpen(false);
                }}
              >
                <Text style={[styles.dropdownItemText, { color: labelColor }]}>
                  {names.get(opt.id)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {error ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <FlatList
        data={displayed}
        keyExtractor={item => item.entryId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: subTextColor }]}>{error ? "" : "No hay progresos"}</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  filters: { padding: 16 },
  error: { paddingHorizontal: 16, paddingVertical: 8 },
  list: { padding: 16 },

  dropdownBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  dropdownBtnText: { ...typography.medium },
  dropdownContainer: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 12,
    maxHeight: 350,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
  },
  dropdownItemText: { ...typography.body },

  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },
  title: { ...typography.section },
  sub: { ...typography.meta, marginVertical: 4 },
  value: { ...typography.body, marginVertical: 8 },

  input: {
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 10,
    marginVertical: 8,
    paddingVertical: 4,
    ...typography.body,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  switchLabel: { ...typography.body },

  actions: { flexDirection: "row", justifyContent: "flex-end", marginTop: 8 },
  btnText: { ...typography.button, marginLeft: 12 },

  empty: { ...typography.body, textAlign: "center", marginTop: 32 },
});