import {
  DarkTheme as ReactNavigationDarkTheme,
  DefaultTheme,
} from '@react-navigation/native';
import { darkColors, lightColors } from '../../shared/theme/design';

export function createNavigationTheme(isDark) {
  const baseTheme = isDark ? ReactNavigationDarkTheme : DefaultTheme;
  const palette = isDark ? darkColors : lightColors;

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
      primary: palette.primary,
      notification: palette.danger,
    },
  };
}
