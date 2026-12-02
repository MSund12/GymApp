import type { Exercise, ExerciseVariant } from './exercise-catalog';

// Local weekday index, with Sunday as 0 and Saturday as 6.
export type RoutineWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type RoutineExercise = {
  readonly exerciseId: Exercise['id'];
  readonly variantId?: ExerciseVariant['id'];
  // Positive integer count of working sets to prefill.
  readonly targetWorkingSets: number;
};

export type Routine = {
  readonly id: string;
  readonly name: string;
  // An empty list means the routine is unscheduled.
  readonly weekdays: readonly RoutineWeekday[];
  // Saved routines have at least one exercise, in workout order.
  readonly exercises: readonly [RoutineExercise, ...RoutineExercise[]];
};
