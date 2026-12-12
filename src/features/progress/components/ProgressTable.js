import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { formatProgressDate } from './progressLabels';

export default function ProgressTable({ data, header, footer, contentContainerStyle }) {
  const { colors } = useAppTheme();
  return (
    <FlatList
      data={data}
      ListFooterComponent={footer}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
      keyExtractor={entry => entry.entryId}
      ListHeaderComponent={(
        <>
          {header}
          {data.length > 0 && (
            <>
              <Text accessibilityRole="header" style={[typography.section, styles.heading, { color: colors.text }]}>Historial</Text>
              <View style={[styles.tableHeader, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
                <Text accessibilityRole="header" style={[typography.meta, styles.date, styles.columnHeading, { color: colors.muted }]}>Fecha</Text>
                <Text accessibilityRole="header" style={[typography.meta, styles.weight, styles.columnHeading, { color: colors.muted }]}>Peso</Text>
                <Text accessibilityRole="header" style={[typography.meta, styles.reps, styles.columnHeading, { color: colors.muted }]}>Reps</Text>
                <Text accessibilityRole="header" style={[typography.meta, styles.failure, styles.columnHeading, { color: colors.muted }]}>Fallo</Text>
              </View>
            </>
          )}
        </>
      )}
      renderItem={({ item, index }) => {
        const weight = Number.isFinite(item.weight) ? `${String(item.weight).replace('.', ',')} kg` : '—';
        return (
          <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, index === data.length - 1 && styles.lastRow]}>
            <Text style={[typography.meta, styles.date, { color: colors.text }]}>{formatProgressDate(item.date, 'numeric')}</Text>
            <Text style={[typography.medium, styles.weight, { color: colors.text }]}>{weight}</Text>
            <Text style={[typography.medium, styles.reps, { color: item.failure ? colors.failure : colors.text }]}>{item.reps ?? '—'}</Text>
            <Text style={[typography.medium, styles.failure, { color: item.failure ? colors.failure : colors.muted }]}>{item.failure ? 'Sí' : 'No'}</Text>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 19, marginBottom: 8 },
  tableHeader: { minHeight: 36, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  columnHeading: { textTransform: 'uppercase' },
  row: { minHeight: 40, paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderLeftWidth: 1, borderRightWidth: 1, flexDirection: 'row', alignItems: 'center' },
  lastRow: { borderBottomLeftRadius: 12, borderBottomRightRadius: 12, borderBottomWidth: 1 },
  date: { flex: 1.45, textAlign: 'left', fontVariant: ['tabular-nums'] },
  weight: { flex: 0.9, textAlign: 'right', fontVariant: ['tabular-nums'] },
  reps: { flex: 0.6, textAlign: 'right', fontVariant: ['tabular-nums'] },
  failure: { flex: 0.65, textAlign: 'right' },
});