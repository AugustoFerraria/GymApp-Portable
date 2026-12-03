import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { PROGRESS_PERIODS } from '../domain/progressDateRange';

const SHORT_LABELS = { all: 'Todo', year: '1 a', sixMonths: '6 m', twoMonths: '2 m', month: '1 m' };
const ORDER = ['all', 'year', 'sixMonths', 'twoMonths', 'month', 'custom'];
const OPTIONS = ORDER.map(value => PROGRESS_PERIODS.find(option => option.value === value));

export default function ProgressPeriodSelector({ period, onSelect, rangeLabel, availablePeriods }) {
  const { colors } = useAppTheme();
  return (
    <View>
      <View style={[styles.options, { backgroundColor: colors.background }]}>
        {OPTIONS.map(({ value, label }) => {
          const selected = period === value;
          const disabled = availablePeriods?.[value] === false;
          const color = selected ? colors.accent : colors.muted;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected, disabled }}
              accessibilityHint={disabled ? 'No hay registros en este período' : undefined}
              disabled={disabled}
              onPress={() => onSelect(value)}
              style={({ pressed }) => [
                styles.option,
                (selected || pressed) && { backgroundColor: selected ? colors.selectedPeriod : colors.surfaceRaised },
                disabled && styles.disabled,
              ]}
            >
              {value === 'custom' ? (
                <Icon name="calendar-range" size={18} color={color} accessible={false} />
              ) : (
                <Text style={[typography.meta, { color }]}>{SHORT_LABELS[value]}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {period === 'custom' && rangeLabel && (
        <Text style={[typography.meta, styles.range, { color: colors.muted }]}>{rangeLabel}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', padding: 3, gap: 2, borderRadius: 11 },
  option: { flexGrow: 1, minWidth: 38, minHeight: 44, paddingHorizontal: 3, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.38 },
  range: { marginTop: 5, textAlign: 'center' },
});
