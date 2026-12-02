import type { ExerciseLoadMode, ExerciseSelection, ExerciseVariant } from './exercise-catalog';
import type { Routine } from './routine';

export type WorkoutRoutineSnapshot = Pick<Routine, 'id' | 'name' | 'exercises'>;

export type WorkoutLoad =
  | { readonly mode: 'bodyweight' }
  | {
    readonly mode: 'weight' | Exclude<ExerciseLoadMode, 'bodyweight'>;
    // For assistance, this is the amount of bodyweight offset. An empty draft field is undefined.
    readonly kilograms?: number;
  };

export type WorkoutSet = {
  readonly kind: 'warmup' | 'working';
  readonly variantId?: ExerciseVariant['id'];
  readonly reps?: number;
  readonly load?: WorkoutLoad;
  readonly logged?: boolean;
};

export type WorkoutExercise = ExerciseSelection & {
  readonly sets: readonly WorkoutSet[];
};

export function initialWorkoutExercise(selection: ExerciseSelection): WorkoutExercise {
  return { ...selection, sets: [{ kind: 'working', variantId: selection.variantId }] };
}

export type WorkoutDraft = {
  readonly id: string;
  readonly startedAt: number; // Unix time in milliseconds.
  readonly routine?: WorkoutRoutineSnapshot;
  readonly exercises: readonly WorkoutExercise[];
};

export type WorkoutRecord = WorkoutDraft & {
  readonly finishedAt: number;
  readonly localDate: string; // Calendar day in the device's local time at completion.
};

export class WorkoutAlreadyOpenError extends Error {
  readonly draft: WorkoutDraft;

  constructor(draft: WorkoutDraft) {
    super('A workout draft is already open.');
    this.name = 'WorkoutAlreadyOpenError';
    this.draft = draft;
  }
}

export function workoutTitle(workout: WorkoutDraft) {
  return workout.routine?.name || 'Quick workout';
}
