import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import { routinesScheduledOn, routineWorkoutSummary, type Routine } from '@/data/routine';
import { listRoutines } from '@/data/routine-storage';
import { countWorkoutSets, pendingWorkoutRoutines, workoutDurationLabel, workoutRoutineId, workoutTitle, type WorkoutDraft, type WorkoutRecord } from '@/data/workout';
import { getActiveWorkoutDraft, listWorkoutsOn } from '@/data/workout-storage';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatDate } from '@/utils/weight';

type Schedule = { date: string; status: 'error' } | WorkoutDay;

type WorkoutDay = {
  date: string;
  status: 'ready';
  draft: WorkoutDraft | null;
  pending: Routine[];
  saved: WorkoutRecord[];
};

export function TodayWorkout({ date, firstUse }: { date: string; firstUse?: boolean }) {
  const [schedule, setSchedule] = useState<Schedule>();
  const latestRequest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const [routines, draft, saved] = await Promise.all([listRoutines(), getActiveWorkoutDraft(), listWorkoutsOn(date)]);
      if (request === latestRequest.current) {
        setSchedule({
          date,
          status: 'ready',
          draft: draft && saved.some(({ id }) => id === draft.id) ? null : draft,
          pending: pendingWorkoutRoutines(routinesScheduledOn(routines, date), saved),
          saved,
        });
      }
    } catch {
      if (request === latestRequest.current) setSchedule({ date, status: 'error' });
    }
  }, [date]);

  useFocusEffect(useCallback(() => {
    void load();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => {
      latestRequest.current += 1;
      subscription.remove();
    };
  }, [load]));

  const { starting, startError, resumePrompt, openWorkout, closeResumePrompt, chooseFirstExercise, startWorkout } =
    useWorkoutStart({ onUnavailable: load });
  const current = schedule?.date === date ? schedule : undefined;

  return (
    <View style={[styles.section, current?.status === 'ready' && current.saved.length > 0 && current.pending.length > 0 && styles.mixedSection]}>
      <Text accessibilityRole="header" style={styles.heading}>Today’s workout</Text>
      {!current ? <ActivityIndicator accessibilityLabel="Loading today’s workout" color={colors.accent} /> : null}
      {current?.status === 'error' && (
        <View style={styles.card}>
          <Text accessibilityRole="alert" style={styles.error}>Couldn’t load today’s workout.</Text>
          <PrimaryAction label="Try again" variant="secondary" onPress={() => void load()} />
        </View>
      )}
      {current?.status === 'ready' && (
        <WorkoutDayContent
          day={current}
          firstUse={firstUse}
          starting={starting}
          onResume={openWorkout}
          onQuickStart={() => void chooseFirstExercise()}
          onStartRoutine={(id) => void startWorkout(id)}
        />
      )}
      {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </View>
  );
}

type StartActions = {
  starting: boolean;
  firstUse?: boolean;
  onQuickStart: () => void;
  onStartRoutine: (id: Routine['id']) => void;
};

function WorkoutDayContent({ day, onResume, ...startActions }: StartActions & {
  day: WorkoutDay;
  onResume: (draft: WorkoutDraft) => void;
}) {
  const { draft, pending, saved } = day;

  if (draft) {
    return (
      <>
        <WorkoutCard name={workoutTitle(draft)} badge="In progress" detail={workoutDetail(draft, 'draft')}>
          <PrimaryAction label="Resume workout" onPress={() => onResume(draft)} />
        </WorkoutCard>
        {saved.length > 0 && (
          <View style={styles.mixedRows}>
            {pending.filter(({ id }) => id !== workoutRoutineId(draft)).map((routine) => (
              <View key={routine.id} style={[styles.row, styles.compactRow]}>
                <WorkoutRowDetails name={routine.name} detail={pendingRoutineDetail(routine)} />
              </View>
            ))}
            {saved.map((workout) => <SavedWorkoutRow key={workout.id} workout={workout} />)}
          </View>
        )}
      </>
    );
  }

  const [first, ...others] = saved;
  if (!first) return <WorkoutStartActions date={day.date} routines={pending} {...startActions} />;

  if (!pending.length && !others.length) {
    return (
      <WorkoutCard
        name={workoutTitle(first)}
        badge="Saved"
        detail={`${workoutDetail(first, 'saved')} · ${workoutDurationLabel(first)}`}
      >
        <PrimaryAction
          label="View workout"
          variant="secondary"
          onPress={() => router.push({ pathname: '/workout-summary', params: { workoutId: first.id } })}
        />
      </WorkoutCard>
    );
  }

  return (
    <View style={styles.mixedRows}>
      {pending.map((routine) => (
        <RoutineStartRow key={routine.id} routine={routine} starting={startActions.starting} pending onStart={startActions.onStartRoutine} />
      ))}
      {saved.map((workout) => <SavedWorkoutRow key={workout.id} workout={workout} />)}
    </View>
  );
}

