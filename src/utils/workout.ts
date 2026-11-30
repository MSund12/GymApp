import {
  attachmentLabels, equipmentLabels, exerciseCatalog,
  type Exercise, type ExerciseLoadMode, type ExerciseVariant,
} from '../data/exercise-catalog';
import { displayWeight, isValidDate, localDateKey, POUNDS_PER_KILOGRAM, type WeightUnit } from './weight';

export type SetKind = 'warmup' | 'working';
export type SetLoadMode = ExerciseLoadMode | 'weighted';
export type SetDraft = {
  reps: string;
  load: string;
  mode: SetLoadMode;
  originalKilograms?: number;
};

export type WorkoutExerciseDraft = {
  key: number;
  exerciseId: string;
  variantId: string | null;
  warmup: SetDraft[];
  working: SetDraft[];
};

export type WorkoutDraft = {
  date: string;
  startedAt: number;
  unit: WeightUnit;
  exercises: WorkoutExerciseDraft[];
};

export type LoggedSet = {
  exerciseId: string;
  variantId: string | null;
  exercisePosition: number;
  kind: SetKind;
  position: number;
  reps: number;
  mode: SetLoadMode;
  kilograms: number | null;
};

export type SavedWorkout = Pick<WorkoutDraft, 'date' | 'startedAt'> & {
  id: number;
  finishedAt: number;
  sets: LoggedSet[];
};

export type SavedWorkoutSummary = Omit<SavedWorkout, 'sets'> & {
  exerciseCount: number;
  setCount: number;
};

export const exercisesById = new Map(exerciseCatalog.map((exercise) => [exercise.id, exercise]));
export const setKinds = ['warmup', 'working'] as const;
export const setKindLabels = { warmup: 'Warm-up', working: 'Working' } as const;
const supportedLoadModes: readonly SetLoadMode[] = ['weighted', 'bodyweight', 'added-weight', 'assisted'];

export function createWorkout(unit: WeightUnit, now = new Date()): WorkoutDraft {
  return { date: localDateKey(now), startedAt: now.getTime(), unit, exercises: [] };
}

export function getLoadModes(exercise: Exercise): readonly SetLoadMode[] {
  if (exercise.equipment === 'bodyweight') return ['bodyweight'];
  return exercise.loadModes ?? ['weighted'];
}

export function getExerciseSetup(exercise: Exercise, variant?: ExerciseVariant) {
  const attachment = variant?.attachment ?? exercise.attachment;
  const attachmentName = attachment ? attachmentLabels[attachment] : undefined;
  return [equipmentLabels[exercise.equipment],
    variant?.label === attachmentName ? undefined : variant?.label, attachmentName,
  ].filter(Boolean).join(' · ');
}

export function emptySet(exercise: Exercise): SetDraft {
  return { reps: '', load: '', mode: getLoadModes(exercise)[0] };
}

export function addWorkoutExercise(draft: WorkoutDraft, exercise: Exercise, variant?: ExerciseVariant): WorkoutDraft {
  return {
    ...draft,
    exercises: [...draft.exercises, {
      key: (draft.exercises.at(-1)?.key ?? 0) + 1,
      exerciseId: exercise.id,
      variantId: variant?.id ?? null,
      warmup: [],
      working: [emptySet(exercise)],
    }],
  };
}

function formatLoad(kilograms: number, unit: WeightUnit) {
  return String(Number(displayWeight(kilograms, unit).toFixed(2)));
}

export function editSavedWorkout(workout: SavedWorkout, unit: WeightUnit): WorkoutDraft {
  const exercises = new Map<number, WorkoutExerciseDraft>();
  for (const set of workout.sets) {
    let entry = exercises.get(set.exercisePosition);
    if (!entry) {
      entry = {
        key: set.exercisePosition + 1, exerciseId: set.exerciseId, variantId: set.variantId,
        warmup: [], working: [],
      };
      exercises.set(set.exercisePosition, entry);
    }
    entry[set.kind].push({
      reps: String(set.reps),
      mode: set.mode,
      load: set.kilograms === null ? '' : formatLoad(set.kilograms, unit),
      originalKilograms: set.kilograms ?? undefined,
    });
  }
  return { date: workout.date, startedAt: workout.startedAt, unit, exercises: [...exercises.values()] };
}

