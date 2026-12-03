import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { typography } from '../theme/design';
import { useAppTheme } from '../theme/ThemeContext';
import { AppIconButton } from './AppButtons';

export default function AppScreenHeader({ title, titleStyle, action, toolbar }) {
  const { isDark, colors, toggleTheme } = useAppTheme();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: colors.background }}>
      <View style={styles.inner}>
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <View style={[styles.mark, { backgroundColor: colors.primary }]}>
              <Icon name="dumbbell" size={18} color={colors.onPrimary} accessible={false} />
            </View>
            <Text style={[typography.section, styles.wordmark, { color: colors.text }]}>GymApp</Text>
          </View>
          <View style={styles.toolbar}>
            {toolbar}
            <AppIconButton
              icon={isDark ? 'weather-sunny' : 'weather-night'}
              label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              onPress={toggleTheme}
            />
          </View>
        </View>
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={[typography.display, styles.title, titleStyle, { color: colors.text }]}>{title}</Text>
          {action}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginBottom: 7 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  mark: { width: 32, height: 32, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  wordmark: { fontSize: 17, letterSpacing: -0.45 },
  toolbar: { flexDirection: 'row', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { flexShrink: 1 },
});
