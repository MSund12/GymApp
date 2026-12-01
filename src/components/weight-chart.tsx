import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { chartSeries, formatDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entries: WeightEntry[];
  unit: WeightUnit;
};

const ticks = [0, 0.5, 1];

export function WeightChart({ entries, unit }: Props) {
  const [width, setWidth] = useState(0);
  const series = chartSeries(entries, unit);
  if (!series || series.points.length < 2) return null;

  const height = 110;
  const left = 42;
  const right = Math.max(left, width - 4);
  const top = 8;
  const bottom = height - 5;
  const points = series.points.map(({ date, x, y }) => ({
    date,
    x: left + x * (right - left),
    y: top + y * (bottom - top),
  }));
  const last = points[points.length - 1];
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const markers = points.length > 36 ? [last] : points;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Weight over time in ${unit}. ${entries.length} weigh-ins.`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={{ height }}>
        {width > left + 4 && (
          <Svg width={width} height={height} aria-hidden>
            {ticks.map((fraction) => {
              const y = top + fraction * (bottom - top);
              return (
                <Line
                  key={fraction}
                  x1={left}
                  x2={right}
                  y1={y}
                  y2={y}
                  stroke={colors.border}
                  strokeDasharray="3 4"
                />
              );
            })}
            {ticks.map((fraction) => (
              <SvgText
                key={fraction}
                x={0}
                y={top + fraction * (bottom - top) + 3}
                fill={colors.onBlue}
                fontSize={10}
              >
                {(series.max - fraction * (series.max - series.min)).toFixed(1)}
              </SvgText>
            ))}
            <Polygon
              points={`${left},${bottom} ${line} ${right},${bottom}`}
              fill={colors.accent}
              opacity={0.14}
            />
            <Polyline
              points={line}
              fill="none"
              stroke={colors.accent}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {markers.map((point) => (
              <Circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r={point === last ? 3.5 : 2.5}
                fill={colors.accent}
                stroke={colors.highlight}
              />
            ))}
          </Svg>
        )}
      </View>
      <View style={styles.dates}>
        <Text style={styles.date}>{formatDate(points[0].date)}</Text>
        <Text style={[styles.date, styles.endDate]}>{formatDate(last.date)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 42, gap: 8, paddingTop: 2 },
  date: { flexShrink: 1, color: colors.onBlue, fontSize: 11 },
  endDate: { textAlign: 'right' },
});
