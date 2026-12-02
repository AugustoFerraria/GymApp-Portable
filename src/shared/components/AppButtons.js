import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { typography } from '../theme/design';
import { useAppTheme } from '../theme/ThemeContext';

export function AppButton({ label, accessibilityLabel = label, icon, trailingIcon, onPress, variant = 'primary', disabled, style, ...props }) {
  const { colors } = useAppTheme();
  const appearances = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary, color: colors.onPrimary },
    secondary: { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
    danger: { backgroundColor: colors.dangerSurface, borderColor: colors.dangerSurface, color: colors.danger },
  };
  const { backgroundColor, borderColor, color } = appearances[variant];

  return (
    <Pressable
      {...props}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor },
        style,
        disabled ? styles.disabled : pressed && styles.pressed,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={18} accessible={false} />}
      <Text style={[typography.button, { color }]}>{label}</Text>
      {trailingIcon && <Icon name={trailingIcon} color={color} size={18} accessible={false} />}
    </Pressable>
  );
}

export function AppIconButton({ icon, label, onPress, disabled, active = false, iconColor, style, ...props }) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      {...props}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.iconButton,
        (active || pressed) && { backgroundColor: colors.surfaceRaised },
        style,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={22} color={iconColor ?? (active ? colors.accent : colors.muted)} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  iconButton: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.48 },
});
