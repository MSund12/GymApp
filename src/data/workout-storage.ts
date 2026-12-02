import { isValidDate } from '../utils/weight';
import { getGymDatabase } from './gym-database';
import { isRoutineExerciseList } from './routine';
import type { WorkoutDraft, WorkoutExercise, WorkoutRecord, WorkoutRoutineSnapshot } from './workout';

type WorkoutRow = {
  id: string;
  started_at: number;
  finished_at: number | null;
  local_date: string | null;
  routine_id: string | null;
  routine_json: string | null;
  exercises_json: string;
};

type Completion = Pick<WorkoutRecord, 'finishedAt' | 'localDate'>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isWorkoutLoad(value: unknown) {
  if (value === undefined) return true;
  if (!isObject(value)) return false;
  const { mode, kilograms } = value;
  if (mode === 'bodyweight') return kilograms === undefined;
  return (mode === 'weight' || mode === 'assisted' || mode === 'added-weight') &&
    (kilograms === undefined || (typeof kilograms === 'number' && Number.isFinite(kilograms) && kilograms >= 0));
}

function isWorkoutSet(value: unknown) {
  if (!isObject(value)) return false;
  const { kind, variantId, reps, load } = value;
  return (kind === 'warmup' || kind === 'working') &&
    (variantId === undefined || isId(variantId)) &&
    (reps === undefined || (typeof reps === 'number' && Number.isSafeInteger(reps) && reps >= 0)) &&
    isWorkoutLoad(load);
}

function readExercises(value: unknown): readonly WorkoutExercise[] {
  if (!Array.isArray(value) || !value.every((exercise: unknown) => (
    isObject(exercise) && isId(exercise.exerciseId) &&
    (exercise.variantId === undefined || isId(exercise.variantId)) &&
    Array.isArray(exercise.sets) && exercise.sets.every(isWorkoutSet)
  ))) {
    throw new Error('Invalid workout exercises.');
  }
  return value;
}

function readRoutineSnapshot(id: unknown, plan: unknown): WorkoutRoutineSnapshot {
  if (!isId(id) || !isObject(plan) || typeof plan.name !== 'string' || !isRoutineExerciseList(plan.exercises)) {
    throw new Error('Invalid workout routine snapshot.');
  }
  return { id, name: plan.name, exercises: plan.exercises };
}

function readCompletion(startedAt: number, finishedAt: unknown, localDate: unknown): Completion {
  if (typeof finishedAt !== 'number' || !Number.isSafeInteger(finishedAt) || finishedAt < startedAt ||
      typeof localDate !== 'string' || !isValidDate(localDate)) {
    throw new Error('Invalid workout completion date or time.');
  }
  return { finishedAt, localDate };
}

function readDraft(row: WorkoutRow): WorkoutDraft {
  const draft: WorkoutDraft = {
    id: row.id,
    startedAt: row.started_at,
    exercises: readExercises(JSON.parse(row.exercises_json)),
  };
  if (row.routine_json === null) return draft;
  return { ...draft, routine: readRoutineSnapshot(row.routine_id, JSON.parse(row.routine_json)) };
}

function readWorkout(row: WorkoutRow): WorkoutRecord {
  return { ...readDraft(row), ...readCompletion(row.started_at, row.finished_at, row.local_date) };
}

async function writeWorkout(workout: WorkoutDraft, completion?: Completion) {
  if (!isId(workout.id) || !Number.isSafeInteger(workout.startedAt)) {
    throw new Error('Invalid workout ID or start time.');
  }
  const exercises = readExercises(workout.exercises);
  const routine = workout.routine && readRoutineSnapshot(workout.routine.id, workout.routine);
  const database = await getGymDatabase();

  // Start time and routine provenance are fixed at insertion. Late draft writes cannot reopen a saved workout.
  await database.runAsync(`
    INSERT INTO workouts (id, started_at, finished_at, local_date, routine_id, routine_json, exercises_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      finished_at = excluded.finished_at,
      local_date = excluded.local_date,
      exercises_json = excluded.exercises_json
    WHERE workouts.finished_at IS NULL
  `, [
    workout.id,
    workout.startedAt,
    completion?.finishedAt ?? null,
    completion?.localDate ?? null,
    routine?.id ?? null,
    routine ? JSON.stringify({ name: routine.name, exercises: routine.exercises }) : null,
    JSON.stringify(exercises),
  ]);
}

export async function saveWorkoutDraft(draft: WorkoutDraft): Promise<void> {
  await writeWorkout(draft);
}

export async function getWorkoutDraft(id: WorkoutDraft['id']): Promise<WorkoutDraft | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE id = ? AND finished_at IS NULL', id,
  );
  return row ? readDraft(row) : null;
}

export async function listWorkoutDrafts(): Promise<WorkoutDraft[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE finished_at IS NULL ORDER BY started_at DESC, id',
  );
  return rows.map(readDraft);
}

export async function saveWorkout(workout: WorkoutRecord): Promise<WorkoutRecord['id']> {
  const completion = readCompletion(workout.startedAt, workout.finishedAt, workout.localDate);
  await writeWorkout(workout, completion);
  return workout.id;
}

export async function getWorkout(id: WorkoutRecord['id']): Promise<WorkoutRecord | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE id = ? AND finished_at IS NOT NULL', id,
  );
  return row ? readWorkout(row) : null;
}

export async function listWorkouts(): Promise<WorkoutRecord[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY finished_at DESC, id',
  );
  return rows.map(readWorkout);
}
