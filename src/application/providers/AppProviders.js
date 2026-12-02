import React, { useMemo } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useFonts } from 'expo-font';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { configureFonts, MD3DarkTheme, MD3LightTheme, Provider as PaperProvider } from 'react-native-paper';
import { ThemeProvider, useAppTheme } from '../../shared/theme/ThemeContext';

const fonts = {
  'BarlowCondensed-Bold': require('../../../assets/fonts/BarlowCondensed-Bold.ttf'),
  'DMSans-Regular': require('../../../assets/fonts/DMSans-Regular.ttf'),
  'DMSans-Medium': require('../../../assets/fonts/DMSans-Medium.ttf'),
  'DMSans-Bold': require('../../../assets/fonts/DMSans-Bold.ttf'),
};

const paperFonts = configureFonts({ config: { fontFamily: 'DMSans-Regular' } });
const legacyAndroidStatusBar = Platform.OS === 'android' && Platform.Version < 35
  ? { translucent: true, backgroundColor: 'transparent' }
  : {};

function ThemedProviders({ children }) {
  const { isDark, colors, loadingTheme } = useAppTheme();
  const [fontsLoaded, fontError] = useFonts(fonts);
  const theme = useMemo(() => {
    const base = isDark ? MD3DarkTheme : MD3LightTheme;
    return {
      ...base,
      fonts: paperFonts,
      colors: {
        ...base.colors,
        primary: colors.accent,
        onPrimary: isDark ? colors.onPrimary : colors.surface,
        primaryContainer: colors.surfaceRaised,
        secondaryContainer: colors.surfaceRaised,
        onPrimaryContainer: colors.text,
        onSecondaryContainer: colors.text,
        background: colors.background,
        onBackground: colors.text,
        surface: colors.surface,
        onSurface: colors.text,
        surfaceVariant: colors.surfaceRaised,
        onSurfaceVariant: colors.muted,
        outline: colors.border,
        outlineVariant: colors.border,
        error: colors.danger,
        errorContainer: colors.dangerSurface,
        elevation: {
          level0: 'transparent', level1: colors.navigation, level2: colors.surface,
          level3: colors.surface, level4: colors.surfaceRaised, level5: colors.surfaceRaised,
        },
      },
    };
  }, [isDark, colors]);

  return (
    <PaperProvider theme={theme}>
      <View style={[styles.app, { backgroundColor: colors.background }]}>
        <StatusBar {...legacyAndroidStatusBar} barStyle={isDark ? 'light-content' : 'dark-content'} />
        {loadingTheme || (!fontsLoaded && !fontError) ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} accessibilityLabel="Cargando GymApp" />
          </View>
        ) : children}
      </View>
    </PaperProvider>
  );
}

export default function AppProviders({ children }) {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <ThemedProviders>{children}</ThemedProviders>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
