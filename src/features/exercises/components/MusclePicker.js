import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AppSheet from '../../../shared/components/AppSheet';
import { AppButton } from '../../../shared/components/AppButtons';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { getMuscles, MUSCLES, toggleMuscle } from '../domain/muscles';
import { atlasEntry, atlasLabels } from '../domain/atlas';
import MuscleMap from './MuscleMap';

export default function MusclePicker({ name, description, atlasId, override, onChange }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState('primary');
  const exercise = { name, description, atlasId, muscleOverride: override };
  const groups = getMuscles(exercise);
  const linked = !override && atlasEntry(exercise);
  const summary = linked
    ? [...atlasLabels(linked, 'primary'), ...atlasLabels(linked, 'secondary')].join(', ')
    : [...groups.primary, ...groups.secondary].map(id => MUSCLES[id]).join(', ');
  const select = id => onChange(toggleMuscle(groups, role, id));

  return (
    <View style={styles.section}>
      <Text style={[typography.meta, { color: colors.muted }]}>
        {override ? 'Músculos elegidos' : summary ? 'Músculos sugeridos' : 'Músculos (opcional)'}
      </Text>
      {!!summary && <Text style={[typography.medium, { color: colors.text }]}>{summary}</Text>}
      <AppButton variant="secondary" label={summary ? 'Editar músculos' : 'Elegir músculos'}
        icon="human" onPress={() => { setRole('primary'); setOpen(true); }} />
      <AppSheet visible={open} title="Músculos" onDismiss={() => setOpen(false)}>
        {open && (
          <View style={styles.section}>
            <View style={styles.wrap}>
              {['primary', 'secondary'].map(key => (
                <AppButton key={key} style={styles.tab} label={key === 'primary' ? 'Principales' : 'Secundarios'}
                  variant={role === key ? 'primary' : 'secondary'} accessibilityState={{ selected: role === key }}
                  onPress={() => setRole(key)} />
              ))}
            </View>
            <Text style={[typography.meta, { color: colors.muted }]}>Tocá la figura o un nombre para marcar o quitar músculos.</Text>
            <MuscleMap exercise={exercise} groups={groups} onPick={select} />
            <View style={styles.wrap}>
              {Object.entries(MUSCLES).map(([id, label]) => {
                const selected = groups[role].includes(id);
                return (
                  <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }}
                    accessibilityLabel={label} onPress={() => select(id)}
                    style={[styles.chip, { borderColor: selected ? colors.accent : colors.border,
                      backgroundColor: selected ? colors.selectedPeriod : colors.surface }]}>
                    <Text style={[typography.button, { color: selected ? colors.accent : colors.text }]}>
                      {selected ? '✓ ' : ''}{label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {override && <AppButton variant="secondary" label="Volver a automático" onPress={() => onChange(null)} />}
            <AppButton label="Listo" icon="check" onPress={() => setOpen(false)} />
          </View>
        )}
      </AppSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 9, marginBottom: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tab: { flexGrow: 1 },
  chip: { minHeight: 44, paddingHorizontal: 11, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
});