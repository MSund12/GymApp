import type { ExerciseSelection } from './exercise-catalog';
import { exerciseCatalog } from './exercise-catalog';
import { workoutTitle, type WorkoutExercise, type WorkoutLoad, type WorkoutRecord, type WorkoutSet } from './workout';
import { workoutLoadModes } from './workout-validation';

export type LiftLoadMode = WorkoutLoad['mode'];
export type LiftSetup = { variantId?: ExerciseSelection['variantId']; loadMode: LiftLoadMode };

export type LiftTopSet = {
  workoutId: WorkoutRecord['id'];
  workoutName: string;
  date: WorkoutRecord['localDate'];
  value: number;
  reps?: number;
};

export type LoggedLift = {
  exerciseId: ExerciseSelection['exerciseId'];
  setups: (LiftSetup & { topSets: LiftTopSet[] })[];
};

const catalogById = new Map(exerciseCatalog.map((exercise) => [exercise.id, exercise]));

export function liftLoadMode(value: unknown): LiftLoadMode | undefined {
  if (value === 'weight' || value === 'bodyweight' || value === 'added-weight' || value === 'assisted') return value;
}

export function liftSetupKey(setup: LiftSetup) {
  return JSON.stringify([setup.variantId ?? null, setup.loadMode]);
}

function defaultLoadMode(exerciseId: string) {
  return workoutLoadModes(catalogById.get(exerciseId))[0];
}

function setSetup(exercise: ExerciseSelection, set: WorkoutSet | undefined, defaultMode: LiftLoadMode): LiftSetup {
  return {
    variantId: set?.variantId ?? exercise.variantId,
    loadMode: set?.load?.mode ?? defaultMode,
  };
}

export function exerciseProgressSetup(exercise: WorkoutExercise): LiftSetup {
  const set = exercise.sets.find((item) => item.kind === 'working' && item.logged)
    ?? exercise.sets.find((item) => item.kind === 'working')
    ?? exercise.sets.find((item) => item.logged);
  return setSetup(exercise, set, defaultLoadMode(exercise.exerciseId));
}

export function isBetterLiftSet(candidate: LiftTopSet, current: LiftTopSet, mode: LiftLoadMode) {
  if (candidate.value === current.value) return (candidate.reps ?? 0) > (current.reps ?? 0);
  // Less assistance means more resistance.
  return mode === 'assisted' ? candidate.value < current.value : candidate.value > current.value;
}

export function summarizeLiftHistory(workouts: readonly WorkoutRecord[]): LoggedLift[] {
  const lifts = new Map<string, LoggedLift>();
  // Saved workouts arrive newest first. Each compatible setup keeps one top set per workout.
  for (const workout of workouts) {
    const workoutName = workoutTitle(workout);
    for (const exercise of workout.exercises) {
      const { exerciseId } = exercise;
      const defaultMode = defaultLoadMode(exerciseId);
      for (const set of exercise.sets) {
        if (set.kind !== 'working' || !set.logged) continue;
        const setup = setSetup(exercise, set, defaultMode);
        const value = setup.loadMode === 'bodyweight' ? set.reps
          : set.load && set.load.mode !== 'bodyweight' ? set.load.kilograms : undefined;
        if (value === undefined || !Number.isFinite(value) || value < 0 || (setup.loadMode === 'bodyweight' && value === 0)) continue;

        let lift = lifts.get(exerciseId);
        if (!lift) {
          lift = { exerciseId, setups: [] };
          lifts.set(exerciseId, lift);
        }
        let series = lift.setups.find(({ variantId, loadMode }) => variantId === setup.variantId && loadMode === setup.loadMode);
        if (!series) {
          series = { ...setup, topSets: [] };
          lift.setups.push(series);
        }
        const point = { workoutId: workout.id, workoutName, date: workout.localDate, value, reps: set.reps };
        const previous = series.topSets.at(-1);
        if (previous?.workoutId !== workout.id) {
          series.topSets.push(point);
        } else if (isBetterLiftSet(point, previous, setup.loadMode)) {
          series.topSets[series.topSets.length - 1] = point;
        }
      }
    }
  }
  return [...lifts.values()];
}
