import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import ScreenBackground from '../../../shared/components/ScreenBackground';
import { getExercises } from '../data/exerciseRepository';

export default function ExerciseDetailScreen({ route }) {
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
        <Text style={styles.title}>
          {exercise.name}
        </Text>

        <View style={styles.separator} />

        <Text style={styles.description}>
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
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: '#000000',
    marginVertical: 16,
  },
  description: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
