import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { typography } from '../theme/design';
import { useAppTheme } from '../theme/ThemeContext';
import { AppIconButton } from './AppButtons';

export default function AppSheet({ visible, title, onDismiss, children, dismissible = true }) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const dismiss = () => {
    if (dismissible) onDismiss();
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent
      animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={dismiss}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={dismiss} />
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          accessibilityViewIsModal
          onAccessibilityEscape={dismiss}
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[typography.title, styles.title, { color: colors.text }]}>{title}</Text>
            <AppIconButton label="Cerrar" icon="close" disabled={!dismissible} onPress={dismiss} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { width: '100%', maxWidth: 600, maxHeight: '92%', borderWidth: 1, borderTopLeftRadius: 23, borderTopRightRadius: 23 },
  handle: { width: 34, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 9 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingLeft: 18, paddingRight: 8, marginTop: 4, marginBottom: 4 },
  title: { flexShrink: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 18 },
});
