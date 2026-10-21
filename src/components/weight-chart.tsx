import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import { colors } from "@/constants/theme";
import {
  chartSeries,
  formatDate,
  type WeightEntry,
  type WeightUnit,
} from "@/utils/weight";

export function WeightChart({
  entries,
  unit,
}: {
  entries: WeightEntry[];
  unit: WeightUnit;
}) {
  const [width, setWidth] = useState(0);
  const series = chartSeries(entries, unit);
  const height = 210;
  const left = 50;
  const right = Math.max(left, width - 12);
  const top = 14;
  const bottom = height - 18;

  return (
    <View style={{ gap: 12 }}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {!series ? (
          <View
            style={{
              height,
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Text
              style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}
            >
              Your graph starts here
            </Text>
            <Text
              style={{
                color: colors.muted,
                textAlign: "center",
                lineHeight: 22,
              }}
            >
              Add your first weight below. Each entry{"\n"}will appear on this
              graph.
            </Text>
          </View>
        ) : (
          width > left && (
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Weight over time in ${unit}. ${entries.length} recorded entries. Values are listed in history below.`}
            >
              <Svg width={width} height={height}>
                {[0, 0.5, 1].map((fraction) => {
                  const y = top + fraction * (bottom - top);
                  const value =
                    series.max - fraction * (series.max - series.min);
                  return (
                    <SvgText
                      key={`label-${fraction}`}
                      x={0}
                      y={y + 4}
                      fill={colors.muted}
                      fontSize={11}
                    >
                      {value.toFixed(1)}
                    </SvgText>
                  );
                })}
                {[0, 0.5, 1].map((fraction) => (
                  <Line
                    key={fraction}
                    x1={left}
                    x2={right}
                    y1={top + fraction * (bottom - top)}
                    y2={top + fraction * (bottom - top)}
                    stroke={colors.border}
                    strokeDasharray="4 4"
                  />
                ))}
                <Polyline
                  points={series.points
                    .map(
                      (point) =>
                        `${left + point.x * (right - left)},${top + point.y * (bottom - top)}`,
                    )
                    .join(" ")}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {series.points.map((point) => (
                  <Circle
                    key={point.date}
                    cx={left + point.x * (right - left)}
                    cy={top + point.y * (bottom - top)}
                    r={4}
                    fill={colors.accent}
                    stroke={colors.surface}
                    strokeWidth={1.5}
                  />
                ))}
              </Svg>
            </View>
          )
        )}
      </View>
      {series && (
        <View
          style={{
            flexDirection: "row",
            justifyContent:
              series.points.length === 1 ? "center" : "space-between",
            paddingLeft: series.points.length === 1 ? 0 : left,
          }}
        >
          <Text style={{ color: colors.muted, fontSize: 10 }}>
            {formatDate(series.points[0].date)}
          </Text>
          {series.points.length > 1 && (
            <Text style={{ color: colors.muted, fontSize: 10 }}>
              {formatDate(series.points[series.points.length - 1].date)}
            </Text>
          )}
        </View>
      )}
      {entries.length === 1 && (
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Add another day to see your trend.
        </Text>
      )}
    </View>
  );
}
