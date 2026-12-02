import { exerciseCatalog, type Exercise } from './exercise-catalog';
import type { WorkoutDraft, WorkoutLoad, WorkoutSet } from './workout';

type LoadMode = WorkoutLoad['mode'];
type SetStatus = 'blank' | 'incomplete' | 'unlogged' | 'logged';

export function workoutLoadModes(exercise?: Exercise): readonly [LoadMode, ...LoadMode[]] {
  return exercise?.equipment === 'bodyweight' ? ['bodyweight'] : exercise?.loadModes ?? ['weight'];
}

export function reviewWorkoutSet(entry: WorkoutSet, modes: ReturnType<typeof workoutLoadModes>) {
  const mode = entry.load && modes.includes(entry.load.mode) ? entry.load.mode : modes[0];
  const kilograms = entry.load?.mode === mode && entry.load.mode !== 'bodyweight' ? entry.load.kilograms : undefined;
  const needsReps = entry.reps === undefined || !Number.isSafeInteger(entry.reps) || entry.reps < 1;
  const needsLoad = mode !== 'bodyweight' && (kilograms === undefined || !Number.isFinite(kilograms) || kilograms < 0);
  const canLog = !needsReps && !needsLoad;
  const started = entry.reps !== undefined || entry.load !== undefined || entry.logged;
  const logged = canLog && entry.logged && (entry.load === undefined || entry.load.mode === mode);
  const status: SetStatus = logged ? 'logged' : canLog ? 'unlogged' : started ? 'incomplete' : 'blank';
  return { mode, kilograms, needsReps, needsLoad, canLog, status };
}

export function reviewWorkout(draft: WorkoutDraft) {
  const exercises = draft.exercises.map(({ exerciseId, sets }) => {
    const modes = workoutLoadModes(exerciseCatalog.find(({ id }) => id === exerciseId));
    const counts = { logged: 0, incomplete: 0, unlogged: 0 };
    for (const set of sets) {
      const { status } = reviewWorkoutSet(set, modes);
      if (status !== 'blank') counts[status] += 1;
    }
    return counts;
  });
  const totals = exercises.reduce((total, counts) => ({
    logged: total.logged + counts.logged,
    incomplete: total.incomplete + counts.incomplete,
    unlogged: total.unlogged + counts.unlogged,
  }), { logged: 0, incomplete: 0, unlogged: 0 });
  return { ...totals, exercises };
}

export function loggedWorkoutExercises(draft: WorkoutDraft): WorkoutDraft['exercises'] {
  return draft.exercises.flatMap((exercise) => {
    const modes = workoutLoadModes(exerciseCatalog.find(({ id }) => id === exercise.exerciseId));
    const sets = exercise.sets.filter((set) => reviewWorkoutSet(set, modes).status === 'logged');
    return sets.length ? [{ ...exercise, sets }] : [];
  });
}
