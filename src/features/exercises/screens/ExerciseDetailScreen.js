import { useCallback, useState } from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Alert } from '../../../shared/feedback/appAlert';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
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
  const [item, setItem] = useState(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    getExercises().then(all => {
      if (active) setItem(all.find(e => e.id === exerciseId) ?? null);
    }).catch(() => {
      if (active) Alert.alert('Error', 'No se pudo cargar la descripción del ejercicio.');
    });
    return () => { active = false; };
  }, [exerciseId]));

  const groups = getMuscles(item ?? exercise);
  const hasMap = groups.primary.length + groups.secondary.length > 0;
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.container}>
      <Text accessibilityRole="header" style={[typography.display, { color: colors.text }]}>
        {item?.name ?? exercise.name}
      </Text>
      {hasMap && <MuscleMap groups={groups} exercise={item ?? exercise} />}
      <AtlasButton exercise={item ?? exercise} />
      <Text style={[typography.body, { color: colors.muted }]}>
        {item?.description?.trim() || '— Sin descripción —'}
      </Text>
      {item && <AppButton label="Editar ejercicio" icon="pencil-outline" variant="secondary"
        onPress={() => navigation.navigate(ROUTINE_ROUTES.EDIT_EXERCISE, { exercise: item })} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 18, gap: 16 },
});