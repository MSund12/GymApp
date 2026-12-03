import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { countWorkoutSets, workoutDurationLabel, workoutRoutineId, workoutTitle, type WorkoutRecord } from '@/data/workout';
import { formatWeightDate } from '@/utils/weight';

type Variant = 'sessions' | 'calendar' | 'latest';
type HistoryOrigin = { view: 'sessions' | 'calendar'; filter: string; date?: string };

function sessionDetails(workout: WorkoutRecord, variant: Variant) {
  const duration = workoutDurationLabel(workout);
  const noRoutine = workoutRoutineId(workout) ? '' : ' · No routine';
  if (variant === 'sessions') return `${formatWeightDate(workout.localDate)} · ${duration}${noRoutine}`;

  let working = 0;
  let exercises = 0;
  for (const exercise of workout.exercises) {
    const sets = countWorkoutSets(exercise.sets, true);
    working += sets.working;
    if (sets.working + sets.warmup > 0) exercises += 1;
  }
  const workingSets = `${working} working ${working === 1 ? 'set' : 'sets'}`;
  if (variant === 'calendar') return `${duration} · ${workingSets}${noRoutine}`;
  return `${exercises} ${exercises === 1 ? 'exercise' : 'exercises'} · ${workingSets} · ${duration}${noRoutine}`;
}

export function WorkoutSessionRow({ workout, variant = 'sessions', historyOrigin }: {
  workout: WorkoutRecord;
  variant?: Variant;
  historyOrigin?: HistoryOrigin;
}) {
  const title = workoutTitle(workout);
  const details = sessionDetails(workout, variant);

  return (
    <Link href={{
      pathname: '/workout-summary',
      params: {
        workoutId: workout.id,
        historyView: historyOrigin?.view,
        historyFilter: historyOrigin?.filter,
        historyDate: historyOrigin?.date,
      },
    }} push asChild style={styles.row}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View ${title}, ${details}`}
      >
        <View style={styles.body}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.detail}>{details}</Text>
        </View>
        <Text style={styles.action}>View</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface,
  },
  body: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  action: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
});
