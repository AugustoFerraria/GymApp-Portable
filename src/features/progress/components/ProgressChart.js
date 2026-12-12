import React, { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import Animated, {
  cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useDerivedValue,
  useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Stop, Text as SvgText } from 'react-native-svg';
import { typography } from '../../../shared/theme/design';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { buildProgressPlot } from '../domain/progressPlot';
import { getBestProgress, getCalendarDaysSince } from '../domain/bestProgress';
import { formatProgressDate, formatWeight } from './progressLabels';

const HEIGHT = 210;
const TRIPLE_TAP_MS = 600;
const TOP = 8;
const LEFT = 40;
const RIGHT = 24;
const PLOT_HEIGHT = 185;
const AnimatedPath = Animated.createAnimatedComponent(Path);
function scaleReadout({ fontSize, lineHeight, ...style }) {
  return { ...style, fontSize: fontSize * 0.75, lineHeight: lineHeight * 0.75};
}

const readoutType = {
  value: scaleReadout(typography.value),
  unit: scaleReadout(typography.medium),
  age: scaleReadout(typography.section),
  caption: scaleReadout(typography.meta),
};

function curveSegment(x1, y1, x2, y2) {
  'worklet';
  const center = (x1 + x2) / 2;
  return ` C ${center} ${y1} ${center} ${y2} ${x2} ${y2}`;
}

function Marker({ point, selected, isBest, color, surface, labelColor, radius }) {
  const { x, y, value, failure } = point;
  const fill = failure || selected || isBest ? color : surface;
  const diamond = radius + 1;
  return (
    <G>
      {selected && <Circle cx={x} cy={y} r={radius + 5} fill={color} fillOpacity={0.22} />}
      {failure ? (
        <Polygon points={`${x},${y - diamond} ${x + diamond},${y} ${x},${y + diamond} ${x - diamond},${y}`}
          fill={fill} stroke={color} strokeWidth={1.2} />
      ) : (
        <Circle cx={x} cy={y} r={radius} fill={fill} stroke={color} strokeWidth={1.2} />
      )}
      <SvgText x={x} y={y + 15} textAnchor="middle" fontSize={10} fontFamily={typography.meta.fontFamily} fill={labelColor}>
        {formatWeight(value)}
      </SvgText>
    </G>
  );
}

const Plot = memo(function Plot({ points, ticks, width, activeIndex, bestIndex, colors, rise }) {
  const plotWidth = width - LEFT - RIGHT;
  const lastPoint = points.at(-1);
  const previousPoint = points.at(-2);
  const historyPath = useMemo(() => {
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i++) {
      path += curveSegment(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
    }
    return path;
  }, [points]);

  const { x: lastX, y: lastY } = lastPoint;
  const { x: startX, y: startY } = previousPoint ?? lastPoint;
  const movingY = useDerivedValue(() => PLOT_HEIGHT + (lastY - PLOT_HEIGHT) * rise.value);
  const tail = useDerivedValue(() => `M ${startX} ${startY}` + curveSegment(startX, startY, lastX, movingY.value));
  const tailProps = useAnimatedProps(() => ({ d: tail.value }));
  const fillProps = useAnimatedProps(() => ({ d: `${tail.value} L ${lastX} ${PLOT_HEIGHT} L ${startX} ${PLOT_HEIGHT} Z` }));
  const markerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: movingY.value - lastY }] }));
  const radius = points.length > 35 ? 2.1 : 3.6;

  return (
    <View pointerEvents="none" accessible={false} style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT}>
        <Defs>
          <LinearGradient id="progress-area" x1={0} x2={0} y1={0} y2={PLOT_HEIGHT} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={colors.chartLine} stopOpacity={0.23} />
            <Stop offset="100%" stopColor={colors.chartLine} stopOpacity={0.018} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(${LEFT} ${TOP})`}>
          {ticks.map(({ y, value }, index) => (
            <G key={index}>
              <Line x1={0} y1={y} x2={plotWidth} y2={y} stroke={colors.border} strokeWidth={1} />
              <SvgText x={-7} y={y + 3} textAnchor="end" fontSize={10} fontFamily={typography.meta.fontFamily} fill={colors.muted}>
                {formatWeight(value)}
              </SvgText>
            </G>
          ))}
          {points.length > 2 && (
            <>
              <Path d={`${historyPath} L ${startX} ${PLOT_HEIGHT} L 0 ${PLOT_HEIGHT} Z`} fill="url(#progress-area)" />
              <Path d={historyPath} fill="none" stroke={colors.chartLine} strokeWidth={2.2} />
            </>
          )}
          {previousPoint && (
            <>
              <AnimatedPath animatedProps={fillProps} fill="url(#progress-area)" />
              <AnimatedPath animatedProps={tailProps} fill="none" stroke={colors.chartLine} strokeWidth={2.2} />
            </>
          )}
          {points.slice(0, -1).map(point => (
            <Marker key={point.index} point={point} selected={point.index === activeIndex} isBest={point.index === bestIndex}
              color={point.failure ? colors.failure : colors.chartLine} surface={colors.surface} labelColor={colors.text} radius={radius} />
          ))}
        </G>
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, markerStyle]}>
        <Svg width={width} height={HEIGHT}>
          <G transform={`translate(${LEFT} ${TOP})`}>
            <Marker point={lastPoint} selected={lastPoint.index === activeIndex} isBest={lastPoint.index === bestIndex}
              color={lastPoint.failure ? colors.failure : colors.chartLine} surface={colors.surface} labelColor={colors.text} radius={radius} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
});

function PointTooltip({ entry, point, width, colors }) {
  const tooltipWidth = Math.min(width, 174);
  const left = Math.max(0, Math.min(width - tooltipWidth, LEFT + point.x - tooltipWidth / 2));
  const y = TOP + point.y;
  const position = y < HEIGHT / 2 ? { top: y + 20 } : { bottom: HEIGHT - y + 10 };

  return (
    <View pointerEvents="none" style={[styles.tooltip, { width: tooltipWidth, left, backgroundColor: colors.background, borderColor: colors.border }, position]}>
      <Text style={[typography.button, { color: colors.text }]}>{formatWeight(entry.weight)} kg</Text>
      <Text style={[typography.meta, { color: colors.muted }]}>{formatProgressDate(entry.date, 'full')}</Text>
      <Text style={[typography.meta, { color: entry.failure ? colors.failure : colors.muted }]}>
        {entry.reps} reps{entry.failure ? ' · Al fallo' : ''}
      </Text>
    </View>
  );
}

function recordAge(days) {
  if (days === null) return 'Sin fecha';
  if (days < 0) return 'Fecha futura';
  if (days === 0) return 'Hoy';
  return days === 1 ? 'Hace 1 día' : `Hace ${days} días`;
}

export default function ProgressChart({ data, periodSelector, emptyMessage, animationKey, pendingEntry }) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [selection, setSelection] = useState(null);
  const rise = useSharedValue(1);
  const [showReps, setShowReps] = useState(false);
  const taps = useRef([]);
  // La clave del gráfico cambia con el ejercicio. Al salir de Progreso también se reinicia.
  useFocusEffect(useCallback(() => () => {
    taps.current = [];
    setShowReps(false);
    setSelection(null);
  }, []));

  const hasReps = useMemo(() => data.some(entry => Number.isFinite(entry.reps)), [data]);
  const metric = showReps && hasReps ? 'reps' : 'weight';
  const entries = useMemo(() => data.filter(entry => Number.isFinite(entry[metric])), [data, metric]);
  const bestRecord = useMemo(() => getBestProgress(entries, metric), [entries, metric]);
  const bestIndex = useMemo(() => bestRecord ? entries.findIndex(entry => entry.entryId === bestRecord.entryId) : -1, [entries, bestRecord]);
  const first = entries[0];
  const latest = entries.at(-1);

  const plot = useMemo(() => {
    const plotWidth = width - LEFT - RIGHT;
    const geometry = buildProgressPlot(entries, metric, plotWidth, PLOT_HEIGHT);
    if (!geometry) return null;
    return {
      ticks: geometry.ticks,
      points: geometry.points.map(point => ({
        ...point,
        x: geometry.count === 1 ? plotWidth / 2 : point.index / (geometry.count - 1) * plotWidth,
      })),
    };
  }, [entries, width, metric]);

  useLayoutEffect(() => {
    taps.current = [];
    const savedId = pendingEntry.current;
    pendingEntry.current = null;
    if (savedId && savedId === latest?.entryId) {
      setSelection(null);
      rise.value = reduceMotion ? 1 : 0;
      if (!reduceMotion) rise.value = withTiming(1, { duration: 2500, easing: Easing.out(Easing.cubic) });
    } else {
      rise.value = 1;
    }
    return () => cancelAnimation(rise);
  }, [animationKey, latest, metric, pendingEntry, reduceMotion, rise]);

  const isInspecting = selection?.scope === animationKey;
  const selectedId = isInspecting ? selection.id : latest?.entryId;
  const pointPosition = plot?.points.findIndex(point => entries[point.index].entryId === selectedId) ?? -1;
  const activePoint = plot?.points[pointPosition] ?? plot?.points.at(-1);
  const active = activePoint ? entries[activePoint.index] : latest;

  function selectPoint(point, toggle = false) {
    const id = entries[point.index].entryId;
    setSelection(current => toggle && current?.scope === animationKey && current.id === id
      ? null
      : { scope: animationKey, id });
  }

  function toggleMetric() {
    taps.current = [];
    setSelection(null);
    setShowReps(current => !current);
  }

  function inspectPoint({ nativeEvent }) {
    if (hasReps) {
      const now = Date.now();
      taps.current = taps.current.filter(time => now - time <= TRIPLE_TAP_MS);
      taps.current.push(now);
      if (taps.current.length === 3) {
        toggleMetric();
        return;
      }
    }
    const x = nativeEvent.locationX ?? nativeEvent.offsetX;
    if (!Number.isFinite(x)) return;
    const location = x - LEFT;
    let closest = plot.points[0];
    for (const point of plot.points) {
      if (Math.abs(point.x - location) < Math.abs(closest.x - location)) closest = point;
    }
    selectPoint(closest, true);
  }

  function moveSelection(direction) {
    const index = Math.max(0, Math.min(plot.points.length - 1, (pointPosition < 0 ? plot.points.length - 1 : pointPosition) + direction));
    selectPoint(plot.points[index]);
  }

  function inspectWithKeyboard(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveSelection(event.key === 'ArrowRight' ? 1 : -1);
  }

  const firstDate = first && formatProgressDate(first.date);
  const lastDate = latest && formatProgressDate(latest.date);
  const recordDescription = active && `${formatProgressDate(active.date, 'full')} · ${active.reps} reps${active.failure ? ' · Al fallo' : ''}`;
  const bestDays = getCalendarDaysSince(bestRecord?.date);

  return (
    <View style={[styles.card, { backgroundColor: colors.chartSurface, borderColor: colors.border }]}>
      {bestRecord && (
        <View style={styles.readouts}>
          <View style={styles.metric}>
            <View style={styles.recordLabel}>
              <Icon name="trophy-outline" size={15 * 0.85} color={colors.accent} accessible={false} />
              <Text style={[readoutType.caption, styles.value, { color: colors.muted }]}>Mejor registro</Text>
            </View>
            <View style={styles.weight}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[readoutType.value, styles.value, { color: colors.text }]}>{formatWeight(bestRecord[metric])}</Text>
              <Text style={[readoutType.unit, { color: colors.muted }]}>{metric === 'reps' ? 'reps' : 'kg'}</Text>
            </View>
          </View>
          <View style={[styles.age, { borderLeftColor: colors.border }]}>
            <Text style={[readoutType.age, styles.ageText, { color: colors.accent }]}>{recordAge(bestDays)}</Text>
            {bestDays !== null && (
              <Text style={[readoutType.caption, styles.ageText, { color: colors.muted }]}>{formatProgressDate(bestRecord.date, 'full')}</Text>
            )}
          </View>
        </View>
      )}
      {active ? (
        <>
          <View style={styles.plot} onLayout={({ nativeEvent }) => setWidth(Math.floor(nativeEvent.layout.width))}>
            {plot && (
              <>
                <Plot {...plot} width={width} activeIndex={activePoint.index} bestIndex={bestIndex} colors={colors} rise={rise} />
                <Pressable style={StyleSheet.absoluteFill}
                  onPress={inspectPoint}
                  onKeyDown={Platform.OS === 'web' ? inspectWithKeyboard : undefined}
                  accessibilityRole="adjustable"
                  accessibilityLabel={metric === 'reps' ? 'Gráfico de repeticiones' : 'Gráfico de peso'}
                  accessibilityHint={hasReps ? 'Tocá tres veces rápido para alternar entre peso y repeticiones.' : undefined}
                  accessibilityValue={{ text: `${formatWeight(active.weight)} kg, ${recordDescription}` }}
                  accessibilityActions={[
                    { name: 'increment', label: 'Siguiente registro' }, { name: 'decrement', label: 'Registro anterior' },
                    ...(hasReps ? [{ name: 'toggleMetric', label: metric === 'reps' ? 'Ver peso' : 'Ver repeticiones' }] : []),
                  ]}
                  onAccessibilityAction={({ nativeEvent }) => nativeEvent.actionName === 'toggleMetric'
                    ? toggleMetric() : moveSelection(nativeEvent.actionName === 'increment' ? 1 : -1)}
                />
                {isInspecting && pointPosition >= 0 && <PointTooltip entry={active} point={activePoint} width={width} colors={colors} />}
              </>
            )}
          </View>
          <View style={[styles.dates, firstDate === lastDate && styles.singleDate]}>
            <Text style={[typography.meta, { color: colors.muted }]}>{firstDate}</Text>
            {firstDate !== lastDate && <Text style={[typography.meta, { color: colors.muted }]}>{lastDate}</Text>}
          </View>
          {periodSelector && <View style={styles.periodSelector}>{periodSelector}</View>}
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={[typography.section, { color: colors.text }]}>Evolución del peso</Text>
          <Text style={[typography.body, styles.emptyMessage, { color: colors.muted }]}>{emptyMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 13, marginTop: 12 },
  readouts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 9, paddingHorizontal: 15 },
  metric: { flex: 1 },
  recordLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  weight: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { flexShrink: 1 },
  age: { maxWidth: '52%', flexShrink: 1, alignItems: 'flex-end', paddingLeft: 12, paddingVertical: 3, borderLeftWidth: 1 },
  ageText: { textAlign: 'right' },
  plot: { height: HEIGHT, marginTop: 7 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: LEFT, paddingRight: RIGHT },
  singleDate: { justifyContent: 'center' },
  periodSelector: { marginTop: 9 },
  tooltip: { position: 'absolute', zIndex: 1, borderWidth: 1, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  empty: { minHeight: 103, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, gap: 5 },
  emptyMessage: { textAlign: 'center' },
});