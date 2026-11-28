import React, { useState, useCallback, useMemo, useRef } from "react";
import {
  SafeAreaView,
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
import { SORT_MODE } from "../../exercises/constants/sortModes";
import { sortExercises } from "../../exercises/domain/sortExercises";
import { useAppTheme } from "../../../shared/theme/ThemeContext";
import {
  deleteProgress,
  getProgresses,
  updateProgress,
} from "../data/progressRepository";

export default function ManageProgressScreen() {
  const { isDark } = useAppTheme();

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

  // Colores dinámicos
  const bgScreen = isDark ? "#0B0F14" : "#FFFFFF";
  const filterBg = isDark ? "#0F141B" : "#F9F9F9";
  const cardBg = isDark ? "#131922" : "#FFFFFF";
  const labelColor = isDark ? "#E6E6E6" : "#111827";
  const subTextColor = isDark ? "#9AA4B2" : "#666666";
  const inputBg = isDark ? "#1A1F29" : "#FFFFFF";
  const inputTextColor = isDark ? "#F3F4F6" : "#111827";
  const placeholderColor = isDark ? "#64748B" : "#666666";
  const borderColor = "#FFD700";

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        try {
          const [mode, customOrdered] = await Promise.all([getExercisesSortMode(), getExercises()]);
          const progresses = await getProgresses();
          if (!active) return;
          setExercises(mode === SORT_MODE.CUSTOM ? customOrdered : sortExercises(customOrdered, mode));
          setAllProgresses(progresses);
          setError("");
        } catch {
          if (active) setError("No se pudieron cargar los registros.");
        }
      }
      load();
      return () => { active = false; };
    }, [])
  );

  const displayed = useMemo(() => allProgresses
    .filter(p => !selectedExercise || p.exerciseId === selectedExercise)
    .sort((a, b) => new Date(b.date) - new Date(a.date)), [allProgresses, selectedExercise]);
  const names = useMemo(() => new Map(exercises.map(exercise => [exercise.id, exercise.name])), [exercises]);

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
        onPress: () => applyChange(() => deleteProgress(item), "No se pudo eliminar el registro."),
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
    const parsed = parseProgressInput(editWeight, editReps);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    applyChange(
      () => updateProgress(item, { ...parsed, failure: editFailure }),
      "No se pudo guardar el cambio. Intenta nuevamente."
    );
  };

  const displayLabel = selectedExercise
    ? names.get(selectedExercise)
    : "Todos los ejercicios";

  const renderItem = ({ item }) => {
    const name = names.get(item.exerciseId) || "—";
    const date = new Date(item.date).toLocaleDateString();
    const isEd = editingKey === item.entryId;

    return (
      <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: labelColor }]}>{name}</Text>
        <Text style={[styles.sub, { color: subTextColor }]}>{date}</Text>

        {isEd ? (
          <>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: inputTextColor }]}
              value={editWeight}
              onChangeText={setEditWeight}
              keyboardType="numeric"
              placeholder="Peso"
              placeholderTextColor={placeholderColor}
            />
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: inputTextColor }]}
              value={editReps}
              onChangeText={setEditReps}
              keyboardType="numeric"
              placeholder="Repeticiones"
              placeholderTextColor={placeholderColor}
            />
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: labelColor }]}>Llegó al fallo</Text>
              <Switch
                value={editFailure}
                onValueChange={setEditFailure}
                trackColor={{ false: isDark ? "#777" : "#ccc", true: "#ff0000a2" }}
                thumbColor={editFailure ? "#fff" : (isDark ? "#eee" : "#fff")}
              />
            </View>
          </>
        ) : (
          <Text style={[styles.value, { color: labelColor }]}>
            {item.weight} kg — {item.reps} reps — {item.failure ? "Fallo: Sí" : "Fallo: No"}
          </Text>
        )}

        <View style={styles.actions}>
          {isEd ? (
            <>
              <TouchableOpacity disabled={busy} onPress={() => handleEditSave(item)}>
                <Text style={styles.btnText}>Guardar</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => setEditingKey(null)}>
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity disabled={busy} onPress={() => handleEditStart(item)}>
                <Text style={styles.btnText}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => handleDelete(item)}>
                <Text style={[styles.btnText, styles.deleteText]}>Eliminar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgScreen }]}>
      <View style={[styles.filters, { backgroundColor: filterBg }]}>
        <TouchableOpacity
          style={[styles.dropdownBtn, { backgroundColor: inputBg, borderColor }]}
          onPress={() => setDropdownOpen((o) => !o)}
        >
          <Text style={[styles.dropdownBtnText, { color: isDark ? "#FFF" : labelColor }]}>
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
              style={[styles.dropdownItem, { backgroundColor: cardBg }]}
              onPress={() => {
                setSelectedExercise("");
                setDropdownOpen(false);
              }}
            >
              <Text style={[styles.dropdownItemText, { color: labelColor }]}>Todos los ejercicios</Text>
            </TouchableOpacity>

            {exercises.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.dropdownItem, { backgroundColor: cardBg }]}
                onPress={() => {
                  setSelectedExercise(opt.id);
                  setDropdownOpen(false);
                }}
              >
                <Text style={[styles.dropdownItemText, { color: labelColor }]}>
                  {opt.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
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
  error: { color: "#C62828", paddingHorizontal: 16, paddingVertical: 8 },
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
  dropdownBtnText: { fontSize: 16 },
  dropdownContainer: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 15,
    maxHeight: 350,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#888",
  },
  dropdownItemText: { fontSize: 16 },

  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },
  title: { fontSize: 18, fontWeight: "600" },
  sub: { fontSize: 14, marginVertical: 4 },
  value: { fontSize: 16, marginVertical: 8 },

  input: {
    borderBottomWidth: 1,
    borderBottomColor: "#888",
    marginVertical: 8,
    paddingVertical: 4,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  switchLabel: { fontSize: 16 },

  actions: { flexDirection: "row", justifyContent: "flex-end", marginTop: 8 },
  btnText: { color: "#FFD700", marginLeft: 12, fontWeight: "600" },
  deleteText: { color: "#FF4D4D" },

  empty: { textAlign: "center", marginTop: 32 },
});
