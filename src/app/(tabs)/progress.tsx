import { Link, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import { useLiftHistory } from '@/hooks/use-lift-history';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatWeightDate } from '@/utils/weight';

export default function ProgressScreen() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId?: string }>();
  const { state, retry } = useLiftHistory();
  const { starting, startError, chooseFirstExercise, resumePrompt, openWorkout, closeResumePrompt } = useWorkoutStart();

  const selectedLift = state.status === 'ready'
    ? state.lifts.find((lift) => lift.exerciseId === exerciseId) ?? state.lifts[0]
    : undefined;
  const exercise = selectedLift && workoutExerciseDetails(selectedLift);
  const firstSession = state.status === 'ready' && state.sessionCount === 1;
  const heading = selectedLift ? (firstSession ? 'Your first workout is logged' : 'Latest workout for this lift') : 'No workout data yet';
  const guidance = firstSession ? 'Log the same exercise on another day to see how it changes.' : undefined;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Progress</Text>
        {state.status === 'loading' && (
          <ActivityIndicator accessibilityLabel="Loading lift history" color={colors.accent} />
        )}
        {state.status === 'error' && (
          <View style={styles.card}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load lift history.</Text>
            <PrimaryAction label="Try again" onPress={retry} />
          </View>
        )}
        {selectedLift && exercise && (
          <View style={styles.selector}>
            <Text style={styles.selectorLabel}>Exercise</Text>
            <Link href={{ pathname: '/choose-lift', params: { exerciseId: selectedLift.exerciseId } }} push asChild>
              <Pressable accessibilityRole="link" accessibilityLabel={`Change lift, ${exercise.name}`} style={styles.selectorControl}>
                <Text style={styles.selectedLift}>{exercise.name}</Text>
                <Text style={styles.link}>Change</Text>
              </Pressable>
            </Link>
            {exercise.detail ? <Text style={styles.selectorDetail}>{exercise.detail}</Text> : null}
          </View>
        )}
        {state.status === 'ready' && (
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <Text accessibilityRole="header" style={styles.cardTitle}>{heading}</Text>
              {!selectedLift && <Text style={styles.cardDetail}>Log a workout to start tracking your lifts.</Text>}
              {guidance && <Text style={styles.cardDetail}>{guidance}</Text>}
            </View>
            {selectedLift && exercise && (
              <Link href={{ pathname: '/workout-summary', params: { workoutId: selectedLift.workoutId } }} push asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={`View workout for ${exercise.name}`} style={styles.lift}>
                  <View style={styles.liftCopy}>
                    <Text style={styles.liftName}>{exercise.name}</Text>
                    <Text style={styles.liftDetail}>{firstSession ? '1 logged session' : formatWeightDate(selectedLift.date)}</Text>
                  </View>
                  <Text style={styles.link}>View workout</Text>
                </Pressable>
              </Link>
            )}
            {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
            <PrimaryAction label="Start workout" onPress={() => void chooseFirstExercise()} disabled={starting} />
          </View>
        )}
      </ScrollView>
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12, gap: 20 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  selector: { gap: 5 },
  selectorLabel: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  selectorControl: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface,
  },
  selectedLift: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  selectorDetail: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  card: { borderRadius: 20, backgroundColor: colors.surface, paddingTop: 15, paddingBottom: 16, paddingHorizontal: 16, gap: 12 },
  cardHeading: { gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  cardDetail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  lift: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
  liftCopy: { flex: 1, gap: 3 },
  liftName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  liftDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
