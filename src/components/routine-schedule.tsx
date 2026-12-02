import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { routineWeekdayLabels, routineWeekdayOrder, type Routine, type RoutineWeekday } from '@/data/routine';

const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function RoutineSchedule({ weekdays, otherRoutines, busy, onToggle }: {
  weekdays: readonly RoutineWeekday[];
  otherRoutines?: readonly Routine[] | null;
  busy: boolean;
  onToggle: (day: RoutineWeekday) => void;
}) {
  const overlaps = (otherRoutines ?? []).flatMap((routine) => {
    const days = routineWeekdayOrder.filter((day) => weekdays.includes(day) && routine.weekdays.includes(day));
    return days.length ? [{ id: routine.id, name: routine.name, days }] : [];
  });

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text style={styles.label}>Repeat weekly</Text>
        <Text style={styles.optional}>Optional</Text>
      </View>
      <View style={styles.days}>
        {routineWeekdayOrder.map((day) => {
          const selected = weekdays.includes(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityLabel={weekdayNames[day]}
              aria-checked={selected}
              disabled={busy}
              onPress={() => onToggle(day)}
              style={({ pressed }) => [styles.chip, selected && styles.selected, (pressed || busy) && styles.dimmed]}
            >
              <Text style={[styles.chipText, selected && styles.selectedText]}>{routineWeekdayLabels[day]}</Text>
            </Pressable>
          );
        })}
      </View>
      {overlaps.length > 0 && (
        <View style={styles.warning}>
          <Text accessibilityLiveRegion="polite" style={styles.warningTitle}>Schedule overlap</Text>
          {overlaps.map(({ id, name, days }) => (
            <Text key={id} style={styles.warningText}>
              {name} also repeats on {days.map((day) => routineWeekdayLabels[day]).join(', ')}.
            </Text>
          ))}
        </View>
      )}
      {otherRoutines === null && weekdays.length > 0 && (
        <Text accessibilityLiveRegion="polite" style={styles.optional}>Couldn’t check for schedule overlaps.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 6 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  label: { color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  optional: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexBasis: 44, flexGrow: 1, minWidth: 44, minHeight: 44,
    paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center',
    justifyContent: 'center', borderRadius: 12, backgroundColor: colors.control,
  },
  selected: { backgroundColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  selectedText: { color: colors.onAccent },
  dimmed: { opacity: 0.65 },
  warning: {
    marginTop: 4, gap: 4, padding: 12, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, backgroundColor: colors.highlight,
  },
  warningTitle: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 18 },
  warningText: { color: colors.onBlue, fontSize: 13, lineHeight: 18 },
});
