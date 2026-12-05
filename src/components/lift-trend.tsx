import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';

import { colors } from '@/constants/theme';
import type { LiftLoadMode, LiftTopSet } from '@/data/lift-progress';
import type { WorkoutLoadUnit } from '@/data/workout-settings';
import { useWorkoutSettings } from '@/hooks/use-workout-settings';
import { formatDate, formatWeightDate } from '@/utils/weight';
import { formatWorkoutLoad } from '@/utils/workout-load';

const plotHeight = 92;
const dateLineHeight = 15;
const pointSlot = 44;
const inset = pointSlot / 2;
const chartColor = '#A9C3FF';
const grid = [16, 43, 70];
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const headings = {
  weight: 'Top working set load',
  bodyweight: 'Top working set reps',
  'added-weight': 'Top working set added weight',
  assisted: 'Top working set assistance',
};

function repsLabel(reps: number) {
  return `${number.format(reps)} ${reps === 1 ? 'rep' : 'reps'}`;
}

function setLabel(point: LiftTopSet, mode: LiftLoadMode, unit: WorkoutLoadUnit, suffix: string) {
  if (mode === 'bodyweight') return repsLabel(point.value);
  const load = `${formatWorkoutLoad(point.value, unit)}${suffix}`;
  return point.reps ? `${load} × ${number.format(point.reps)}` : load;
}

function Plot({ topSets, mode, unit, suffix }: { topSets: LiftTopSet[]; mode: LiftLoadMode; unit: WorkoutLoadUnit; suffix: string }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const plotFrameHeight = plotHeight + Math.ceil(dateLineHeight * fontScale);
  const plotWidth = Math.max(width, topSets.length * pointSlot);
  const spacing = (plotWidth - inset * 2) / (topSets.length - 1);
  let min = topSets[0].value;
  let max = min;
  for (const { value } of topSets) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const points = [...topSets].reverse().map((point, index) => ({
    ...point,
    x: inset + spacing * index,
    y: max === min ? 43 : 16 + 54 * (max - point.value) / (max - min),
  }));
  const first = points[0];
  const last = points[points.length - 1];
  const middle = points[Math.floor(points.length / 2)];
  const path = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const shortDate = (date: string) => formatDate(date, { month: 'short', day: 'numeric' });

  return (
    <View style={{ minHeight: plotFrameHeight }} onLayout={(event) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (nextWidth > 0) setWidth(nextWidth);
    }}>
      {width > 0 && (
        <ScrollView
          horizontal
          nestedScrollEnabled
          scrollEnabled={plotWidth > width}
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: plotWidth - width, y: 0 }}
        >
          <View style={{ width: plotWidth }}>
            <View style={styles.plot}>
              <Svg width={plotWidth} height={plotHeight} aria-hidden>
                {grid.map((y) => (
                  <Line key={y} x1={inset} x2={last.x} y1={y} y2={y} stroke="#385483" strokeDasharray="3 4" />
                ))}
                <Polygon points={`${first.x},84 ${path} ${last.x},84`} fill={chartColor} opacity={0.14} />
                <Polyline points={path} fill="none" stroke={chartColor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                {points.map((point) => (
                  <Circle key={point.workoutId} cx={point.x} cy={point.y} r={3.5} fill={chartColor} stroke={colors.highlight} strokeWidth={1} />
                ))}
              </Svg>
              {points.map((point) => (
                <Link key={point.workoutId} href={{ pathname: '/workout-summary', params: { workoutId: point.workoutId } }} push asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`View ${point.workoutName}, ${formatDate(point.date)}, ${setLabel(point, mode, unit, suffix)}`}
                    style={StyleSheet.flatten([styles.chartTarget, { left: point.x - inset }])}
                  />
                </Link>
              ))}
            </View>
            <View style={styles.dates}>
              <Text style={styles.date}>{shortDate(first.date)}</Text>
              {points.length > 3 && middle.date !== first.date && middle.date !== last.date && (
                <Text style={styles.date}>{shortDate(middle.date)}</Text>
              )}
              {last.date !== first.date && <Text style={styles.date}>{shortDate(last.date)}</Text>}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

export function LiftTrend({ topSets, mode, perHand }: { topSets: LiftTopSet[]; mode: LiftLoadMode; perHand?: boolean }) {
  const { settings: { loadUnit } } = useWorkoutSettings();
  const latest = topSets[0];
  const first = topSets.at(-1);
  if (!latest || !first) return null;

  const suffix = mode === 'added-weight' ? ' added' : mode === 'assisted' ? ' assistance' : perHand ? ' per hand' : '';
  const change = latest.value - first.value;
  const changeLabel = `${change > 0 ? '+' : ''}${mode === 'bodyweight' ? `${number.format(change)} reps` : formatWorkoutLoad(change, loadUnit)}`;
  const latestDate = formatDate(latest.date, { month: 'short', day: 'numeric' });
  const latestDetail = latest.reps && mode !== 'bodyweight' ? `${latestDate} · ${repsLabel(latest.reps)}` : latestDate;

  return (
    <View style={styles.section}>
      {topSets.length > 1 && (
        <View style={styles.trend}>
          <Text accessibilityRole="header" style={styles.eyebrow}>{headings[mode]}</Text>
          <View style={styles.metrics}>
            <Text style={styles.metric}>{mode === 'bodyweight' ? repsLabel(latest.value) : `${formatWorkoutLoad(latest.value, loadUnit)}${suffix}`}</Text>
            <Text style={styles.change}>{changeLabel}</Text>
          </View>
          <Text style={styles.metricDetail}>{latestDetail}</Text>
          <Plot topSets={topSets} mode={mode} unit={loadUnit} suffix={suffix} />
        </View>
      )}
      <View style={styles.recent}>
        {topSets.length > 1 && <Text accessibilityRole="header" style={styles.heading}>Recent top sets</Text>}
        {topSets.slice(0, 4).map((point) => (
          <Link key={point.workoutId} href={{ pathname: '/workout-summary', params: { workoutId: point.workoutId } }} push asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`View workout, ${point.workoutName}, ${formatDate(point.date)}, ${setLabel(point, mode, loadUnit, suffix)}`}
              style={styles.row}
            >
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{formatWeightDate(point.date)}</Text>
                <Text style={styles.rowDetail}>{point.workoutName}</Text>
              </View>
              <Text style={styles.rowValue}>{setLabel(point, mode, loadUnit, suffix)}  <Text aria-hidden>›</Text></Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  trend: { padding: 16, gap: 8, borderRadius: 20, backgroundColor: colors.highlight },
  eyebrow: { color: colors.onBlue, fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase' },
  metrics: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  metric: { color: colors.text, fontSize: 23, lineHeight: 32, fontWeight: '700' },
  change: { color: colors.onBlue, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  metricDetail: { color: colors.onBlue, fontSize: 13, lineHeight: 18 },
  plot: { position: 'relative', height: plotHeight },
  chartTarget: { position: 'absolute', top: 0, bottom: 0, width: pointSlot },
  dates: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  date: { color: colors.onBlue, fontSize: 11, lineHeight: dateLineHeight, fontWeight: '500' },
  recent: { gap: 8 },
  heading: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 12, backgroundColor: colors.surface,
  },
  rowCopy: { flex: 1, gap: 3 },
  rowTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  rowValue: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500', textAlign: 'right', flexShrink: 1 },
});
