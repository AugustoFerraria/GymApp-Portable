import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ScrollView,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { AppButton } from '../../../shared/components/AppButtons';

export default function ExerciseForm({
  name,
  description,
  onChangeName,
  onChangeDescription,
  onSubmit,
  submitLabel,
  namePlaceholder,
  inputHeight,
  disabled = false,
  children,
}) {
  const { colors } = useAppTheme();

  const bgScreen = colors.background;
  const inputBg = colors.surfaceRaised;
  const textColor = colors.text;
  const placeholderColor = colors.muted;
  const borderColor = colors.border;
  const inputSizeStyle = inputHeight
    ? { height: inputHeight }
    : styles.autoHeightInput;

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: bgScreen }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        <TextInput
          placeholder={namePlaceholder}
          placeholderTextColor={placeholderColor}
          value={name}
          onChangeText={onChangeName}
          style={[
            styles.input,
            inputSizeStyle,
            typography.body,
            { backgroundColor: inputBg, borderColor, color: textColor },
          ]}
        />
        <TextInput
          placeholder="Descripción (opcional)"
          placeholderTextColor={placeholderColor}
          value={description}
          onChangeText={onChangeDescription}
          multiline
          style={[
            styles.input,
            styles.autoHeightInput,
            { minHeight: inputHeight ?? 44 },
            typography.body,
            { backgroundColor: inputBg, borderColor, color: textColor },
          ]}
        />
        {children}
        <AppButton
          label={submitLabel}
          onPress={onSubmit}
          disabled={disabled}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flexGrow: 1, padding: 16, justifyContent: 'center', width: '100%', maxWidth: 600, alignSelf: 'center' },
  input: {
    borderWidth: 1,
    marginBottom: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    fontSize: 16,
  },
  autoHeightInput: {
    paddingVertical: 10,
  },
});