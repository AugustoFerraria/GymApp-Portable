import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AtlasButton from '../components/AtlasButton';
import { exerciseLabels } from '../domain/exerciseLabels';
import { getExercises } from '../data/exerciseRepository';
import { getRoutineMuscles, MUSCLES } from '../domain/muscles';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';

export default function ExerciseScreen({ navigation, route }) {
  const { routine } = route.params;
  const [catalog, setCatalog] = useState(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    setCatalog(null);
    getExercises({ includeArchived: true }).then(items => { if (active) setCatalog(items); })
      .catch(() => { if (active) setCatalog(false); });
    return () => { active = false; };
  }, []));
  const entries = routine.exercises ?? [];
  const items = catalog || [];
  const muscles = getRoutineMuscles(entries, items);
  const byId = new Map(items.map(item => [item.id, item]));
  const labels = exerciseLabels(items);
  const exercises = entries.map(entry => ({
    ...entry, name: labels.get(entry.exerciseId ?? entry.id) ?? entry.name ?? 'Ejercicio eliminado',
  }));
  const { colors } = useAppTheme();

  return (
    <FlatList
      data={exercises}
      keyExtractor={(item, index) => `${item.id ?? item.exerciseId ?? item.name ?? 'exercise'}-${index}`}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      ListHeaderComponent={(
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[typography.display, { color: colors.text }]}>{routine?.name || 'Rutina sin nombre'}</Text>
          {!!routine?.description && <Text style={[typography.body, styles.description, { color: colors.muted }]}>{routine.description}</Text>}
          {catalog === false && <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>No se pudo cargar el catálogo.</Text>}
          {muscles.length > 0 && (
            <View style={styles.groups}>
              {muscles.map(id => (
                <Text key={id} style={[typography.button, styles.group, { color: colors.accent, backgroundColor: colors.selectedPeriod }]}>
                  {MUSCLES[id]}
                </Text>
              ))}
            </View>
          )}
          <Text style={[typography.section, styles.exercisesHeading, { color: colors.text }]}>Ejercicios</Text>
        </View>
      )}
      renderItem={({ item }) => (
        <View style={[styles.exercise, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable onPress={() => navigation.navigate(ROUTINE_ROUTES.EXERCISE_DETAIL, { exercise: item })} accessibilityRole="button" accessibilityLabel={`Ver detalle de ${item.name}`} style={styles.detail}>
            <View style={[styles.tile, { backgroundColor: colors.surfaceRaised }]}>
              <MaterialCommunityIcons name="dumbbell" size={18} color={colors.muted} accessible={false} />
            </View>
            <View style={styles.exerciseCopy}>
              <Text style={[typography.medium, styles.exerciseName, { color: colors.text }]}>{item.name}</Text>
              <Text style={[typography.meta, { color: colors.muted }]}>{item.series ?? item.sets} series · {item.reps} repeticiones</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </Pressable>
          <AtlasButton compact exercise={byId.get(item.exerciseId ?? item.id)} />
        </View>
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListEmptyComponent={<Text style={[typography.body, styles.emptyText, { color: colors.muted }]}>Esta rutina todavía no tiene ejercicios.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 24 },
  heading: { paddingTop: 13, paddingBottom: 12 },
  description: { marginTop: 8 },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  group: { paddingVertical: 6, paddingHorizontal: 11, borderRadius: 10 },
  exercisesHeading: { marginTop: 24 },
  exercise: { minHeight: 78, borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' },
  detail: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  exerciseCopy: { flex: 1, minWidth: 0 },
  exerciseName: { flexShrink: 1 },
  separator: { height: 10 },
  emptyText: { textAlign: 'center', paddingVertical: 28 },
});