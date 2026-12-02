import { router, useNavigation } from 'expo-router';
import { useRef, useState } from 'react';

import type { ExerciseSelection } from '@/data/exercise-catalog';
import type { Routine } from '@/data/routine';
import type { WorkoutDraft } from '@/data/workout';
import { getActiveWorkoutDraft, startEmptyWorkout, startQuickWorkout, startRoutineWorkout, WorkoutAlreadyOpenError } from '@/data/workout-storage';

export function useWorkoutStart({ onUnavailable, onDraft, onOpenWorkout }: {
  onUnavailable?: () => void;
  onDraft?: (draft: WorkoutDraft) => void;
  onOpenWorkout?: (draft: WorkoutDraft) => void;
} = {}) {
  const navigation = useNavigation();
  const [resumePrompt, setResumePrompt] = useState<WorkoutDraft | null>(null);
  const [startError, setStartError] = useState('');
  const [starting, setStarting] = useState(false);
  const inFlight = useRef(false);

  function openWorkout(draft: WorkoutDraft) {
    setResumePrompt(null);
    setStartError('');
    onDraft?.(draft);
    if (onOpenWorkout) onOpenWorkout(draft);
    else router.push({ pathname: '/active-workout', params: { workoutId: draft.id } });
  }

  async function runStart(createDraft: () => Promise<WorkoutDraft | null>, onEmpty?: () => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setStarting(true);
    setStartError('');
    try {
      const draft = await createDraft();
      if (!navigation.isFocused()) return;
      if (draft) openWorkout(draft);
      else if (onEmpty) onEmpty();
      else {
        setStartError('This routine is no longer available.');
        onUnavailable?.();
      }
    } catch (error) {
      if (!navigation.isFocused()) return;
      if (error instanceof WorkoutAlreadyOpenError) {
        onDraft?.(error.draft);
        setResumePrompt(error.draft);
      } else {
        setStartError('Couldn’t start the workout. Try again.');
      }
    } finally {
      inFlight.current = false;
      setStarting(false);
    }
  }

  function chooseFirstExercise() {
    return runStart(async () => {
      const draft = await getActiveWorkoutDraft();
      if (draft) throw new WorkoutAlreadyOpenError(draft);
      return null;
    }, () => router.push({ pathname: '/exercise-picker', params: { quickStart: '1' } }));
  }

  return {
    starting, startError, resumePrompt, openWorkout, chooseFirstExercise,
    closeResumePrompt: () => setResumePrompt(null),
    startWorkout: (routineId?: Routine['id']) => runStart(() => routineId ? startRoutineWorkout(routineId) : startEmptyWorkout()),
    startWithExercise: (selection: ExerciseSelection) => runStart(() => startQuickWorkout(selection)),
  };
}
