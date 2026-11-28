import React, { memo, useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useDerivedValue,
  useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { buildProgressPlot } from '../domain/progressPlot';

const HEIGHT = 320;
const TOP = 26;
const LEFT = 64;
const PLOT_HEIGHT = 225;
const FADE_MS = 500;
const RISE_MS = 1500;
const AnimatedPath = Animated.createAnimatedComponent(Path);

function formatTick(value, step) {
  const decimals = step > 0 ? Math.max(1, Math.ceil(-Math.log10(step))) : 1;
  return String(Number(value.toFixed(Math.min(decimals, 15))));
}

function curveSegment(x1, y1, x2, y2) {
  'worklet';
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  return ` Q ${(x1 + midX) / 2} ${y1} ${midX} ${midY} Q ${(x2 + midX) / 2} ${y2} ${x2} ${y2}`;
}

function Marker({ point, plotWidth }) {
  const fill = point.failure ? '#FF3B30' : '#FFF200';
  const stroke = point.failure ? '#B91C1C' : '#FFD700';
  const label = String(point.value);
  const nearRightEdge = plotWidth - point.x < label.length * 3.5;
  return (
    <G>
      <Circle cx={point.x} cy={point.y} r={6} fill={fill} stroke={stroke} strokeWidth={2} />
      <SvgText x={point.x} y={point.y + 22} fill={fill} textAnchor={nearRightEdge ? 'end' : 'middle'} fontSize={12} fontWeight="bold">
        {label}
      </SvgText>
    </G>
  );
}

const Plot = memo(function Plot({ plot, width, metric, opacity, rise }) {
  const { points, ticks } = plot;
  const plotWidth = width - LEFT;
  const verticalGrid = useMemo(() => points.map(({ x }) => `M ${x} -16 V ${PLOT_HEIGHT}`).join(' '), [points]);
  const lastPoint = points[points.length - 1];
  const previousPoint = points[points.length - 2];
  const historyPath = useMemo(() => {
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i++) {
      path += curveSegment(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
    }
    return path;
  }, [points]);

  // La curva y el punto comparten la misma altura animada. El trazado histórico es estático.
  const lastX = lastPoint.x;
  const lastY = lastPoint.y;
  const startX = previousPoint?.x ?? lastX;
  const startY = previousPoint?.y ?? lastY;
  const movingY = useDerivedValue(() => PLOT_HEIGHT + (lastY - PLOT_HEIGHT) * rise.value);
  const tail = useDerivedValue(() =>
    `M ${startX} ${startY}` + curveSegment(startX, startY, lastX, movingY.value));
  const lineProps = useAnimatedProps(() => ({ d: tail.value, opacity: opacity.value }));
  const fillProps = useAnimatedProps(() => ({
    d: `${tail.value} L ${lastX} ${PLOT_HEIGHT} L ${startX} ${PLOT_HEIGHT} Z`,
    opacity: opacity.value,
  }));
  const markerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: movingY.value - lastY }],
  }));
  const color = '#F3F319';
  const tickStep = Math.abs(ticks[0].value - ticks[1].value);

  return (
    <View style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT}>
        <Defs>
          <LinearGradient id="plotFill" gradientUnits="userSpaceOnUse" x1={0} y1={-16} x2={0} y2={284}>
            <Stop offset="0%" stopColor="rgba(243,243,25,0.2)" stopOpacity={1} />
            <Stop offset="100%" stopColor={color} stopOpacity={0.1} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(${LEFT} ${TOP})`}>
          {ticks.map(({ y, value }, index) => (
            <G key={index}>
              <Line x1={0} y1={y} x2={plotWidth} y2={y} stroke={color} strokeOpacity={0.3} strokeDasharray="6 4" />
              <SvgText x={-12} y={y} textAnchor="end" fontSize={12} fill={color} fillOpacity={0.8}>
                {`${index === 0 || index === ticks.length - 1 ? value : formatTick(value, tickStep)}${metric === 'weight' ? 'kg' : ''}`}
              </SvgText>
            </G>
          ))}
          <Path d={verticalGrid} fill="none" stroke={color} strokeOpacity={0.3} strokeDasharray="6 4" />
          {points.length > 2 && (
            <>
              <Path d={`${historyPath} L ${startX} ${PLOT_HEIGHT} L 0 ${PLOT_HEIGHT} Z`} fill="url(#plotFill)" />
              <Path d={historyPath} fill="none" stroke={color} strokeOpacity={0.2} strokeWidth={3} />
            </>
          )}
          {previousPoint && (
            <>
              <AnimatedPath animatedProps={fillProps} fill="url(#plotFill)" />
              <AnimatedPath animatedProps={lineProps} fill="none" stroke={color} strokeOpacity={0.2} strokeWidth={3} />
            </>
          )}
          {points.slice(0, -1).map(point => (
            <Marker key={point.index} point={point} plotWidth={plotWidth} />
          ))}
        </G>
      </Svg>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, markerStyle]}>
        <Svg width={width} height={HEIGHT}>
          <G transform={`translate(${LEFT} ${TOP})`}>
            <Marker point={lastPoint} plotWidth={plotWidth} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
});

export default function ProgressChart({ data, viewMode, periodSelector, emptyMessage, isDark, animationKey, pendingEntry }) {
  const [width, setWidth] = useState(0);
  const metric = viewMode === 'Peso' ? 'weight' : 'reps';
  const plot = useMemo(() => buildProgressPlot(data, metric, width - LEFT, PLOT_HEIGHT), [data, metric, width]);
  const opacity = useSharedValue(1);
  const rise = useSharedValue(1);
  useLayoutEffect(() => {
    const savedId = pendingEntry.current;
    pendingEntry.current = null;
    if (savedId && savedId === data[data.length - 1]?.entryId) {
      opacity.value = 0;
      rise.value = 0;
      const easing = Easing.inOut(Easing.ease);
      opacity.value = withTiming(1, { duration: FADE_MS, easing });
      rise.value = withDelay(FADE_MS, withTiming(1, { duration: RISE_MS, easing }));
    } else {
      opacity.value = 1;
      rise.value = 1;
    }
    return () => { cancelAnimation(opacity); cancelAnimation(rise); };
  }, [animationKey, data, metric, pendingEntry, opacity, rise]);
  return (
    <View
      onLayout={event => setWidth(Math.floor(event.nativeEvent.layout.width))}
      style={[styles.container, { backgroundColor: isDark ? 'rgba(70,77,79,0.42)' : 'rgba(229,231,235,0.65)' }]}
    >
      {plot ? (
        <>
          <Plot plot={plot} metric={metric} width={width} opacity={opacity} rise={rise} />
          {periodSelector}
        </>
      ) : (
        <Text style={[styles.empty, { color: isDark ? '#9AA4B2' : '#666' }]}>
          {emptyMessage ?? 'No hay datos disponibles'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'stretch', marginVertical: 16, marginRight: 8, borderRadius: 16 },
  empty: { textAlign: 'center', marginVertical: 16 },
});
