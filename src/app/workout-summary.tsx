import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutCardTitle, workoutExerciseDetails } from '@/components/active-workout-log';
import { ActionDialog } from '@/components/action-dialog';
import { PrimaryAction, PrimaryActionFooter } from '@/components/primary-action';
import { RenameWorkoutDialog } from '@/components/rename-workout-dialog';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { exerciseProgressSetup } from '@/data/lift-progress';
import { countWorkoutSets, workoutDurationLabel, workoutRoutineId, workoutTitle, type WorkoutExercise, type WorkoutRecord, type WorkoutRoutineSnapshot, type WorkoutSet } from '@/data/workout';
import { deleteWorkout, getWorkout, renameWorkout } from '@/data/workout-storage';
import { workoutLoadModes } from '@/data/workout-validation';
import type { WorkoutLoadUnit } from '@/data/workout-settings';
import { useWorkoutSettings } from '@/hooks/use-workout-settings';
import { formatDate } from '@/utils/weight';
import { formatWorkoutLoad } from '@/utils/workout-load';

type LoadState = { status: 'loading' | 'missing' | 'error' } | { status: 'ready'; workout: WorkoutRecord };
type DeleteStatus = 'closed' | 'confirm' | 'deleting' | 'error';

function close(fallback: Href = '/workouts') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

function countLabel(count: number, label: string) {
  return `${count} ${label}${count === 1 ? '' : 's'}`;
}

