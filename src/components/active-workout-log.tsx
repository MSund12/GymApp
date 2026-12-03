import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { equipmentLabels, exerciseCatalog, muscleGroupLabels, muscles, type ExerciseSelection } from '@/data/exercise-catalog';
import { workoutTitle, type WorkoutDraft } from '@/data/workout';
import { reviewWorkout } from '@/data/workout-validation';

export function workoutExerciseDetails(entry: ExerciseSelection) {
  const catalog = exerciseCatalog.find(({ id }) => id === entry.exerciseId);
  const variant = catalog?.variants?.find(({ id }) => id === entry.variantId);
  const variantName = variant?.label ?? entry.variantId;
  const group = catalog && (catalog.group ?? muscles[catalog.primaryMuscles[0]].group);
  return {
    catalog,
    name: catalog?.name ?? entry.exerciseId,
    variantName,
    detail: [catalog && equipmentLabels[catalog.equipment], group && muscleGroupLabels[group], variantName]
      .filter(Boolean).join(' · '),
  };
}

export function WorkoutSaveError({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.errorCard}>
      <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t save your changes.</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
        <Text style={styles.link}>Try again</Text>
      </Pressable>
    </View>
  );
}

export function ActiveWorkoutLog({ draft, saving, saveFailed, finishing, finishFailed, onRetrySave, onBack, onDiscard, onEdit, onAdd, onFinish }: {
  draft: WorkoutDraft;
  saving: boolean;
  saveFailed: boolean;
  finishing: boolean;
  finishFailed: boolean;
  onRetrySave: () => void;
  onBack: () => void;
  onDiscard: () => void;
  onEdit: (index: number) => void;
  onAdd: () => void;
  onFinish: () => void;
}) {
  const review = reviewWorkout(draft);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="Workout log"
        onBack={onBack}
        disabled={saving || finishing}
        trailingAction={{ label: 'Discard', accessibilityLabel: 'Discard workout', onPress: onDiscard, disabled: finishing }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>{workoutTitle(draft)}</Text>
          <Text style={styles.description}>Workout in progress</Text>
        </View>
        {saveFailed && <WorkoutSaveError onRetry={onRetrySave} />}
        {finishFailed && (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorText}>
              Couldn’t finish the workout. Your draft is still available. Try again.
            </Text>
          </View>
        )}
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Exercises</Text>
          {draft.routine && <Text style={styles.description}>Changes here apply to this workout only.</Text>}
          {draft.exercises.length > 0 ? (
            <View style={styles.list}>
              {draft.exercises.map((entry, index) => {
                const { name, detail } = workoutExerciseDetails(entry);
                const working = entry.sets.filter(({ kind }) => kind === 'working').length;
                const { logged, incomplete } = review.exercises[index];
                const label = entry.variantId ? `${name}, ${detail}` : name;
                return (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${label}`}
                    disabled={finishing}
                    onPress={() => onEdit(index)}
                    style={({ pressed }) => [styles.row, pressed && styles.dimmed]}
                  >
                    <View style={styles.rowText}>
                      <Text style={styles.exercise}>{name}</Text>
                      <Text style={styles.rowDetail}>
                        {detail ? `${detail} · ` : ''}{working} working {working === 1 ? 'set' : 'sets'}
                        {logged ? ` · ${logged} logged` : ''}{incomplete ? ` · ${incomplete} incomplete` : ''}
                      </Text>
                    </View>
                    <Text style={styles.link}>Edit</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : <Text style={styles.description}>No exercises added yet.</Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add exercise"
            disabled={finishing}
            onPress={onAdd}
            style={({ pressed }) => [styles.add, pressed && styles.dimmed]}
          >
            <Text style={styles.addText}>+ Add exercise</Text>
          </Pressable>
        </View>
        {review.logged === 0 && <Text accessibilityLiveRegion="polite" style={styles.description}>Log a set to finish this workout.</Text>}
        {review.incomplete > 0 && (
          <Text accessibilityLiveRegion="polite" style={styles.description}>
            {review.incomplete === 1 ? '1 set still needs reps or load.' : `${review.incomplete} sets still need reps or load.`}
          </Text>
        )}
        {review.logged > 0 && (review.incomplete > 0 || review.unlogged > 0) && (
          <Text style={styles.description}>Only logged sets will be saved.</Text>
        )}
      </ScrollView>
      <PrimaryActionFooter
        label={finishing ? 'Saving workout…' : 'Finish workout'}
        disabled={review.logged === 0 || saving || saveFailed || finishing}
        onPress={onFinish}
      />
    </SafeAreaView>
  );
}

export function WorkoutLoadStatus({ status, onBack, onRetry }: {
  status: 'loading' | 'missing' | 'error'; onBack: () => void; onRetry: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Workout log" onBack={onBack} />
      <View style={[styles.content, styles.section]}>
        <Text accessibilityRole="header" style={styles.title}>Active workout</Text>
        {status === 'loading' && <ActivityIndicator accessibilityLabel="Loading workout" color={colors.accent} />}
        {status === 'missing' && <Text accessibilityRole="alert" style={styles.description}>This workout draft is no longer available.</Text>}
        {status === 'error' && (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t load the workout.</Text>
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
              <Text style={styles.link}>Try again</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 12, gap: 16 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  section: { gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  list: { gap: 8 },
  row: {
    minHeight: 54, flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 12, backgroundColor: colors.surface,
  },
  rowText: { flex: 1, gap: 3 },
  exercise: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  add: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.control },
  addText: { color: colors.accent, fontSize: 15, fontWeight: '500', textAlign: 'center' },
  dimmed: { opacity: 0.65 },
  errorCard: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 12, gap: 4 },
  errorText: { color: colors.error, fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
});
