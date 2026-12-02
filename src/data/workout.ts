import type { ExerciseLoadMode, ExerciseSelection, ExerciseVariant } from './exercise-catalog';
import type { Routine } from './routine';

export type WorkoutRoutineSnapshot = Pick<Routine, 'id' | 'name' | 'exercises'>;

type WorkoutLoad =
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
};

export type WorkoutExercise = ExerciseSelection & {
  readonly sets: readonly WorkoutSet[];
};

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
