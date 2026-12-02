import { useState } from 'react';
import { View } from 'react-native';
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

  const height = 128;
  const left = 34;
  const right = Math.max(left, width - 4);
  const top = 8;
  const bottom = height - 22;
  const points = series.points.map(({ date, x, y }) => ({
    date,
    x: left + x * (right - left),
    y: top + y * (bottom - top),
  }));
  const last = points[points.length - 1];
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const markers = points.length > 36 ? [last] : points;
  const center = (left + right) / 2;
  const middle = points.reduce((closest, point) => Math.abs(point.x - center) < Math.abs(closest.x - center) ? point : closest);
  const dates = Math.abs(middle.x - center) < (right - left) / 4 ? [points[0], middle, last] : [points[0], last];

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
                  stroke={colors.badge}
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
                fontFamily="sans-serif"
                fontSize={10}
              >
                {Number((series.max - fraction * (series.max - series.min)).toFixed(2))}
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
            {dates.map((point) => (
              <SvgText key={point.date} x={point.x} y={height - 5}
                textAnchor={point === points[0] ? 'start' : point === last ? 'end' : 'middle'}
                fill={colors.onBlue} fontFamily="sans-serif" fontSize={10}
              >
                {formatDate(point.date, { month: 'short', day: 'numeric' })}
              </SvgText>
            ))}
          </Svg>
        )}
      </View>
    </View>
  );
}
