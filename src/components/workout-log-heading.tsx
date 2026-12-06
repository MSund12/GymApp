import { Image } from 'expo-image';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { clockLabel, defaultRestTimer, restRemaining, type RestTimer } from '@/data/rest-timer';
import { workoutTitle, type WorkoutDraft } from '@/data/workout';
import { getWorkoutRestTimer } from '@/data/workout-storage';
import { useFocusedClock } from '@/hooks/use-focused-clock';

const clockIcon = require('../../assets/workout/rest-clock.svg');

export function WorkoutLogHeading({ draft, disabled, onRename }: { draft: WorkoutDraft; disabled: boolean; onRename?: () => void }) {
  const [timer, setTimer] = useState<RestTimer>(defaultRestTimer);
  const now = useFocusedClock(1000);
  useFocusEffect(useCallback(() => {
    let active = true;
    void getWorkoutRestTimer(draft.id).then((saved) => {
      if (active && saved) setTimer(saved);
    }, () => {});
    return () => { active = false; };
  }, [draft.id]));

  const elapsed = clockLabel(Math.floor(Math.max(0, now - draft.startedAt) / 1000));
  const remaining = Math.ceil(restRemaining(timer, now) / 1000);
  let shortcut = `Set ${clockLabel(timer.durationSeconds)}`;
  if (timer.status !== 'idle') {
    shortcut = remaining === 0 ? 'Rest complete' : `${timer.status === 'paused' ? 'Paused' : 'Resting'} ${clockLabel(remaining)}`;
  }

  return (
    <>
      {onRename ? (
        <View style={styles.copy}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.title, styles.copy]}>{workoutTitle(draft)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Rename workout" disabled={disabled} onPress={onRename} style={styles.rename}>
              <Text style={styles.shortcutValue}>Rename</Text>
            </Pressable>
          </View>
          <View style={styles.heading}>
            <Text style={[styles.description, styles.copy]}>Workout in progress</Text>
            <Text accessibilityLabel={`Elapsed workout time, ${elapsed}`} style={styles.elapsed}>{elapsed}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.heading}>
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.title}>{workoutTitle(draft)}</Text>
            <Text style={styles.description}>Workout in progress</Text>
          </View>
          <Text accessibilityLabel={`Elapsed workout time, ${elapsed}`} style={styles.elapsed}>{elapsed}</Text>
        </View>
      )}
      <Link href={{ pathname: '/rest-timer', params: { workoutId: draft.id } }} push asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={`Rest timer, ${shortcut}`} disabled={disabled}
          android_ripple={{ color: colors.badge }} style={StyleSheet.flatten([styles.shortcut, disabled && styles.dimmed])}>
          <View style={styles.label}>
            <View style={styles.iconSlot}><Image source={clockIcon} style={styles.icon} /></View>
            <Text style={styles.shortcutText}>Rest timer</Text>
          </View>
          <Text style={styles.shortcutValue}>{shortcut}  ›</Text>
        </Pressable>
      </Link>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  copy: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  rename: { minWidth: 64, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  elapsed: {
    color: colors.accent, backgroundColor: colors.control, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8,
    fontSize: 13, lineHeight: 17, fontWeight: '500', fontVariant: ['tabular-nums'],
  },
  shortcut: {
    minHeight: 44, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.control, paddingHorizontal: 16, paddingVertical: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
  },
  label: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconSlot: { width: 17, height: 17, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 15.6542, height: 15.6542 },
  shortcutText: { flexShrink: 1, color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  shortcutValue: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500', fontVariant: ['tabular-nums'], flexShrink: 1 },
  dimmed: { opacity: 0.65 },
});
