import React, { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { markRoutineOpened } from '../data/routineRepository';
import useRoutineList from '../hooks/useRoutineList';
import RoutineCard, { RoutineCover } from '../components/RoutineCard';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import { AppButton, AppIconButton } from '../../../shared/components/AppButtons';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { Alert } from '../../../shared/feedback/appAlert';

export default function RoutinesScreen() {
  const navigation = useNavigation();
  const { colors } = useAppTheme();
  const { routines, lastOpenedId, loadError, confirmDeleteRoutine } = useRoutineList();
  const [featured, ...remaining] = routines;

  const handleView = useCallback(routine => {
    markRoutineOpened(routine.id).catch(() => {
      Alert.alert('No se pudo guardar el orden de las rutinas');
    });
    navigation.navigate(ROUTINE_ROUTES.EXERCISES, { routine });
  }, [navigation]);
  const handleEdit = useCallback(routineId => navigation.navigate(ROUTINE_ROUTES.EDIT, { routineId }), [navigation]);
  const create = useCallback(() => navigation.navigate(ROUTINE_ROUTES.CREATE), [navigation]);
  const catalog = useCallback(() => navigation.navigate(ROUTINE_ROUTES.MANAGE_EXERCISES), [navigation]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppScreenHeader
        title="Mis rutinas"
        action={featured && <AppButton label="Nueva" icon="plus" accessibilityLabel="Nueva rutina" variant="secondary" onPress={create} />}
        toolbar={<AppIconButton label="Abrir catálogo de ejercicios" icon="format-list-bulleted" onPress={catalog} />}
      />
      <FlatList
        data={remaining}
        keyExtractor={item => `${typeof item.id}:${item.id}`}
        contentContainerStyle={styles.content}
        ListHeaderComponent={featured ? (
          <>
            <RoutineCard key={featured.id} item={featured} featured recent={featured.id === lastOpenedId}
              onView={handleView} onEdit={handleEdit} onDelete={confirmDeleteRoutine} />
            {remaining.length > 0 && <Text accessibilityRole="header" style={[typography.section, styles.section, { color: colors.text }]}>Más rutinas</Text>}
          </>
        ) : null}
        renderItem={({ item }) => <RoutineCard item={item} onView={handleView} onEdit={handleEdit} onDelete={confirmDeleteRoutine} />}
        ListEmptyComponent={featured ? null : loadError ? (
          <View style={[styles.error, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.section, { color: colors.text }]}>No pudimos cargar tus rutinas</Text>
            <Text style={[typography.body, { color: colors.muted }]}>Intentá de nuevo más tarde.</Text>
          </View>
        ) : (
          <RoutineCover title="Tu primera rutina" subtitle="Organizá tus ejercicios, series y repeticiones."
            action={<AppButton label="Nueva rutina" icon="plus" style={styles.emptyAction} onPress={create} />} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 22 },
  section: { marginTop: 18, marginBottom: 4 },
  emptyAction: { alignSelf: 'flex-start', marginTop: 15 },
  error: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 6 },
});