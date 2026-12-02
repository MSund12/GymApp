import type { ExerciseSelection } from './exercise-catalog';

export const routineWeekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Local weekday index, with Sunday as 0 and Saturday as 6.
export type RoutineWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const routineWeekdayOrder = [1, 2, 3, 4, 5, 6, 0] as const satisfies readonly RoutineWeekday[];

export type RoutineExercise = ExerciseSelection & {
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
