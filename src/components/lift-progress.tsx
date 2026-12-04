import { Link, router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { LiftTrend } from '@/components/lift-trend';
import { PrimaryAction } from '@/components/primary-action';
import { ProgressViewSwitch } from '@/components/progress-view-switch';
import { ScreenHeader } from '@/components/screen-header';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import { exerciseLoadModeLabels } from '@/data/exercise-catalog';
import { liftLoadMode, liftSetupKey, type LiftSetup } from '@/data/lift-progress';
import { workoutLoadModes } from '@/data/workout-validation';
import type { LiftHistory } from '@/hooks/use-lift-history';
import { useWorkoutStart } from '@/hooks/use-workout-start';

function modeLabel(mode: LiftSetup['loadMode']) {
  return mode === 'weight' ? 'Weight' : exerciseLoadModeLabels[mode];
}

export function LiftProgress({ detail = false, state, retry }: { detail?: boolean; state: LiftHistory; retry: () => void }) {
  const params = useLocalSearchParams<{ exerciseId?: string; variantId?: string; loadMode?: string; historyDate?: string }>();
  const { starting, startError, chooseFirstExercise, resumePrompt, openWorkout, closeResumePrompt } = useWorkoutStart();
  const lifts = state.status === 'ready' ? state.lifts : [];
  const requestedId = typeof params.exerciseId === 'string' ? params.exerciseId : undefined;
  const exerciseId = (detail ? requestedId : lifts.find((lift) => lift.exerciseId === requestedId)?.exerciseId) ?? lifts[0]?.exerciseId;
  const lift = lifts.find((item) => item.exerciseId === exerciseId);
  const setups = lift?.setups ?? [];
  const requestedMode = exerciseId === requestedId ? liftLoadMode(params.loadMode) : undefined;
  const requestedVariant = exerciseId === requestedId && typeof params.variantId === 'string' ? params.variantId : undefined;
  const hasRequestedSetup = !!requestedMode || requestedVariant !== undefined;
  const series = hasRequestedSetup ? setups.find((setup) => (
    setup.variantId === (requestedVariant || undefined) && (!requestedMode || setup.loadMode === requestedMode)
  )) : setups[0];
  const variantId = series?.variantId ?? (requestedVariant || undefined);
  const exercise = exerciseId ? workoutExerciseDetails({ exerciseId, variantId }) : undefined;
  const loadMode = series?.loadMode ?? requestedMode ?? workoutLoadModes(exercise?.catalog)[0];
  const setupDetail = [exercise?.detail, loadMode !== 'weight' && modeLabel(loadMode)].filter(Boolean).join(' · ');
  const topSets = series?.topSets ?? [];
  const showGuidance = !exercise || topSets.length < 2;
  const showSetups = setups.length > 1 || (!series && setups.length > 0);

  return (
    <SafeAreaView style={styles.screen} edges={detail ? undefined : ['top', 'left', 'right']}>
      {detail && <ScreenHeader title="Lift progress" onBack={() => {
        if (router.canGoBack()) router.back();
        else if (params.historyDate) router.replace({ pathname: '/workout-history', params: { view: 'calendar', date: params.historyDate } });
        else router.replace('/progress');
      }} />}
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {!detail && <Text accessibilityRole="header" style={styles.title}>Progress</Text>}
        {!detail && Platform.OS !== 'web' && <ProgressViewSwitch current="lifts" />}
        {state.status === 'loading' && (
          <ActivityIndicator accessibilityLabel="Loading lift history" color={colors.accent} />
        )}
        {state.status === 'error' && (
          <View style={styles.card}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load lift history.</Text>
            <PrimaryAction label="Try again" onPress={retry} />
          </View>
        )}
        {state.status === 'ready' && exercise && (
          <View style={styles.selector}>
            <Text style={styles.selectorLabel}>Exercise</Text>
            {lifts.length > 0 ? (
              <Link href={{ pathname: '/choose-lift', params: { exerciseId, origin: detail ? 'detail' : undefined } }} push asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={`Change lift, ${exercise.name}`} style={styles.selectorControl}>
                  <Text style={styles.selectedLift}>{exercise.name}</Text>
                  <Text style={styles.link}>Change</Text>
                </Pressable>
              </Link>
            ) : (
              <View style={styles.selectorControl}><Text style={styles.selectedLift}>{exercise.name}</Text></View>
            )}
            {setupDetail ? <Text style={styles.selectorDetail}>{setupDetail}</Text> : null}
            {showSetups && (
              <View role="radiogroup" accessibilityLabel="Lift setup" style={styles.setups}>
                {setups.map((setup) => {
                  const variant = exercise.catalog?.variants?.find((item) => item.id === setup.variantId);
                  const variantName = variant?.label ?? setup.variantId ?? (exercise.catalog?.variants ? 'Unspecified variation' : undefined);
                  const label = [variantName, modeLabel(setup.loadMode)].filter(Boolean).join(' · ');
                  return (
                    <Pressable
                      key={liftSetupKey(setup)}
                      role="radio"
                      aria-checked={series === setup}
                      onPress={() => router.setParams({ variantId: setup.variantId ?? '', loadMode: setup.loadMode })}
                      style={[styles.setup, series === setup && styles.activeSetup]}
                    >
                      <Text style={[styles.selectorDetail, series === setup && styles.activeSetupText]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}
        {state.status === 'ready' && showGuidance && (
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <Text accessibilityRole="header" style={styles.cardTitle}>
                {topSets.length === 1 ? 'One session logged' : exercise ? 'No matching sessions yet' : 'No workout data yet'}
              </Text>
              <Text style={styles.cardDetail}>
                {exercise ? `Log ${exercise.name} with this setup to see a trend.` : 'Log a workout to start tracking your lifts.'}
              </Text>
            </View>
            {!detail && !exercise && (
              <>
                {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
                <PrimaryAction label="Start workout" onPress={() => void chooseFirstExercise()} disabled={starting} />
              </>
            )}
          </View>
        )}
        {series && (
          <LiftTrend key={`${exerciseId}:${liftSetupKey(series)}`} topSets={series.topSets} mode={series.loadMode}
            perHand={series.loadMode === 'weight' && exercise?.catalog?.equipment === 'dumbbells'} />
        )}
      </ScrollView>
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12, gap: 14 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  selector: { gap: 5 },
  selectorLabel: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  selectorControl: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface,
  },
  selectedLift: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  selectorDetail: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  setups: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  setup: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.surface },
  activeSetup: { backgroundColor: colors.control },
  activeSetupText: { color: colors.accent, fontWeight: '700' },
  card: { borderRadius: 20, backgroundColor: colors.surface, paddingTop: 15, paddingBottom: 16, paddingHorizontal: 16, gap: 12 },
  cardHeading: { gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  cardDetail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
