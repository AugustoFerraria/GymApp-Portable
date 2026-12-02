import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import ScreenBackground from '../../../shared/components/ScreenBackground';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { getExercises } from '../data/exerciseRepository';

export default function ExerciseDetailScreen({ route }) {
  const { colors } = useAppTheme();
  const { exercise } = route.params;
  const exerciseId = exercise.id ?? exercise.exerciseId;
  const [description, setDescription] = useState('');

  useEffect(() => {
    let active = true;
    getExercises().then(all => {
      const found = all.find(e => e.id === exerciseId);
      if (active) setDescription(found?.description || '');
    }).catch(() => {
      if (active) Alert.alert('Error', 'No se pudo cargar la descripción del ejercicio.');
    });
    return () => { active = false; };
  }, [exerciseId]);

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <Text style={[typography.title, styles.title, { color: colors.text }]}>
          {exercise.name}
        </Text>

        <View style={[styles.separator, { backgroundColor: colors.border }]} />

        <Text style={[typography.body, styles.description, { color: colors.muted }]}>
          {description.trim().length
            ? description
            : '— Sin descripción —'
          }
        </Text>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'flex-start',
    backgroundColor: 'transparent',
  },
  title: {
    textAlign: 'center',
  },
  separator: {
    height: 1,
    marginVertical: 16,
  },
  description: {
  },
});
