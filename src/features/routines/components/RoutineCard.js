import React, { useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { AppButton, AppIconButton } from '../../../shared/components/AppButtons';
import AppSheet from '../../../shared/components/AppSheet';
import { parseRoutineCount } from '../domain/parseRoutineCount';

function routineSummary(exercises = []) {
  let series = 0;
  for (const exercise of exercises) {
    const count = parseRoutineCount(String(exercise.series ?? exercise.sets ?? ''));
    if (count === null) {
      series = null;
      break;
    }
    series += count;
  }
  const exerciseLabel = exercises.length === 1 ? '1 ejercicio' : `${exercises.length} ejercicios`;
  if (!Number.isSafeInteger(series) || series < 1) return exerciseLabel;
  return `${exerciseLabel} · ${series} ${series === 1 ? 'serie' : 'series'}`;
}

export function RoutineCover({ title, subtitle, action, toolbar, recent }) {
  return (
    <ImageBackground source={require('../../../../assets/routine-hero.jpg')} style={styles.hero} imageStyle={styles.image}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
        <Defs>
          <LinearGradient id="routine-cover-scrim" x1="0%" x2="100%" y1="0%" y2="0%">
            <Stop offset="0%" stopColor="#070A0C" stopOpacity={0.84} />
            <Stop offset="45%" stopColor="#070A0C" stopOpacity={0.63} />
            <Stop offset="100%" stopColor="#070A0C" stopOpacity={0.13} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#routine-cover-scrim)" />
      </Svg>
      {!!toolbar && <View style={styles.heroToolbar}>{toolbar}</View>}
      <View style={styles.heroBody}>
        {recent && <View style={styles.recent}>
          <Icon name="history" size={17} color="#FFD700" accessible={false} />
          <Text style={[typography.meta, { color: '#FFD700' }]}>Última abierta</Text>
        </View>}
        <Text accessibilityRole="header" numberOfLines={3} style={[typography.display, styles.heroTitle]}>{title}</Text>
        <Text style={[typography.medium, styles.heroSubtitle]}>{subtitle}</Text>
        {action}
      </View>
    </ImageBackground>
  );
}

export default function RoutineCard({ item, featured = false, recent, onView, onEdit, onDelete }) {
  const { colors } = useAppTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const name = item.name || 'Rutina sin nombre';
  const summary = routineSummary(item.exercises ?? []);
  const closeMenu = () => setMenuVisible(false);
  const actions = (
    <AppIconButton
      label={`Opciones de ${name}`}
      icon="dots-vertical"
      iconColor={featured ? '#F3F6F9' : undefined}
      onPress={() => setMenuVisible(true)}
      style={featured ? styles.heroOptions : undefined}
    />
  );

  return (
    <>
      {featured ? (
        <RoutineCover title={name} subtitle={summary} toolbar={actions} recent={recent}
          action={<View style={styles.coverAction}>
            <AppButton label="Ver rutina" trailingIcon="arrow-right" onPress={() => onView(item)} />
            <AppButton label="Editar" icon="pencil-outline" variant="secondary" onPress={() => onEdit(item.id)} />
          </View>} />
      ) : (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Ver ${name}. ${summary}`}
            onPress={() => onView(item)} style={({ pressed }) => [styles.openRow, pressed && { opacity: 0.65 }]}>
            <View style={[styles.tile, { backgroundColor: colors.surfaceRaised }]}>
              <Icon name="dumbbell" size={17} color={colors.muted} accessible={false} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[typography.section, { color: colors.text }]}>{name}</Text>
              <Text style={[typography.meta, { color: colors.muted }]}>{summary}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.muted} accessible={false} />
          </Pressable>
          {actions}
        </View>
      )}

      {menuVisible && (
        <AppSheet visible title={name} onDismiss={closeMenu}>
          <View style={styles.sheetActions}>
            <AppButton label="Editar" icon="pencil-outline" variant="secondary" onPress={() => { closeMenu(); onEdit(item.id); }} />
            <AppButton label="Eliminar" icon="delete-outline" variant="danger" onPress={() => onDelete(item, closeMenu)} />
          </View>
        </AppSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 182, borderWidth: 1, borderColor: '#343C35', borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#070A0C' },
  image: { width: '100%', height: '100%', borderRadius: 20 },
  heroToolbar: { position: 'absolute', top: 8, right: 8, zIndex: 1 },
  heroOptions: { backgroundColor: 'rgba(7,10,12,0.58)' },
  heroBody: { padding: 16, paddingTop: 50 },
  recent: { position: 'absolute', top: 18, left: 16, right: 60, flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroTitle: { color: '#F3F6F9', fontSize: 40, lineHeight: 43 },
  heroSubtitle: { color: '#D3DBD5', fontSize: 13, marginTop: 4 },
  coverAction: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 13 },
  row: { minHeight: 61, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center' },
  openRow: { flex: 1, minHeight: 60, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { width: 37, height: 37, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1 },
  sheetActions: { gap: 8 },
});