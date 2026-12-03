import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { calendarWeeks, startOfMonth } from '@/utils/calendar';
import { formatDate, localDateKey } from '@/utils/weight';

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const loggedDot = require('../../assets/calendar/workout-logged.svg');
const selectedDot = require('../../assets/calendar/workout-selected.svg');
const legendDot = require('../../assets/calendar/workout-legend.svg');

export function WorkoutCalendar({ date, workoutDates, onSelect }: {
  date: string;
  workoutDates: ReadonlySet<string>;
  onSelect: (date: string) => void;
}) {
  const month = startOfMonth(date);

  function moveMonth(offset: number) {
    const next = new Date(month);
    next.setMonth(next.getMonth() + offset);
    onSelect(localDateKey(next));
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.month}>
          {formatDate(date, { month: 'long', year: 'numeric' })}
        </Text>
        <View style={styles.monthActions}>
          <MonthButton label="Previous month" symbol="‹" disabled={date.startsWith('0000-01-')} onPress={() => moveMonth(-1)} />
          <MonthButton label="Next month" symbol="›" disabled={date.startsWith('9999-12-')} onPress={() => moveMonth(1)} />
        </View>
      </View>
      <View accessible={false} aria-hidden style={styles.week}>
        {weekdays.map((day, column) => <Text key={column} style={styles.weekday}>{day}</Text>)}
      </View>
      {calendarWeeks(month).map((week) => (
        <View key={week[0].key} style={styles.week}>
          {week.map(({ key, day, inMonth }) => {
            const selected = key === date;
            const logged = inMonth && workoutDates.has(key);

            return inMonth ? (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(key)}${logged ? ', workout logged' : ''}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(key)}
                style={({ pressed }) => [styles.day, logged && styles.logged, selected && styles.selected, pressed && styles.pressed]}
              >
                <Text style={[styles.dayText, logged && styles.loggedText, selected && styles.selectedText]}>{day}</Text>
                {logged && <Image source={selected ? selectedDot : loggedDot} style={styles.dot} accessible={false} />}
              </Pressable>
            ) : (
              <View key={key} aria-hidden style={styles.day}>
                <Text style={[styles.dayText, styles.outsideMonth]}>{day}</Text>
              </View>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <Image source={legendDot} style={styles.legendDot} accessible={false} />
        <Text style={styles.legendText}>Workout logged</Text>
      </View>
    </View>
  );
}

function MonthButton({ label, symbol, disabled, onPress }: {
  label: string;
  symbol: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [styles.monthTarget, (pressed || disabled) && styles.pressed]}
    >
      <View style={styles.monthButton}><Text style={styles.monthSymbol}>{symbol}</Text></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
    paddingHorizontal: 15, paddingVertical: 10, gap: 2,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  month: { flexShrink: 1, color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  monthActions: { flexDirection: 'row', gap: 4 },
  monthTarget: { minWidth: 32, minHeight: 33, alignItems: 'center', justifyContent: 'center' },
  monthButton: { backgroundColor: colors.control, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8 },
  monthSymbol: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  week: { flexDirection: 'row', gap: 2 },
  weekday: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', textAlign: 'center' },
  day: { flex: 1, minWidth: 0, minHeight: 38, alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 12 },
  dayText: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500', fontVariant: ['tabular-nums'] },
  outsideMonth: { color: colors.muted },
  logged: { backgroundColor: colors.control },
  loggedText: { color: colors.accent },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.onAccent },
  pressed: { opacity: 0.6 },
  dot: { width: 4, height: 4 },
  legendDot: { width: 6, height: 6 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { color: colors.muted, fontSize: 11, lineHeight: 14 },
});
