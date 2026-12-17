import { useRef } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { Alert } from '../../../shared/feedback/appAlert';
import { AppButton, AppIconButton } from '../../../shared/components/AppButtons';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { atlasEntry, atlasUrl } from '../domain/atlas';

async function openGuide(url) {
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    const browser = require('expo-web-browser');
    await browser.openBrowserAsync(url, { showTitle: true, enableBarCollapsing: true });
  } catch {
    await Linking.openURL(url);
  }
}

export default function AtlasButton({ exercise, compact = false }) {
  const { colors } = useAppTheme();
  const opening = useRef(false);
  const entry = atlasEntry(exercise);
  const url = atlasUrl(exercise);
  if (!url) return null;
  const show = async () => {
    if (opening.current) return;
    opening.current = true;
    try {
      await openGuide(url);
    } catch {
      Alert.alert('Mapa muscular', 'No se pudo abrir la guía. Revisá tu conexión y el navegador.');
    } finally {
      opening.current = false;
    }
  };
  const label = 'Ver ejecución en 3D de ' + entry.name;
  if (compact) return <AppIconButton icon="cube-outline" label={label} iconColor={colors.accent} onPress={show} />;
  return (
    <View style={{ gap: 6 }}>
      <AppButton label="Ver ejecución en 3D" accessibilityLabel={label} icon="cube-outline"
        variant="secondary" onPress={show} />
      <Text style={[typography.meta, { color: colors.muted }]}>
        {entry.name} · {entry.gear}{exercise.muscleOverride ? ' · La guía muestra los músculos de referencia. Conservás tu selección personal.' : ''}
      </Text>
    </View>
  );
}