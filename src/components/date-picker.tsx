import { Image } from 'expo-image';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { formatDate, formatWeightDate, localDateKey, today } from '@/utils/weight';

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const calendarIcon = require('../../assets/calendar/calendar.svg');
const previousIcon = require('../../assets/calendar/previous-month.svg');
const nextIcon = require('../../assets/calendar/next-month.svg');

type Props = { value: string; onChange: (date: string) => void };

function startOfMonth(date: string) {
  return new Date(`${date.slice(0, 7)}-01T12:00:00`);
}

export function DatePicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(value));
  const todayKey = today();
  const firstWeekday = month.getDay();
  const lastDay = new Date(month);
  lastDay.setMonth(month.getMonth() + 1, 0);
  const weekCount = Math.ceil((firstWeekday + lastDay.getDate()) / 7);
  const previousDisabled = localDateKey(month) === '0000-01-01';
  const nextDisabled = localDateKey(month).slice(0, 7) >= todayKey.slice(0, 7);

  function moveMonth(offset: number) {
    setMonth((current) => {
      const next = new Date(current);
      next.setMonth(next.getMonth() + offset);
      return next;
    });
  }

  return (
    <View style={weightStyles.field}>
      <Text style={weightStyles.fieldLabel}>Date</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Choose date, ${formatDate(value)}`}
        aria-expanded={open}
        onPress={() => {
          if (!open) {
            Keyboard.dismiss();
            setMonth(startOfMonth(value));
          }
          setOpen(!open);
        }}
        style={({ pressed }) => [weightStyles.fieldControl, pressed && styles.dimmed]}
      >
        <Text style={styles.date}>{value === todayKey ? 'Today' : formatWeightDate(value)}</Text>
        <View style={styles.calendarIconSlot}>
          <Image source={calendarIcon} style={styles.calendarIcon} tintColor={colors.accent} />
        </View>
      </Pressable>
      {open && (
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              accessibilityState={{ disabled: previousDisabled }}
              disabled={previousDisabled}
              onPress={() => moveMonth(-1)}
              style={({ pressed }) => [styles.monthButton, (previousDisabled || pressed) && styles.dimmed]}
            >
              <Image source={previousIcon} style={styles.monthIcon} tintColor={colors.onAccent} />
            </Pressable>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.monthTitle}>
              {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              accessibilityState={{ disabled: nextDisabled }}
              disabled={nextDisabled}
              onPress={() => moveMonth(1)}
              style={({ pressed }) => [styles.monthButton, (nextDisabled || pressed) && styles.dimmed]}
            >
              <Image source={nextIcon} style={styles.monthIcon} tintColor={colors.onAccent} />
            </Pressable>
          </View>
          <View testID="calendar-weekdays" style={styles.weekRow}>
            {weekdays.map((day) => <View key={day} style={styles.weekdayCell}><Text style={styles.weekday}>{day}</Text></View>)}
          </View>
          {Array.from({ length: weekCount }, (_, week) => (
            <View key={week} testID={`calendar-week-${week}`} style={styles.weekRow}>
              {Array.from({ length: 7 }, (_, column) => {
                const day = new Date(month);
                day.setDate(week * 7 + column - firstWeekday + 1);
                const key = localDateKey(day);
                const inMonth = day.getMonth() === month.getMonth();
                const disabled = !inMonth || key > todayKey;
                const selected = inMonth && key === value;

                return (
                  <Pressable
                    key={column}
                    accessibilityRole="button"
                    accessibilityLabel={formatDate(key)}
                    aria-selected={selected}
                    aria-hidden={!inMonth}
                    accessibilityElementsHidden={!inMonth}
                    importantForAccessibility={inMonth ? 'auto' : 'no-hide-descendants'}
                    disabled={disabled}
                    onPress={() => {
                      onChange(key);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.day, selected && styles.selectedDay, (disabled || pressed) && styles.dimmed,
                    ]}
                  >
                    <Text style={[styles.dayText, selected && styles.selectedText]}>{day.getDate()}</Text>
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
  date: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '500', flexShrink: 1 },
  calendarIconSlot: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  calendarIcon: { width: 15.5, height: 17 },
  calendar: { gap: 4 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  monthButton: {
    width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, backgroundColor: colors.control,
  },
  monthIcon: { width: 18, height: 18 },
  monthTitle: { color: colors.text, fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  weekRow: { flexDirection: 'row' },
  weekdayCell: { flex: 1, minWidth: 0, minHeight: 20, alignItems: 'center', justifyContent: 'center' },
  weekday: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  day: {
    flex: 1, minWidth: 0, minHeight: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: 12,
  },
  selectedDay: { backgroundColor: colors.primary },
  dayText: { color: colors.text, fontSize: 14, fontVariant: ['tabular-nums'] },
  selectedText: { color: colors.onAccent, fontWeight: '700' },
  dimmed: { opacity: 0.45 },
});
