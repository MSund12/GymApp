import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DatePicker } from '@/components/date-picker';
import { WorkoutExercisePicker } from '@/components/workout-exercise-picker';
import { WorkoutSetList } from '@/components/workout-set-list';
import { WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { colors } from '@/constants/theme';
import { loadSavedWorkout, updateSavedWorkout } from '@/data/workout-storage';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { addWorkoutExercise, editSavedWorkout, prepareWorkout, type SavedWorkout } from '@/utils/workout';
import type { WeightUnit } from '@/utils/weight';

function backToWorkouts() {
  router.dismissTo('/workouts');
}

function SavedWorkoutEditor({ workout, unit }: { workout: SavedWorkout; unit: WeightUnit }) {
  const [draft, setDraft] = useState(() => editSavedWorkout(workout, unit));
  const [showPicker, setShowPicker] = useState(false);
  const [formError, setFormError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  async function save() {
    if (savingRef.current) return;
    Keyboard.dismiss();
    setSaveError('');
    const result = prepareWorkout(draft);
    if ('error' in result) {
      setFormError(result.error);
      return;
    }
    setFormError('');
    savingRef.current = true;
    setSaving(true);
    try {
      await updateSavedWorkout(workout.id, draft.date, result.sets);
      backToWorkouts();
    } catch {
      setSaveError('Could not save your changes. Try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <WorkoutSetList
        draft={draft}
        disabled={saving}
        showErrors={Boolean(formError)}
        onEdit={(change) => {
          setDraft(change);
          setFormError('');
        }}
        header={
          <View style={{ gap: 12 }}>
            <DatePicker value={draft.date} onChange={(date) => setDraft((current) => ({ ...current, date }))} disabled={saving} />
          </View>
        }
        footer={
          <View style={{ gap: 12 }}>
            <WorkoutButton label="Add exercise" variant="secondary" disabled={saving} onPress={() => { Keyboard.dismiss(); setShowPicker(true); }} />
            {formError || saveError ? <Text accessibilityRole="alert" style={workoutStyles.errorText}>{formError || saveError}</Text> : null}
            <WorkoutButton label={saving ? 'Saving…' : 'Save changes'} disabled={saving} onPress={save} />
            <WorkoutButton label="Cancel" variant="secondary" disabled={saving} onPress={backToWorkouts} />
          </View>
        }
      />
      <Modal visible={showPicker} onRequestClose={() => setShowPicker(false)} animationType="slide">
        {showPicker && (
          <SafeAreaView edges={['top']} style={workoutStyles.screen}>
            <WorkoutExercisePicker
              onClose={() => setShowPicker(false)}
              onAdd={(exercise, variant) => {
                setDraft((current) => addWorkoutExercise(current, exercise, variant));
                setFormError('');
                setShowPicker(false);
                return true;
              }}
            />
          </SafeAreaView>
        )}
      </Modal>
    </>
  );
}

function LoadSavedWorkoutEditor({ id }: { id: number }) {
  const { unit, ready: weightReady, error: weightError } = useWeightHistory();
  const [workout, setWorkout] = useState<SavedWorkout | null>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    loadSavedWorkout(id).then(
      (saved) => { if (current) setWorkout(saved); },
      () => { if (current) setError('Could not open this workout.'); },
    );
    return () => { current = false; };
  }, [id, retry]);

  if (workout && (weightReady || weightError)) {
    return <SavedWorkoutEditor workout={workout} unit={unit} />;
  }
  return (
    <View style={workoutStyles.content}>
      {error || workout === null ? (
        <>
          <Text accessibilityRole="alert" style={workoutStyles.errorText}>{error || 'Workout not found.'}</Text>
          {error && <WorkoutButton label="Try again" onPress={() => { setError(''); setRetry((value) => value + 1); }} />}
          <WorkoutButton label="Back to Workouts" variant="secondary" onPress={backToWorkouts} />
        </>
      ) : <ActivityIndicator color={colors.accent} accessibilityLabel="Loading workout" />}
    </View>
  );
}

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const workoutId = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : 0;
  return (
    <View style={workoutStyles.screen}>
      <Stack.Screen options={{ title: 'Edit workout' }} />
      {Number.isSafeInteger(workoutId) && workoutId > 0 ? (
        <LoadSavedWorkoutEditor key={workoutId} id={workoutId} />
      ) : (
        <View style={workoutStyles.content}>
          <Text accessibilityRole="alert" style={workoutStyles.errorText}>Workout not found.</Text>
          <WorkoutButton label="Back to Workouts" onPress={backToWorkouts} />
        </View>
      )}
    </View>
  );
}
