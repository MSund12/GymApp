import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { exerciseCatalog } from '@/data/exercise-catalog';
import type { WorkoutDraft } from '@/data/workout';
import { useWorkoutStart } from '@/hooks/use-workout-start';

function QuickWorkoutPicker() {
  const [exerciseId, setExerciseId] = useState<string>();
  const [opening, setOpening] = useState<WorkoutDraft>();
  const { starting, startError, startWithExercise, openWorkout, resumePrompt, closeResumePrompt } =
    useWorkoutStart({ onOpenWorkout: setOpening });
  const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId && entry.variants);

  usePreventRemove(!opening && (starting || !!exercise), () => {
    if (!starting) setExerciseId(undefined);
  });

  useEffect(() => {
    if (opening) router.replace({ pathname: '/active-workout', params: { workoutId: opening.id } });
  }, [opening]);

  return (
    <>
      <ExercisePicker
        exercise={exercise}
        quickStart
        busy={starting || !!opening}
        error={startError}
        onBack={() => {
          if (exercise) setExerciseId(undefined);
          else if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        onChooseVariation={(id) => {
          Keyboard.dismiss();
          setExerciseId(id);
        }}
        onSelect={(selection) => {
          Keyboard.dismiss();
          void startWithExercise(selection);
        }}
      />
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </>
  );
}

export default function ExercisePickerScreen() {
  const { exerciseId, pickRequest, added, routineId, workoutId, quickStart } = useLocalSearchParams<{
    exerciseId?: string;
    pickRequest?: string;
    added?: string;
    routineId?: string;
    workoutId?: string;
    quickStart?: string;
  }>();
  if (quickStart === '1') return <QuickWorkoutPicker />;

  const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId && entry.variants);

  return (
    <ExercisePicker
      key={exercise?.id ?? 'catalog'}
      exercise={exercise}
      forWorkout={!!workoutId}
      added={pickRequest ? new Set(added?.split(',')) : undefined}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else if (exercise) router.replace({ pathname: '/exercise-picker', params: { pickRequest, added, routineId, workoutId } });
        else router.replace('/');
      }}
      onChooseVariation={(id) => {
        Keyboard.dismiss();
        router.push({ pathname: '/exercise-picker', params: { exerciseId: id, pickRequest, added, routineId, workoutId } });
      }}
      onSelect={(selection) => {
        Keyboard.dismiss();
        if (pickRequest && workoutId) {
          router.dismissTo({ pathname: '/active-workout', params: { ...selection, pickRequest, workoutId } });
        } else if (pickRequest) {
          router.dismissTo({ pathname: '/routine-editor', params: { ...selection, pickRequest, routineId } });
        } else {
          router.dismissTo('/workouts');
        }
      }}
    />
  );
}
