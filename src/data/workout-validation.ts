import { exerciseCatalog, type Exercise } from './exercise-catalog';
import type { WorkoutDraft, WorkoutLoad, WorkoutSet } from './workout';

type LoadMode = WorkoutLoad['mode'];
type SetStatus = 'blank' | 'incomplete' | 'complete';

export function workoutLoadModes(exercise?: Exercise): readonly [LoadMode, ...LoadMode[]] {
  return exercise?.equipment === 'bodyweight' ? ['bodyweight'] : exercise?.loadModes ?? ['weight'];
}

export function reviewWorkoutSet(entry: WorkoutSet, modes: ReturnType<typeof workoutLoadModes>, selectedMode = modes[0]) {
  const mode = entry.load && modes.includes(entry.load.mode) ? entry.load.mode : selectedMode;
  const kilograms = entry.load?.mode === mode && entry.load.mode !== 'bodyweight' ? entry.load.kilograms : undefined;
  const needsReps = entry.reps === undefined || !Number.isSafeInteger(entry.reps) || entry.reps < 1;
  const needsLoad = mode !== 'bodyweight' && (kilograms === undefined || !Number.isFinite(kilograms) || kilograms < 0);
  const started = entry.reps !== undefined || kilograms !== undefined;
  const status: SetStatus = !needsReps && !needsLoad ? 'complete' : started ? 'incomplete' : 'blank';
  return { mode, kilograms, status };
}

export function reviewWorkout(draft: WorkoutDraft) {
  const counts = { complete: 0, incomplete: 0 };
  for (const { exerciseId, loadMode, sets } of draft.exercises) {
    const modes = workoutLoadModes(exerciseCatalog.find(({ id }) => id === exerciseId));
    for (const set of sets) {
      const { status } = reviewWorkoutSet(set, modes, loadMode);
      if (status !== 'blank') counts[status] += 1;
    }
  }
  return counts;
}

export function completedWorkoutExercises(draft: WorkoutDraft): WorkoutDraft['exercises'] {
  return draft.exercises.flatMap((exercise) => {
    const modes = workoutLoadModes(exerciseCatalog.find(({ id }) => id === exercise.exerciseId));
    const sets = exercise.sets.flatMap((set): WorkoutSet[] => {
      const { status, mode, kilograms } = reviewWorkoutSet(set, modes, exercise.loadMode);
      if (status !== 'complete') return [];
      return [{
        ...set,
        variantId: set.variantId ?? exercise.variantId,
        load: mode === 'bodyweight' ? { mode } : { mode, kilograms },
        logged: true,
      }];
    });
    return sets.length ? [{ ...exercise, sets }] : [];
  });
}