function WorkoutStartActions({ date, routines, starting, firstUse, onQuickStart, onStartRoutine }: StartActions & {
  date: string;
  routines: readonly Routine[];
}) {
  const [first, ...other] = routines;
  if (!first) {
    return (
      <View style={styles.card}>
        <Text style={styles.empty}>No workout logged yet</Text>
        <PrimaryAction label="Start workout" variant={firstUse ? 'primary' : 'secondary'} disabled={starting} onPress={onQuickStart} />
      </View>
    );
  }

  if (!other.length) {
    return (
      <WorkoutCard name={first.name} badge={`Every ${formatDate(date, { weekday: 'long' })}`} detail={routineWorkoutSummary(first)}>
        <PrimaryAction label="Start routine" variant="secondary" disabled={starting} onPress={() => onStartRoutine(first.id)} />
      </WorkoutCard>
    );
  }

  return (
    <View style={styles.rows}>
      {routines.map((routine) => (
        <RoutineStartRow key={routine.id} routine={routine} starting={starting} onStart={onStartRoutine} />
      ))}
    </View>
  );
}

function WorkoutCard({ name, badge, detail, children }: { name: string; badge: string; detail: string; children?: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.details}>
        <View style={styles.cardHeading}>
          <Text style={styles.routineName}>{name}</Text>
          <View style={styles.badge}><Text style={styles.link}>{badge}</Text></View>
        </View>
        <Text style={styles.description}>{detail}</Text>
      </View>
      {children}
    </View>
  );
}

function RoutineStartRow({ routine, starting, pending, onStart }: {
  routine: Routine;
  starting: boolean;
  pending?: boolean;
  onStart: (id: Routine['id']) => void;
}) {
  const detail = pending ? pendingRoutineDetail(routine) : routineWorkoutSummary(routine);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Start ${routine.name}`}
      accessibilityHint={detail}
      accessibilityState={{ disabled: starting }}
      disabled={starting}
      onPress={() => onStart(routine.id)}
      style={({ pressed }) => [styles.row, pending && styles.compactRow, (pressed || starting) && styles.dimmed]}
    >
      <WorkoutRowDetails name={routine.name} detail={detail} />
      <Text style={styles.link}>Start</Text>
    </Pressable>
  );
}

function SavedWorkoutRow({ workout }: { workout: WorkoutRecord }) {
  const name = workoutTitle(workout);
  const detail = `Saved · ${workoutDetail(workout, 'saved')}`;
  return (
    <Link href={{ pathname: '/workout-summary', params: { workoutId: workout.id } }} push asChild style={[styles.row, styles.compactRow]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View ${name}, ${detail}`}
      >
        <WorkoutRowDetails name={name} detail={detail} />
        <Text style={styles.link}>View</Text>
      </Pressable>
    </Link>
  );
}

function WorkoutRowDetails({ name, detail }: { name: string; detail: string }) {
  return (
    <View style={styles.rowDetails}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={styles.rowDescription}>{detail}</Text>
    </View>
  );
}

function exerciseCountLabel(count: number) {
  return `${count} ${count === 1 ? 'exercise' : 'exercises'}`;
}

function pendingRoutineDetail(routine: Routine) {
  return `Routine pending · ${exerciseCountLabel(routine.exercises.length)}`;
}

function workoutDetail(workout: WorkoutDraft, mode: 'draft' | 'saved') {
  let exercises = 0;
  let working = 0;
  let warmup = 0;
  for (const exercise of workout.exercises) {
    const counts = countWorkoutSets(exercise.sets, mode === 'saved');
    if (mode === 'saved' && counts.working + counts.warmup === 0) continue;
    exercises += 1;
    working += counts.working;
    warmup += counts.warmup;
  }

  const planned = mode === 'draft' && workout.routine ? 'planned ' : '';
  const details = [exerciseCountLabel(exercises), `${working} ${planned}working ${working === 1 ? 'set' : 'sets'}`];
  if (warmup) details.push(`${warmup} warm-up ${warmup === 1 ? 'set' : 'sets'}`);
  return details.join(' · ');
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  mixedSection: { gap: 8 },
  heading: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16, gap: 12 },
  empty: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  details: { gap: 5 },
  cardHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  routineName: { color: colors.text, flexShrink: 1, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  badge: { minHeight: 27, justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 3, borderRadius: 12, backgroundColor: colors.control },
  description: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  rows: { gap: 8 },
  mixedRows: { gap: 6 },
  row: { minHeight: 54, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface },
  compactRow: { minHeight: 48, paddingVertical: 5 },
  rowDetails: { flex: 1, gap: 3 },
  rowName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDescription: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  dimmed: { opacity: 0.7 },
});
