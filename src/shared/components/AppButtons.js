import React, { useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { typography } from '../theme/design';
import { useAppTheme } from '../theme/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ButtonSurface({ style, disabled, onPressIn, onPressOut, ...props }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  function animate(target) {
    if (reduced) {
      scale.setValue(target === 1 ? 1 : 0.72);
      return;
    }
    Animated.timing(scale, {
      toValue: target, duration: target === 1 ? 155 : 70, useNativeDriver: Platform.OS !== 'web',
    }).start();
  }
  return (
    <AnimatedPressable {...props} disabled={disabled}
      onPressIn={event => { animate(0.955); onPressIn?.(event); }}
      onPressOut={event => { animate(1); onPressOut?.(event); }}
      style={[style, disabled ? styles.disabled : reduced ? { opacity: scale } : { transform: [{ scale }] }]} />
  );
}

export function AppButton({ label, accessibilityLabel = label, icon, trailingIcon, onPress, variant = 'primary', disabled, style, ...props }) {
  const { colors } = useAppTheme();
  const appearances = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary, color: colors.onPrimary },
    secondary: { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
    danger: { backgroundColor: colors.dangerSurface, borderColor: colors.dangerSurface, color: colors.danger },
  };
  const { backgroundColor, borderColor, color } = appearances[variant];

  return (
    <ButtonSurface
      {...props}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...props.accessibilityState, disabled: Boolean(disabled) }}
      style={[
        styles.button,
        { backgroundColor, borderColor },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={18} accessible={false} />}
      <Text style={[typography.button, styles.buttonLabel, { color }]}>{label}</Text>
      {trailingIcon && <Icon name={trailingIcon} color={color} size={18} accessible={false} />}
    </ButtonSurface>
  );
}

export function AppIconButton({ icon, label, onPress, disabled, active = false, iconColor, style, ...props }) {
  const { colors } = useAppTheme();

  return (
    <ButtonSurface
      {...props}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...props.accessibilityState, disabled: Boolean(disabled) }}
      style={[
        styles.iconButton,
        active && { backgroundColor: colors.surfaceRaised },
        style,
      ]}
    >
      <Icon name={icon} size={22} color={iconColor ?? (active ? colors.accent : colors.muted)} accessible={false} />
    </ButtonSurface>
  );
}

const styles = StyleSheet.create({
  buttonLabel: { flexShrink: 1, textAlign: 'center' },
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
  disabled: { opacity: 0.48 },
});