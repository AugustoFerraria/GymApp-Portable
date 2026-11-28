import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { buildProgressPlot } from '../domain/progressPlot';

const HEIGHT = 288;
const TOP = 16;
const LEFT = 54;
const RIGHT = 18;
const PLOT_HEIGHT = 225;

function formatValue(value) {
  if (Number.isInteger(value)) return String(value);
  return String(Math.trunc(value * 10) / 10);
}

function getCurve(points) {
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    const midX = (prev.x + next.x) / 2;
    const midY = (prev.y + next.y) / 2;
    path += ` Q ${(prev.x + midX) / 2} ${prev.y} ${midX} ${midY}`;
    path += ` Q ${(next.x + midX) / 2} ${next.y} ${next.x} ${next.y}`;
  }
  return path;
}

function Marker({ point, label, color, isDark }) {
  const fill = point.failure ? (isDark ? '#FF6B62' : '#B91C1C') : color;
  return (
    <G>
      <Circle cx={point.x} cy={point.y} r={4} fill={fill} />
      {label && (
        <SvgText x={point.x} y={point.y + 19} fill={fill} textAnchor="middle" fontSize={12}>
          {formatValue(point.value)}
        </SvgText>
      )}
    </G>
  );
}

const Plot = memo(function Plot({ data, metric, width, isDark, animationKey }) {
  const plotWidth = width - LEFT - RIGHT;
  const plot = useMemo(() => buildProgressPlot(data, metric, plotWidth, PLOT_HEIGHT), [data, metric, plotWidth]);
  const curve = useMemo(() => plot && getCurve(plot.points), [plot]);
  const reveal = useRef(new Animated.Value(1)).current;
  const previous = useRef(null);

  useEffect(() => {
    const last = data[data.length - 1];
    const prev = previous.current;
    previous.current = { animationKey, length: data.length, entryId: last?.entryId };
    if (!prev?.entryId || prev.animationKey !== animationKey || data.length !== prev.length + 1 ||
        data[data.length - 2]?.entryId !== prev.entryId || !Number.isFinite(last?.[metric])) {
      reveal.setValue(1);
      return;
    }
    reveal.setValue(0);
    const animation = Animated.timing(reveal, { toValue: 1, duration: 450, useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [data, metric, reveal, animationKey]);

  if (!plot) return null;
  const { points, ticks, count, zeroY } = plot;
  const lastPoint = points[points.length - 1];
  const color = isDark ? '#FFF200' : '#756000';
  const axis = isDark ? '#C7C7AC' : '#55584A';
  const sparse = count <= Math.max(2, Math.floor(plotWidth / 34));
  const gridCount = Math.max(1, Math.min(count - 1, 6));

  return (
    <View style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT}>
        <Defs>
          <LinearGradient id="plotFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.24} />
            <Stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(${LEFT} ${TOP})`}>
          {ticks.map(({ y, value }, index) => (
            <G key={index}>
              <Line x1={0} y1={y} x2={plotWidth} y2={y} stroke={axis} strokeOpacity={0.3} strokeDasharray="6 4" />
              <SvgText x={-6} y={y + 4} textAnchor="end" fontSize={11} fill={axis}>
                {`${formatValue(value)}${metric === 'weight' ? ' kg' : ''}`}
              </SvgText>
            </G>
          ))}
          {Array.from({ length: gridCount + 1 }, (_, index) => {
            const x = plotWidth * index / gridCount;
            return <Line key={index} x1={x} x2={x} y1={0} y2={PLOT_HEIGHT} stroke={axis} strokeOpacity={0.2} strokeDasharray="6 4" />;
          })}
          {points.length > 1 && (
            <>
              <Path d={`${curve} L ${lastPoint.x} ${zeroY} L 0 ${zeroY} Z`} fill="url(#plotFill)" />
              <Path d={curve} fill="none" stroke={color} strokeWidth={2} />
            </>
          )}
          {points.slice(0, -1).map(point => (
            <Marker key={point.index} point={point} label={sparse} color={color} isDark={isDark} />
          ))}
        </G>
      </Svg>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
        opacity: reveal,
        transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [zeroY - lastPoint.y, 0] }) }],
      }]}>
        <Svg width={width} height={HEIGHT}>
          <G transform={`translate(${LEFT} ${TOP})`}>
            <Marker point={lastPoint} label color={color} isDark={isDark} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
});

export default function ProgressChart({ data, viewMode, periodSelector, emptyMessage, isDark, animationKey }) {
  const [width, setWidth] = useState(0);
  const metric = viewMode === 'Peso' ? 'weight' : 'reps';
  const hasData = useMemo(() => data.some(entry => Number.isFinite(entry?.[metric])), [data, metric]);
  return (
    <View
      onLayout={event => setWidth(Math.floor(event.nativeEvent.layout.width))}
      style={[styles.container, { backgroundColor: isDark ? 'rgba(70,77,79,0.42)' : 'rgba(229,231,235,0.65)' }]}
    >
      {hasData ? (
        <>
          {width > LEFT + RIGHT && <Plot data={data} metric={metric} width={width} isDark={isDark} animationKey={animationKey} />}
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
  container: { alignSelf: 'stretch', marginVertical: 16, borderRadius: 16 },
  empty: { textAlign: 'center', marginVertical: 16 },
});
