import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { chartSeries, formatDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entries: WeightEntry[];
  unit: WeightUnit;
  through: string;
};

const ticks = [0, 0.5, 1];
const trendColor = '#96B7FF';
const gridColor = '#49649F';

export function WeightChart({ entries, unit, through }: Props) {
  const [width, setWidth] = useState(0);
  const series = chartSeries(entries, unit, through);
  if (!series) return null;

  const height = 128;
  const left = 35;
  const right = width - 6;
  const plotWidth = right - left;
  const top = 10;
  const bottom = 108;
  const points = series.points.map(({ date, x, y }) => ({
    date,
    x: left + x * plotWidth,
    y: top + y * (bottom - top),
  }));
  const first = points[0];
  const last = points[points.length - 1];
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const markers = points.length > 36 ? [last] : points;
  const showLatestDate = last.x >= left + plotWidth * 0.75;
  const finalLabelX = showLatestDate ? last.x : right;
  const dates = [
    { date: series.startDate, x: left, anchor: 'start' },
    { date: series.middleDate, x: left + plotWidth / 2, anchor: 'middle' },
    { date: showLatestDate ? last.date : series.endDate, x: finalLabelX, anchor: finalLabelX > width - 26 ? 'end' : 'middle' },
  ] as const;

  return (
    <View
      style={{ height }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Weight over time in ${unit}. ${entries.length} weigh-ins.`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {plotWidth > 0 && (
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
                stroke={gridColor}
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
              fontWeight="500"
            >
              {Number((series.max - fraction * (series.max - series.min)).toFixed(2))}
            </SvgText>
          ))}
          <Polygon
            points={`${first.x},${bottom} ${line} ${last.x},${bottom}`}
            fill={trendColor}
            opacity={0.14}
          />
          <Polyline
            points={line}
            fill="none"
            stroke={trendColor}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {markers.map((point) => (
            <Circle
              key={point.date}
              cx={point.x}
              cy={point.y}
              r={point === last ? 4 : 2.5}
              fill={trendColor}
              stroke={colors.highlight}
              strokeWidth={1.2}
            />
          ))}
          {dates.filter((_, index) => index !== 1 || plotWidth >= 120).map(({ date, x, anchor }) => (
            <SvgText
              key={date}
              x={x}
              y={height - 4}
              textAnchor={anchor}
              fill={colors.onBlue}
              fontFamily="sans-serif"
              fontSize={10}
              fontWeight="500"
            >
              {formatDate(date, { month: 'short', day: 'numeric' })}
            </SvgText>
          ))}
        </Svg>
      )}
    </View>
  );
}
