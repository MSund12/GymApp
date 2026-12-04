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
  readonly loggedAt?: number;
};

export type WorkoutExercise = ExerciseSelection & {
  readonly sets: readonly WorkoutSet[];
};

export function initialWorkoutSet(selection: ExerciseSelection, kind: WorkoutSet['kind']): WorkoutSet {
  return { kind, variantId: selection.variantId, load: selection.loadMode ? { mode: selection.loadMode } : undefined };
}

export function initialWorkoutExercise(selection: ExerciseSelection, workingSets = 1): WorkoutExercise {
  return { ...selection, sets: Array.from({ length: workingSets }, () => initialWorkoutSet(selection, 'working')) };
}

export type WorkoutDraft = {
  readonly id: string;
  readonly startedAt: number; // Unix time in milliseconds.
  readonly customName?: string;
  readonly routineId?: Routine['id'] | null; // Null clears the link while retaining the snapshot.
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
  return workout.customName || workout.routine?.name || 'Quick workout';
}

export function workoutRoutineId({ routineId, routine }: WorkoutDraft): Routine['id'] | null {
  return routineId === undefined ? routine?.id ?? null : routineId;
}

export function pendingWorkoutRoutines(routines: readonly Routine[], savedWorkouts: readonly WorkoutRecord[]) {
  const completed = new Set(savedWorkouts.map(workoutRoutineId));
  return routines.filter(({ id }) => !completed.has(id));
}

export function countWorkoutSets(sets: readonly WorkoutSet[], loggedOnly = false) {
  let working = 0;
  let warmup = 0;
  for (const set of sets) {
    if (loggedOnly && !set.logged) continue;
    if (set.kind === 'working') working += 1;
    else warmup += 1;
  }
  return { working, warmup };
}

export function workoutDurationLabel(workout: WorkoutRecord) {
  const minutes = Math.floor((workout.finishedAt - workout.startedAt) / 60_000);
  return minutes === 0 ? '<1 min' : `${minutes} min`;
}
