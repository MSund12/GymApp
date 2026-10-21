import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { formatDate, localDateKey, today } from '@/utils/weight';

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

type Props = { value: string; onChange: (date: string) => void; disabled?: boolean };

export function DatePicker({ value, onChange, disabled = false }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${value.slice(0, 7)}-01T12:00:00`));
  const todayKey = today();
  const firstWeekday = month.getDay();
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((firstWeekday + lastDay) / 7) * 7;
  const nextMonth = new Date(month);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const nextDisabled = localDateKey(nextMonth) > todayKey;

  function moveMonth(offset: number) {
    const next = new Date(month);
    next.setMonth(next.getMonth() + offset);
    setMonth(next);
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Date</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Choose date, ${formatDate(value)}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          if (!open) setMonth(new Date(`${value.slice(0, 7)}-01T12:00:00`));
          setOpen(!open);
        }}
        style={({ pressed }) => [styles.trigger, (pressed || disabled) && styles.dimmed]}
      >
        <Text style={styles.date}>{formatDate(value)}</Text>
        <Svg width={20} height={20} viewBox="0 0 24 24" aria-hidden>
          <Rect x={3} y={5} width={18} height={16} rx={3} stroke={colors.accent} strokeWidth={1.7} fill="none" />
          <Path d="M7 3v4M17 3v4M3 11h18" stroke={colors.accent} strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
      </Pressable>
      {open && !disabled && (
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} style={styles.monthButton}>
              <Text style={styles.arrow}>‹</Text>
            </Pressable>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.monthTitle}>
              {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next month" accessibilityState={{ disabled: nextDisabled }} disabled={nextDisabled} onPress={() => moveMonth(1)} style={[styles.monthButton, nextDisabled && styles.dimmed]}>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          </View>
          <View testID="calendar-weekdays" style={styles.weekRow}>
            {weekdays.map((day) => <View key={day} style={styles.cell}><Text style={styles.weekday}>{day}</Text></View>)}
          </View>
          {Array.from({ length: cells / 7 }, (_, week) => (
            <View key={week} testID={`calendar-week-${week}`} style={styles.weekRow}>
              {Array.from({ length: 7 }, (_, column) => {
                const day = week * 7 + column - firstWeekday + 1;
                if (day < 1 || day > lastDay) return <View key={column} style={styles.cell} />;
                const key = `${localDateKey(month).slice(0, 7)}-${String(day).padStart(2, '0')}`;
                const selected = key === value;
                const future = key > todayKey;
                return (
                  <Pressable
                    key={column}
                    accessibilityRole="button"
                    accessibilityLabel={formatDate(key)}
                    accessibilityState={{ selected, disabled: future }}
                    disabled={future}
                    onPress={() => { onChange(key); setOpen(false); }}
                    style={({ pressed }) => [styles.cell, styles.day, key === todayKey && styles.today, selected && styles.selectedDay, (future || pressed) && styles.dimmed]}
                  >
                    <Text style={[styles.dayText, selected && styles.selectedText]}>{day}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  trigger: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.control },
  date: { color: colors.text, fontSize: 16, flexShrink: 1 },
  calendar: { padding: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.control },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 8 },
  monthButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  arrow: { color: colors.accent, fontSize: 28 },
  monthTitle: { color: colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  weekRow: { flexDirection: 'row', flexWrap: 'nowrap' },
  cell: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  weekday: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  day: { borderRadius: 10 },
  today: { borderColor: colors.accent },
  selectedDay: { backgroundColor: colors.accent },
  dayText: { color: colors.text, fontSize: 14, fontVariant: ['tabular-nums'] },
  selectedText: { color: colors.onAccent, fontWeight: '700' },
  dimmed: { opacity: 0.35 },
});
