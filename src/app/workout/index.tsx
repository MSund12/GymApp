import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutSetList } from '@/components/workout-set-list';
import { confirmRemoval, WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { colors } from '@/constants/theme';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { useWorkout } from '@/hooks/use-workout';

export default function WorkoutScreen() {
  const workout = useWorkout();
  const { unit, ready: weightReady, error: weightError } = useWeightHistory();
  const { bottom } = useSafeAreaInsets();
  const [formError, setFormError] = useState('');
  const [finished, setFinished] = useState(false);
  const { draft, busy } = workout;
  const contentStyle = [workoutStyles.content, { paddingBottom: bottom + 24 }];

  async function finishWorkout() {
    Keyboard.dismiss();
    const result = await workout.finish();
    setFormError(result.error ?? '');
    if (result.saved) setFinished(true);
  }

  async function discardWorkout() {
    if (await workout.discard()) router.dismissTo('/workouts');
  }

  return (
    <View style={workoutStyles.screen}>
      <Stack.Screen options={{ title: 'Workout' }} />
      {!workout.ready ? (
        <View style={contentStyle}>
          {workout.error ? (
            <>
              <Text accessibilityRole="alert" style={workoutStyles.errorText}>{workout.error}</Text>
              <WorkoutButton label="Try again" onPress={workout.reload} />
            </>
          ) : <ActivityIndicator color={colors.accent} accessibilityLabel="Loading workout" />}
        </View>
      ) : !draft ? (
        <View style={contentStyle}>
          {finished ? (
            <>
              <Text accessibilityRole="header" style={workoutStyles.title}>Workout saved</Text>
              <Text style={workoutStyles.muted}>Your sets are saved on this device.</Text>
              <WorkoutButton label="Back to Workouts" onPress={() => router.dismissTo('/workouts')} />
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={workoutStyles.title}>Start a workout</Text>
              <WorkoutButton
                label="Start Workout"
                disabled={!weightReady && !weightError}
                onPress={() => workout.start(unit)}
              />
            </>
          )}
        </View>
      ) : (
        <WorkoutSetList
          draft={draft}
          disabled={busy}
          showErrors={Boolean(formError)}
          onEdit={(change) => {
            workout.edit(change);
            setFormError('');
          }}
          header={
            <View style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={workoutStyles.title}>Log your workout</Text>
              <Text style={workoutStyles.muted}>
                {workout.saving ? 'Saving draft…' : workout.error ? 'Draft needs attention' : 'Draft saved on this device'}
              </Text>
            </View>
          }
          footer={
            <View style={{ gap: 12 }}>
              <WorkoutButton label="Add exercise" variant="secondary" disabled={busy} onPress={() => router.push('/workout/exercises')} />
              {formError ? <Text accessibilityRole="alert" style={workoutStyles.errorText}>{formError}</Text> : null}
              {workout.error ? (
                <View style={workoutStyles.errorBox}>
                  <Text accessibilityRole="alert" style={workoutStyles.errorText}>{workout.error}</Text>
                  <WorkoutButton label="Retry autosave" variant="secondary" disabled={busy} onPress={workout.retrySave} />
                </View>
              ) : null}
              {draft.exercises.length > 0 && (
                <WorkoutButton label={busy ? 'Saving…' : 'Finish workout'} disabled={busy} onPress={finishWorkout} />
              )}
              <WorkoutButton
                label="Discard workout"
                variant="danger"
                disabled={busy}
                onPress={() => confirmRemoval(
                  'Discard workout?', 'The exercises and sets in this draft will be removed.',
                  discardWorkout, 'Discard workout',
                )}
              />
            </View>
          }
        />
      )}
    </View>
  );
}
