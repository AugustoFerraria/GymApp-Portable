import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import AppSheet from '../../../shared/components/AppSheet';
import { AppButton } from '../../../shared/components/AppButtons';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { atlasEntry } from '../domain/atlas';
import { animationDescription, animationOptions } from '../domain/animationPicker';

export default function AtlasPicker({ name, description, atlasId, onChange, disabled = false }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = atlasEntry({ name, description, atlasId });
  const match = atlasEntry({ name, description });
  const results = open ? animationOptions(query, selected?.id) : [];
  const automatic = atlasId === undefined;
  const muted = [typography.meta, { color: colors.muted }];

  function show() {
    Keyboard.dismiss();
    const search = name.trim();
    setQuery(!selected && search && animationOptions(search).length ? search : '');
    setOpen(true);
  }
  function choose(id, entry) {
    Keyboard.dismiss();
    onChange(id, entry);
    setOpen(false);
  }

  return (
    <View style={styles.section}>
      <Text style={muted}>Animación 3D · Opcional</Text>
      {selected ? (
        <View style={[styles.preview, { backgroundColor: colors.surfaceRaised }]}>
          <Text style={[typography.medium, { color: colors.text }]}>{selected.name}</Text>
          <Text style={muted}>{animationDescription(selected)}</Text>
          {automatic && <Text style={muted}>Asignada automáticamente</Text>}
        </View>
      ) : (
        <Text style={muted}>{automatic ? 'Podés elegir una animación y usar su nombre o escribir el tuyo.' : 'Sin animación'}</Text>
      )}
      <AppButton variant="secondary" icon="cube-outline" disabled={disabled}
        label={selected ? 'Cambiar animación' : 'Elegir animación'} onPress={show} />
      <AppSheet visible={open} title="Elegir animación" onDismiss={() => setOpen(false)}>
        {open && (
          <View style={styles.section}>
            <View style={[styles.search, { borderColor: colors.border }]}>
              <Icon name="magnify" size={20} color={colors.muted} accessible={false} />
              <TextInput value={query} onChangeText={setQuery} placeholder="Ejercicio, músculo o equipo"
                accessibilityLabel="Buscar por ejercicio, músculo o equipo" placeholderTextColor={colors.muted}
                style={[styles.input, typography.body, { color: colors.text }]} />
              {!!query && (
                <Pressable accessibilityRole="button" accessibilityLabel="Limpiar búsqueda"
                  onPress={() => setQuery('')} style={styles.clear}>
                  <Icon name="close-circle" size={20} color={colors.muted} accessible={false} />
                </Pressable>
              )}
            </View>
            <View style={styles.actions}>
              <AppButton style={styles.action} variant="secondary" label="Sin animación"
                accessibilityState={{ selected: atlasId === null }} onPress={() => choose(null)} />
              {!automatic && <AppButton style={styles.action} variant="secondary" label="Automática"
                accessibilityHint={match?.name ?? 'Buscar por nombre'} onPress={() => choose(undefined)} />}
            </View>
            <Text style={muted} accessibilityLiveRegion="polite">
              {results.length === 1 ? '1 animación' : results.length + ' animaciones'}
            </Text>
            {results.map(({ entry, equipment, muscles }) => {
              const active = selected?.id === entry.id;
              return (
                <Pressable key={entry.id} accessibilityRole="button" accessibilityState={{ selected: active }}
                  onPress={() => choose(entry.id, entry)} style={({ pressed }) => [styles.option, {
                    backgroundColor: pressed || active ? colors.selectedPeriod : colors.surfaceRaised,
                    borderColor: active ? colors.accent : 'transparent',
                  }]}>
                  <View style={styles.copy}>
                    <Text style={[typography.medium, { color: colors.text }]}>{entry.name}</Text>
                    <Text style={muted}>{equipment} · {muscles}</Text>
                  </View>
                  <Icon name={active ? 'check-circle' : 'circle-outline'} size={20}
                    color={active ? colors.accent : colors.muted} accessible={false} />
                </Pressable>
              );
            })}
            {!results.length && <Text style={[typography.body, { color: colors.muted }]}>
              Probá otro nombre o guardá el ejercicio sin animación.
            </Text>}
          </View>
        )}
      </AppSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8, marginBottom: 14 },
  preview: { padding: 12, borderRadius: 12, gap: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flexGrow: 1 },
  search: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingLeft: 12 },
  clear: { width: 44, height: 46, justifyContent: 'center', alignItems: 'center' },
  input: { minHeight: 48, flex: 1, minWidth: 0, paddingHorizontal: 8 },
  option: { padding: 12, borderWidth: 1, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  copy: { flex: 1, gap: 3 },
});