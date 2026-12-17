import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { typography } from '../../../shared/theme/design';

export default function RoutineExerciseRow({
  item,
  label = item.name,
  disabled = false,
  drag,
  isActive,
  backgroundColor,
  borderColor,
  textColor,
  mutedColor,
  repetitionsLabel,
  onEdit,
  onRemove,
}) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor,
          opacity: isActive ? 0.92 : 1,
        },
      ]}
    >
      <TouchableOpacity disabled={disabled} onLongPress={drag} accessibilityLabel={`Mover ${label}`} style={styles.dragHandle}>
        <Icon name="drag-indicator" color={mutedColor} size={20} />
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={[typography.medium, { color: textColor }]}>{label}</Text>
        <Text style={[typography.meta, { color: mutedColor }]}>
          {item.series ?? item.sets} series × {item.reps} {repetitionsLabel}
        </Text>
      </View>

      <TouchableOpacity disabled={disabled} accessibilityRole="button" accessibilityLabel={`Editar ${label}`} onPress={() => onEdit(item)} style={styles.action}>
        <Icon name="edit" color={mutedColor} size={20} />
      </TouchableOpacity>

      <TouchableOpacity disabled={disabled} accessibilityRole="button" accessibilityLabel={`Quitar ${label}`} onPress={() => onRemove(item)} style={styles.action}>
        <Icon name="close" color={mutedColor} size={20} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  dragHandle: { paddingRight: 10, paddingVertical: 12 },
  content: { flex: 1, gap: 3 },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});