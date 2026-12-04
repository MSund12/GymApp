import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import type { WorkoutDraft } from '@/data/workout';
import { useWorkoutStart } from '@/hooks/use-workout-start';

function QuickWorkoutPicker() {
  const [opening, setOpening] = useState<WorkoutDraft>();
  const { starting, startError, startWithExercise, openWorkout, resumePrompt, closeResumePrompt } =
    useWorkoutStart({ onOpenWorkout: setOpening });
  usePreventRemove(!opening && starting, () => {});

  useEffect(() => {
    if (opening) router.replace({ pathname: '/active-workout', params: { workoutId: opening.id } });
  }, [opening]);

  return (
    <>
      <ExercisePicker
        busy={starting || !!opening}
        error={startError}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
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
  const { pickRequest, added, routineId, workoutId, quickStart } = useLocalSearchParams<{
    pickRequest?: string;
    added?: string;
    routineId?: string;
    workoutId?: string;
    quickStart?: string;
  }>();
  if (quickStart === '1') return <QuickWorkoutPicker />;

  return (
    <ExercisePicker
      forWorkout={!!workoutId}
      added={pickRequest ? new Set(added?.split(',')) : undefined}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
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
