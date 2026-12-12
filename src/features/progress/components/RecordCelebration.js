import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Portal } from 'react-native-paper';
import { useReducedMotion } from 'react-native-reanimated';
import { typography } from '../../../shared/theme/design';
import { formatWeight } from './progressLabels';

const DURATION = 5000;
const trophy = require('../../../../assets/record-trophy.png');
const colors = ['#FFD700', '#FFF1AB', '#FF9E34', '#FFFFFF', '#FFCB46'];

export function preloadTrophy() {
  if (Platform.OS === 'web') return;
  const uri = Image.resolveAssetSource(trophy)?.uri;
  if (uri?.startsWith('http')) Image.prefetch(uri).catch(() => {});
}

function confettiStyle(time, index, width, height) {
  const side = index % 2 ? 1 : -1;
  const start = (index * 17 % 61) / 1000;
  const peak = 0.19 + (index * 13 % 12) / 100;
  const end = 0.8 + (index * 31 % 21) / 100;
  const top = height * ((index * 19 % 17) - 5) / 100;
  const bottom = height + 20;
  const x = width * (0.04 + (index * 37 % 93) / 100);
  const drift = side * Math.min(width * 0.07, 36);
  const climb = peak - start;
  const fall = end - peak;
  const progress = (inputRange, outputRange) => time.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  return {
    backgroundColor: colors[index % colors.length],
    width: 4 + index % 4,
    height: 8 + index % 7,
    transform: [
      { translateX: progress(
        [start, peak, peak + fall * 0.28, peak + fall * 0.6, end],
        [width * (0.5 + side * 0.32), x, x + drift, x - drift, x + drift]
      ) },
      { translateY: progress(
        [start, start + climb * 0.35, start + climb * 0.7, peak, peak + fall * 0.2, peak + fall * 0.55, end],
        [bottom, top + (bottom - top) * 0.42, top + (bottom - top) * 0.09, top,
          top + (bottom - top) * 0.08, top + (bottom - top) * 0.46, bottom]
      ) },
      { rotate: progress([start, end], ['0deg', side * (710 + index * 13) + 'deg']) },
    ],
  };
}

function Trophy({ weight, size, onLoad, onError }) {
  const value = formatWeight(weight) + 'KG';
  const titleSize = size * 0.105;
  const weightSize = size * Math.min(0.124, 0.69 / value.length);
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Nuevo récord, ${formatWeight(weight)} kilogramos`}
      style={{ width: size, height: size }}>
      <Image source={trophy} resizeMode="contain" fadeDuration={0} style={styles.image}
        onLoad={onLoad} onError={onError} />
      <View style={styles.engraving}>
        <Text allowFontScaling={false} style={[styles.text, { fontSize: titleSize, lineHeight: titleSize }]}>
          {'NUEVO\nRECORD'}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1}
          style={[styles.text, { fontSize: weightSize, lineHeight: weightSize * 1.15 }]}>{value}</Text>
      </View>
    </View>
  );
}

export default function RecordCelebration({ record, onFinish }) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const time = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      const timer = setTimeout(onFinish, DURATION);
      return () => clearTimeout(timer);
    }
    const animation = Animated.timing(time, {
      toValue: 1, easing: Easing.linear, duration: DURATION, useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => { if (finished) onFinish(); });
    return () => animation.stop();
  }, [ready, time, reduced, onFinish]);

  const opacity = time.interpolate({ inputRange: [0, 0.06, 0.91, 1], outputRange: [0, 1, 1, 0] });
  const scale = time.interpolate({ inputRange: [0, 0.105, 0.15, 0.19, 0.91, 1], outputRange: [0.1, 1.08, 0.97, 1, 1, 0.88] });
  return (
    <Portal>
      <Animated.View pointerEvents="none" style={[styles.overlay, { opacity: !ready ? 0 : reduced ? 1 : opacity }]}>
        {ready && !reduced && Array.from({ length: 64 }, (_, i) =>
          <Animated.View key={i} style={[styles.piece, confettiStyle(time, i, width, height)]} />
        )}
        <Animated.View style={!reduced && { transform: [{ scale }] }}>
          <Trophy weight={record.weight} size={Math.min(width * 0.83, height * 0.68, 365)}
            onLoad={() => setReady(true)} onError={onFinish} />
        </Animated.View>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', backgroundColor: 'rgba(6, 9, 14, 0.63)' },
  piece: { position: 'absolute', left: 0, top: 0, borderRadius: 1 },
  image: { width: '100%', height: '100%' },
  engraving: { position: 'absolute', top: '14%', height: '37%', width: '100%', justifyContent: 'center', alignItems: 'center' },
  text: { fontFamily: typography.display.fontFamily, includeFontPadding: false, textAlign: 'center', color: '#000' },
});