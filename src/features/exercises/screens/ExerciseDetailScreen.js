import { useCallback, useState } from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Alert } from '../../../shared/feedback/appAlert';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { exerciseLabels } from '../domain/exerciseLabels';
import { getExercises } from '../data/exerciseRepository';
import { getMuscles } from '../domain/muscles';
import AtlasButton from '../components/AtlasButton';
import MuscleMap from '../components/MuscleMap';
import { AppButton } from '../../../shared/components/AppButtons';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';

export default function ExerciseDetailScreen({ route, navigation }) {
  const { colors } = useAppTheme();
  const { exercise } = route.params;
  const exerciseId = exercise.exerciseId ?? exercise.id;
  const [detail, setDetail] = useState(null);
  const item = detail?.item;

  useFocusEffect(useCallback(() => {
    let active = true;
    setDetail(null);
    getExercises({ includeArchived: true }).then(all => {
      if (!active) return;
      setDetail({ item: all.find(e => e.id === exerciseId), label: exerciseLabels(all).get(exerciseId) });
    }).catch(() => {
      if (!active) return;
      setDetail({ error: true });
      Alert.alert('Error', 'No se pudo cargar la ficha del ejercicio.');
    });
    return () => { active = false; };
  }, [exerciseId]));

  const groups = getMuscles(item);
  const hasMap = groups.primary.length + groups.secondary.length > 0;
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.container}>
      <Text accessibilityRole="header" style={[typography.display, { color: colors.text }]}>
        {detail?.label ?? exercise.name ?? 'Ejercicio eliminado'}
      </Text>
      {hasMap && <MuscleMap groups={groups} exercise={item} />}
      <AtlasButton exercise={item} />
      <Text style={[typography.body, { color: colors.muted }]}>
        {item && (item.description?.trim() || '— Sin descripción —')}
        {!detail && 'Cargando ejercicio…'}
        {detail?.error && 'Ficha no disponible.'}
        {detail && !detail.error && !item && 'Este ejercicio ya no está en el catálogo.'}
      </Text>
      {item && !item.archived && <AppButton label="Editar ejercicio" icon="pencil-outline" variant="secondary"
        onPress={() => navigation.navigate(ROUTINE_ROUTES.EDIT_EXERCISE, { exercise: item })} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 18, gap: 16 },
});