function SummaryRow({ name, detail, href }: { name: string; detail: string; href?: Href }) {
  const copy = (
    <View style={styles.rowCopy}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={styles.rowDetail}>{detail}</Text>
    </View>
  );
  if (!href) return <View style={styles.row}>{copy}</View>;

  return (
    <Link href={href} push asChild style={[styles.row, styles.actionRow]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View saved routine plan, ${name}, ${detail}`}
      >
        {copy}
        <Text style={styles.link}>View</Text>
      </Pressable>
    </Link>
  );
}

function setPerformance(set: WorkoutSet, bodyweightByDefault: boolean, unit: WorkoutLoadUnit) {
  const { load } = set;
  const reps = set.reps === undefined ? 'Reps not recorded' : countLabel(set.reps, 'rep');
  if (load?.mode === 'bodyweight' || (!load && bodyweightByDefault)) return `Bodyweight · ${reps}`;
  if (!load || load.kilograms === undefined) return reps;
  const amount = formatWorkoutLoad(load.kilograms, unit);
  if (load.mode === 'assisted') return `${amount} assistance · ${reps}`;
  if (load.mode === 'added-weight') return `${amount} added · ${reps}`;
  return set.reps === undefined ? `${amount} · ${reps}` : `${amount} × ${set.reps}`;
}

function LoggedExercise({ exercise, working, warmup }: { exercise: WorkoutExercise; working: number; warmup: number }) {
  const { settings } = useWorkoutSettings();
  const { catalog } = workoutExerciseDetails(exercise);
  const name = workoutCardTitle(exercise);
  const bodyweightByDefault = workoutLoadModes(catalog)[0] === 'bodyweight';
  const totals = [
    working > 0 && countLabel(working, 'working set'),
    warmup > 0 && countLabel(warmup, 'warm-up set'),
  ].filter(Boolean).join(' · ');
  const setNumbers = { working: 0, warmup: 0 };

  return (
    <View style={styles.row}>
      <View style={styles.actionRow}>
        <View style={styles.loggedExerciseCopy}>
          <Text accessibilityRole="header" style={styles.rowName}>{name}</Text>
          <Text style={styles.rowDetail}>{totals}</Text>
        </View>
        {Platform.OS !== 'web' && (
          <Link href={{ pathname: '/lift-progress', params: { exerciseId: exercise.exerciseId, ...exerciseProgressSetup(exercise) } }} push asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={`View progress for ${name}`} style={styles.progressTarget}>
              <Text style={styles.link}>Progress</Text>
            </Pressable>
          </Link>
        )}
      </View>
      {exercise.sets.map((set, index) => {
        const number = ++setNumbers[set.kind];
        const variantId = set.variantId ?? exercise.variantId;
        const variant = catalog?.variants?.find(({ id }) => id === variantId)?.label ?? variantId;
        const performance = setPerformance(set, bodyweightByDefault, settings.loadUnit);
        return (
          <View key={index} style={styles.set}>
            <Text style={styles.setLabel}>{set.kind === 'warmup' ? 'Warm-up set' : 'Working set'} {number}</Text>
            <Text style={styles.setDetail}>{variant ? `${variant} · ${performance}` : performance}</Text>
          </View>
        );
      })}
    </View>
  );
}

function SavedRoutinePlan({ routine, routineId }: { routine: WorkoutRoutineSnapshot; routineId: string | null }) {
  return (
    <>
      <View style={styles.planHeading}>
        <Text accessibilityRole="header" style={styles.planTitle}>{routine.name}</Text>
        <Text style={styles.planDescription}>Exercises and set targets saved with this workout.</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Planned exercises</Text>
        {routine.exercises.map((exercise, index) => {
          const { name, variantName } = workoutExerciseDetails(exercise);
          const targets = countLabel(exercise.targetWorkingSets, 'planned working set');
          return <SummaryRow key={index} name={name} detail={variantName ? `${variantName} · ${targets}` : targets} />;
        })}
      </View>
      {routineId && (
        <PrimaryAction
          label="View sessions from this routine"
          variant="secondary"
          onPress={() => router.dismissTo({ pathname: '/workout-history', params: { view: 'sessions', filter: `routine:${routineId}` } })}
        />
      )}
    </>
  );
}

function WorkoutDetails({ workout, justSaved, onRename }: { workout: WorkoutRecord; justSaved: boolean; onRename?: () => void }) {
  const { routine } = workout;
  const routineName = workoutRoutineId(workout) ? routine?.name : undefined;
  const exercises = workout.exercises.flatMap((exercise) => {
    const sets = exercise.sets.filter((set) => set.logged);
    return sets.length ? [{ exercise: { ...exercise, sets }, ...countWorkoutSets(sets) }] : [];
  });
  const totals = exercises.reduce((total, exercise) => ({
    working: total.working + exercise.working,
    warmup: total.warmup + exercise.warmup,
  }), { working: 0, warmup: 0 });

  const quickDetails = [countLabel(exercises.length, 'exercise'), countLabel(totals.working, 'working set')];
  if (totals.warmup) quickDetails.push(countLabel(totals.warmup, 'warm-up set'));
  quickDetails.push(workoutDurationLabel(workout));
  const seconds = Math.floor((workout.finishedAt - workout.startedAt) / 1000);
  const elapsed = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <>
      <View style={[styles.hero, !routine && styles.quickHero]}>
        {routine ? justSaved && <Text style={styles.saved}>WORKOUT SAVED</Text> : <Text style={styles.badge}>Workout saved</Text>}
        <View style={styles.actionRow}>
          <Text accessibilityRole="header" style={[styles.title, styles.loggedExerciseCopy]}>{workoutTitle(workout)}</Text>
          {onRename && (
            <Pressable accessibilityRole="button" accessibilityLabel="Rename workout" style={styles.progressTarget} onPress={onRename}>
              <Text style={styles.link}>Rename</Text>
            </Pressable>
          )}
        </View>
        {routine ? (
          <>
            <Text style={styles.date}>{formatDate(workout.localDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</Text>
            <View style={styles.metrics}>
              {!justSaved && (
                <View style={styles.metric}>
                  <Text style={styles.count}>{elapsed}</Text>
                  <Text style={styles.metricLabel}>Duration</Text>
                </View>
              )}
              <View style={styles.metric}>
                <Text style={styles.count}>{totals.working}</Text>
                <Text style={styles.metricLabel}>Working sets</Text>
              </View>
              {justSaved && (
                <View style={styles.metric}>
                  <Text style={styles.count}>{totals.warmup}</Text>
                  <Text style={styles.metricLabel}>Warm-up sets</Text>
                </View>
              )}
            </View>
          </>
        ) : <Text style={styles.quickDetail}>{quickDetails.join(' · ')}</Text>}
      </View>
      <View style={styles.section}>
        {routine && <Text accessibilityRole="header" style={styles.sectionTitle}>Routine</Text>}
        <SummaryRow
          name={routineName ?? 'No routine'}
          detail={routineName !== undefined ? 'Routine used' : routine ? 'Original routine deleted' : 'Started as an empty workout'}
          href={routine ? { pathname: '/workout-summary', params: { workoutId: workout.id, view: 'routine' } } : undefined}
        />
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Exercises</Text>
        {exercises.map(({ exercise, working, warmup }, index) => (
          <LoggedExercise key={index} exercise={exercise} working={working} warmup={warmup} />
        ))}
        {exercises.length === 0 && <Text style={styles.rowDetail}>No logged exercises.</Text>}
      </View>
    </>
  );
}

function WorkoutSummary({ workoutId, showRoutine, justSaved, historyHref, fromHistory }: {
  workoutId?: string;
  showRoutine: boolean;
  justSaved: boolean;
  historyHref: Href;
  fromHistory: boolean;
}) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [deleteStatus, setDeleteStatus] = useState<DeleteStatus>('closed');
  const [renaming, setRenaming] = useState(false);
  const deleteInFlight = useRef(false);

  useEffect(() => {
    let active = true;
    const load = workoutId ? getWorkout(workoutId) : Promise.resolve(null);
    void load.then((workout) => {
      if (active) setState(workout ? { status: 'ready', workout } : { status: 'missing' });
    }, () => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [attempt, workoutId]);

  const workout = state.status === 'ready' ? state.workout : undefined;
  const showPlan = showRoutine && (!workout || !!workout.routine);
  const title = showPlan ? 'Routine used' : workout?.routine ? 'Workout details' : 'Workout summary';
  const deleting = deleteStatus === 'deleting';
  const closeSummary = () => close(fromHistory ? historyHref : undefined);

  async function confirmDelete() {
    if (!workout || deleteInFlight.current) return;
    deleteInFlight.current = true;
    setDeleteStatus('deleting');
    try {
      await deleteWorkout(workout.id);
    } catch {
      deleteInFlight.current = false;
      setDeleteStatus('error');
      return;
    }
    router.dismissTo(historyHref);
  }

  async function saveName(customName: string) {
    if (!workout || !await renameWorkout(workout.id, customName)) throw new Error('Could not rename workout.');
    setState({ status: 'ready', workout: { ...workout, customName } });
    setRenaming(false);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title={title}
        disabled={deleting}
        trailingAction={workout && !showPlan ? {
          label: 'Delete', accessibilityLabel: 'Delete workout', destructive: true, disabled: deleting,
          onPress: () => setDeleteStatus('confirm'),
        } : undefined}
        onBack={() => {
          if (showPlan && workoutId && !router.canGoBack()) {
            router.replace({ pathname: '/workout-summary', params: { workoutId } });
          } else closeSummary();
        }}
      />
      <ScrollView style={styles.screen} contentContainerStyle={[styles.content, !showPlan && !workout?.routine && styles.quickContent]}>
        {workout && (showPlan && workout.routine ? (
          <SavedRoutinePlan routine={workout.routine} routineId={workoutRoutineId(workout)} />
        ) : <WorkoutDetails workout={workout} justSaved={justSaved}
          onRename={!deleting && workoutRoutineId(workout) === null ? () => setRenaming(true) : undefined} />)}
        {state.status === 'loading' && <ActivityIndicator accessibilityLabel="Loading workout" color={colors.accent} />}
        {state.status === 'missing' && <Text accessibilityRole="alert" style={styles.rowDetail}>This saved workout is no longer available.</Text>}
        {state.status === 'error' && (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t load the saved workout.</Text>
            <PrimaryAction label="Try again" onPress={() => {
              setState({ status: 'loading' });
              setAttempt((current) => current + 1);
            }} />
          </View>
        )}
      </ScrollView>
      {!showPlan && <PrimaryActionFooter label="Done" onPress={closeSummary} disabled={deleting} />}
      {workout && renaming && <RenameWorkoutDialog name={workoutTitle(workout)} onSave={saveName} onCancel={() => setRenaming(false)} />}
      {workout && deleteStatus !== 'closed' && (
        <ActionDialog
          title="Delete workout?"
          name={workoutTitle(workout)}
          detail={formatDate(workout.localDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          message="This will permanently delete the workout and its logged sets."
          action="Delete workout"
          busy={deleting}
          error={deleteStatus === 'error' ? 'Couldn’t delete this workout. Please try again.' : undefined}
          onCancel={() => {
            if (!deleteInFlight.current) setDeleteStatus('closed');
          }}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </SafeAreaView>
  );
}

export default function WorkoutSummaryScreen() {
  const { workoutId, view, saved, historyView, historyFilter, historyDate } = useLocalSearchParams<{
    workoutId?: string; view?: string; saved?: string; historyView?: string; historyFilter?: string; historyDate?: string;
  }>();
  const id = typeof workoutId === 'string' ? workoutId : undefined;
  return (
    <WorkoutSummary key={id} workoutId={id} showRoutine={view === 'routine'} justSaved={saved === '1'}
      fromHistory={historyView === 'calendar' || historyView === 'sessions'} historyHref={{
      pathname: '/workout-history',
      params: {
        view: historyView === 'calendar' ? 'calendar' : 'sessions',
        filter: typeof historyFilter === 'string' ? historyFilter : 'all',
        date: typeof historyDate === 'string' ? historyDate : undefined,
      },
    }} />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 12, gap: 18 },
  quickContent: { paddingTop: 10, gap: 11 },
  hero: { backgroundColor: colors.highlight, borderRadius: 20, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16, gap: 10 },
  quickHero: { paddingTop: 16, gap: 8 },
  saved: { color: colors.onBlue, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start', backgroundColor: colors.control, borderRadius: 12, paddingHorizontal: 11,
    paddingVertical: 8, color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500',
  },
  title: { color: colors.text, fontSize: 32, lineHeight: 40, fontWeight: '700' },
  date: { color: colors.onBlue, fontSize: 13, lineHeight: 18 },
  quickDetail: { color: colors.onBlue, fontSize: 14, lineHeight: 20 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8 },
  metric: { gap: 2 },
  count: { color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metricLabel: { color: colors.onBlue, fontSize: 12, lineHeight: 17 },
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  planHeading: { gap: 4 },
  planTitle: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  planDescription: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  row: { minHeight: 54, justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, gap: 3 },
  rowCopy: { gap: 3, flexShrink: 1 },
  loggedExerciseCopy: { flex: 1, gap: 3 },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  progressTarget: { minHeight: 44, justifyContent: 'center' },
  rowName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  set: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 6, marginTop: 4 },
  setLabel: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  setDetail: { color: colors.muted, fontSize: 12, lineHeight: 16, flexShrink: 1 },
  errorCard: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 12, gap: 8 },
  errorText: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