export function hasSetInput(set: SetDraft) {
  return Boolean(set.reps.trim() || set.load.trim());
}

function getReps(value: string) {
  const normalized = value.trim();
  return /^\d{1,5}$/.test(normalized) && Number(normalized) > 0 ? Number(normalized) : null;
}

function getKilograms(set: SetDraft, unit: WeightUnit) {
  const normalized = set.load.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(normalized)) return null;
  const amount = Number(normalized);
  // An unchanged display value should preserve the stored precision when editing.
  if (set.originalKilograms !== undefined && amount === Number(formatLoad(set.originalKilograms, unit))) {
    return set.originalKilograms;
  }
  const kilograms = unit === 'lb' ? amount / POUNDS_PER_KILOGRAM : amount;
  return Number.isFinite(kilograms) && kilograms <= 1000 ? kilograms : null;
}

export function getSetErrors(set: SetDraft, unit: WeightUnit) {
  return {
    reps: getReps(set.reps) === null,
    load: set.mode !== 'bodyweight' && getKilograms(set, unit) === null,
  };
}

export function prepareWorkout(draft: WorkoutDraft): { sets: LoggedSet[] } | { error: string } {
  const sets: LoggedSet[] = [];
  for (const [exercisePosition, entry] of draft.exercises.entries()) {
    if (!setKinds.some((kind) => entry[kind].some(hasSetInput))) continue;
    const exercise = exercisesById.get(entry.exerciseId);
    if (!exercise || (exercise.variants
      ? !exercise.variants.some(({ id }) => id === entry.variantId)
      : entry.variantId !== null)) {
      return { error: 'An exercise setup in this workout is unavailable. Remove it before saving.' };
    }

    const modes = getLoadModes(exercise);
    for (const kind of setKinds) {
      for (const [position, set] of entry[kind].entries()) {
        if (!hasSetInput(set)) continue;
        const reps = getReps(set.reps);
        const kilograms = set.mode === 'bodyweight' ? null : getKilograms(set, draft.unit);
        if (!modes.includes(set.mode) || reps === null || (set.mode !== 'bodyweight' && kilograms === null)) {
          const variant = exercise.variants?.find(({ id }) => id === entry.variantId);
          const name = variant ? `${exercise.name} · ${variant.label}` : exercise.name;
          return { error: `Check the reps and load for ${name}, ${setKindLabels[kind].toLowerCase()} set ${position + 1}.` };
        }

        sets.push({
          exerciseId: entry.exerciseId, variantId: entry.variantId, exercisePosition,
          kind, position, reps, mode: set.mode, kilograms,
        });
      }
    }
  }
  return sets.length ? { sets } : { error: 'Enter at least one set before saving.' };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSetDraft(value: unknown): value is SetDraft {
  return isRecord(value) && typeof value.reps === 'string' && typeof value.load === 'string' &&
    supportedLoadModes.some((mode) => mode === value.mode) &&
    (value.originalKilograms === undefined || (typeof value.originalKilograms === 'number' &&
      Number.isFinite(value.originalKilograms) && value.originalKilograms >= 0 && value.originalKilograms <= 1000));
}

function isExerciseDraft(value: unknown): value is WorkoutExerciseDraft {
  return isRecord(value) && typeof value.key === 'number' && Number.isSafeInteger(value.key) &&
    typeof value.exerciseId === 'string' && (typeof value.variantId === 'string' || value.variantId === null) &&
    setKinds.every((kind) => {
      const sets = value[kind];
      return Array.isArray(sets) && sets.every(isSetDraft);
    });
}

export function readWorkoutDraft(raw: string): WorkoutDraft {
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value) || typeof value.date !== 'string' || !isValidDate(value.date) ||
      typeof value.startedAt !== 'number' || !Number.isSafeInteger(value.startedAt) ||
      (value.unit !== 'kg' && value.unit !== 'lb') ||
      !Array.isArray(value.exercises) || !value.exercises.every(isExerciseDraft)) {
    throw new Error('Invalid workout draft');
  }
  return {
    date: value.date,
    startedAt: value.startedAt,
    unit: value.unit,
    exercises: value.exercises,
  };
}
