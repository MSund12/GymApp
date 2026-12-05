import { isValidDate, localDateKey } from '../utils/weight';
import { exerciseCatalog, isExerciseLoadMode, type ExerciseSelection } from './exercise-catalog';
import { notifyGymChanges } from './gym-changes';
import { getGymDatabase } from './gym-database';
import { changeRestTimer, defaultRestTimer, isRestTimer, type RestTimer, type RestTimerAction } from './rest-timer';
import { isRoutineExerciseList, type Routine } from './routine';
import { getRoutine } from './routine-storage';
import { countWorkoutSets, initialWorkoutExercise, workoutRoutineId, WorkoutAlreadyOpenError, type WorkoutDraft, type WorkoutExercise, type WorkoutRecord, type WorkoutRoutineSnapshot } from './workout';
import { completedWorkoutExercises } from './workout-validation';

export { WorkoutAlreadyOpenError } from './workout';

type WorkoutRow = {
  id: string;
  started_at: number;
  finished_at: number | null;
  local_date: string | null;
  custom_name: string | null;
  routine_id: string | null;
  routine_snapshot_id: string | null;
  routine_json: string | null;
  exercises_json: string;
};

type Completion = Pick<WorkoutRecord, 'finishedAt' | 'localDate'>;

const openDraftsQuery = 'SELECT * FROM workouts WHERE finished_at IS NULL ORDER BY started_at DESC, id';
const pendingWrites = new Map<WorkoutDraft['id'], Promise<unknown>>();

function queueWorkoutWrite<T>(id: WorkoutDraft['id'], write: () => Promise<T>): Promise<T> {
  const previous = pendingWrites.get(id);
  const pending = previous ? previous.then(write, write) : write();
  pendingWrites.set(id, pending);
  return pending.finally(() => {
    if (pendingWrites.get(id) === pending) pendingWrites.delete(id);
  });
}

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
  const { kind, variantId, reps, load, logged, loggedAt } = value;
  return (kind === 'warmup' || kind === 'working') &&
    (variantId === undefined || isId(variantId)) &&
    (reps === undefined || (typeof reps === 'number' && Number.isSafeInteger(reps) && reps >= 0)) &&
    (loggedAt === undefined || (typeof loggedAt === 'number' && Number.isSafeInteger(loggedAt) && loggedAt > 0)) &&
    isWorkoutLoad(load) && (logged === undefined || typeof logged === 'boolean');
}

function readExercises(value: unknown): readonly WorkoutExercise[] {
  if (!Array.isArray(value) || !value.every((exercise: unknown) => (
    isObject(exercise) && isId(exercise.exerciseId) &&
    (exercise.variantId === undefined || isId(exercise.variantId)) &&
    (exercise.loadMode === undefined || isExerciseLoadMode(exercise.loadMode)) &&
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
    customName: row.custom_name ?? undefined,
    routineId: row.routine_id,
    exercises: readExercises(JSON.parse(row.exercises_json)),
  };
  if (row.routine_json === null) return draft;
  return { ...draft, routine: readRoutineSnapshot(row.routine_snapshot_id, JSON.parse(row.routine_json)) };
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

  // Updates leave both the saved plan and any cleared routine link intact.
  await database.runAsync(`
    INSERT INTO workouts (id, started_at, finished_at, local_date, routine_snapshot_id, routine_json, routine_id, exercises_json, custom_name)
    VALUES (?, ?, ?, ?, ?, ?, (SELECT id FROM routines WHERE id = ?), ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      finished_at = excluded.finished_at,
      local_date = excluded.local_date,
      exercises_json = excluded.exercises_json,
      rest_timer_json = CASE WHEN excluded.finished_at IS NULL THEN workouts.rest_timer_json ELSE NULL END
    WHERE workouts.finished_at IS NULL
  `, [
    workout.id,
    workout.startedAt,
    completion?.finishedAt ?? null,
    completion?.localDate ?? null,
    routine?.id ?? null,
    routine ? JSON.stringify({ name: routine.name, exercises: routine.exercises }) : null,
    workoutRoutineId(workout),
    JSON.stringify(exercises),
    workout.customName ?? null,
  ]);
}

function startWorkout(exercises: readonly WorkoutExercise[]): Promise<WorkoutDraft>;
function startWorkout(exercises: readonly WorkoutExercise[], routine: WorkoutRoutineSnapshot): Promise<WorkoutDraft | null>;
async function startWorkout(exercises: readonly WorkoutExercise[], routine?: WorkoutRoutineSnapshot): Promise<WorkoutDraft | null> {
  const database = await getGymDatabase();
  // Check the draft slot and the routine in the same write, including after a concurrent deletion.
  const row = await database.getFirstAsync<WorkoutRow>(`
    INSERT INTO workouts (id, started_at, routine_snapshot_id, routine_json, routine_id, exercises_json)
    SELECT lower(hex(randomblob(16))), ?1, ?2, ?3, ?2, ?4
    WHERE NOT EXISTS (SELECT 1 FROM workouts WHERE finished_at IS NULL)
      AND (?2 IS NULL OR EXISTS (SELECT 1 FROM routines WHERE id = ?2))
    RETURNING *
  `, Date.now(), routine?.id ?? null,
  routine ? JSON.stringify({ name: routine.name, exercises: routine.exercises }) : null,
  JSON.stringify(exercises));
  if (row) {
    notifyGymChanges('draft');
    return readDraft(row);
  }

  const existing = await getActiveWorkoutDraft();
  if (existing) throw new WorkoutAlreadyOpenError(existing);
  if (routine && !await getRoutine(routine.id)) return null;
  throw new Error('Could not start the workout.');
}

export async function startRoutineWorkout(routineId: Routine['id']): Promise<WorkoutDraft | null> {
  const routine = await getRoutine(routineId);
  if (!routine) return null;

  const exercises = routine.exercises.map(({ exerciseId, variantId, loadMode, targetWorkingSets }) => {
    const exercise = exerciseCatalog.find(({ id }) => id === exerciseId);
    return initialWorkoutExercise({
      exerciseId,
      variantId: variantId ?? exercise?.variants?.[0].id,
      loadMode: loadMode ?? exercise?.loadModes?.[0],
    }, targetWorkingSets);
  });
  return startWorkout(exercises, routine);
}

export function startEmptyWorkout() {
  return startWorkout([]);
}

export function startQuickWorkout(selection: ExerciseSelection) {
  return startWorkout([initialWorkoutExercise(selection)]);
}

export async function saveWorkoutDraft(draft: WorkoutDraft): Promise<void> {
  await queueWorkoutWrite(draft.id, () => writeWorkout(draft));
  notifyGymChanges('draft');
}

/** Apply an edit to the latest draft and persist it before returning. */
export function updateWorkoutDraft(
  id: WorkoutDraft['id'],
  editExercises: (exercises: WorkoutDraft['exercises']) => WorkoutDraft['exercises'],
): Promise<WorkoutDraft | null> {
  return queueWorkoutWrite(id, async () => {
    const draft = await getWorkoutDraft(id);
    if (!draft) return null;

    const exercises = readExercises(editExercises(draft.exercises));
    const database = await getGymDatabase();
    const row = await database.getFirstAsync<WorkoutRow>(`
      UPDATE workouts SET exercises_json = ? WHERE id = ? AND finished_at IS NULL
      RETURNING *
    `, JSON.stringify(exercises), id);
    // The tab summaries only use set counts. Reps and load edits stay in the log.
    if (row && (exercises.length !== draft.exercises.length || exercises.some((exercise, index) => {
      const previous = draft.exercises[index];
      return exercise.sets.length !== previous.sets.length
        || countWorkoutSets(exercise.sets).warmup !== countWorkoutSets(previous.sets).warmup;
    }))) notifyGymChanges('draft');
    return row ? readDraft(row) : null;
  });
}

export function discardWorkoutDraft(id: WorkoutDraft['id']): Promise<void> {
  return queueWorkoutWrite(id, async () => {
    const database = await getGymDatabase();
    const result = await database.runAsync('DELETE FROM workouts WHERE id = ? AND finished_at IS NULL', id);
    if (result.changes > 0) notifyGymChanges('draft');
  });
}

export function renameWorkout(id: WorkoutDraft['id'], name: string): Promise<boolean> {
  const customName = name.trim();
  if (!customName) return Promise.resolve(false);
  return queueWorkoutWrite(id, async () => {
    const database = await getGymDatabase();
    const result = await database.getFirstAsync<{ finished_at: number | null }>(
      'UPDATE workouts SET custom_name = ? WHERE id = ? AND routine_id IS NULL RETURNING finished_at', customName, id,
    );
    if (result) notifyGymChanges(result.finished_at === null ? 'draft' : 'workouts');
    return result !== null;
  });
}

export async function getWorkoutDraft(id: WorkoutDraft['id']): Promise<WorkoutDraft | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE id = ? AND finished_at IS NULL', id,
  );
  return row ? readDraft(row) : null;
}

async function readWorkoutRestTimer(id: WorkoutDraft['id']): Promise<RestTimer | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<{ rest_timer_json: string | null }>(
    'SELECT rest_timer_json FROM workouts WHERE id = ? AND finished_at IS NULL', id,
  );
  if (!row) return null;
  if (row.rest_timer_json === null) return defaultRestTimer;
  const timer: unknown = JSON.parse(row.rest_timer_json);
  if (!isRestTimer(timer)) throw new Error('Invalid workout rest timer.');
  return timer;
}

export async function getWorkoutRestTimer(id: WorkoutDraft['id']): Promise<RestTimer | null> {
  await pendingWrites.get(id)?.catch(() => {});
  return readWorkoutRestTimer(id);
}

export function updateWorkoutRestTimer(id: WorkoutDraft['id'], action: RestTimerAction): Promise<RestTimer | null> {
  return queueWorkoutWrite(id, async () => {
    const timer = await readWorkoutRestTimer(id);
    if (!timer) return null;
    const next = changeRestTimer(timer, action, Date.now());
    if (next === timer) return timer;
    const database = await getGymDatabase();
    const saved = await database.runAsync(
      'UPDATE workouts SET rest_timer_json = ? WHERE id = ? AND finished_at IS NULL', JSON.stringify(next), id,
    );
    return saved.changes ? next : null;
  });
}

export async function listWorkoutDrafts(): Promise<WorkoutDraft[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<WorkoutRow>(openDraftsQuery);
  return rows.map(readDraft);
}

export async function getActiveWorkoutDraft(): Promise<WorkoutDraft | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(`${openDraftsQuery} LIMIT 1`);
  return row ? readDraft(row) : null;
}

export async function saveWorkout(workout: WorkoutRecord): Promise<WorkoutRecord['id']> {
  const completion = readCompletion(workout.startedAt, workout.finishedAt, workout.localDate);
  await queueWorkoutWrite(workout.id, () => writeWorkout(workout, completion));
  notifyGymChanges('draft', 'workouts');
  return workout.id;
}

export function finishWorkoutDraft(id: WorkoutDraft['id']): Promise<WorkoutRecord['id']> {
  return queueWorkoutWrite(id, async () => {
    const draft = await getWorkoutDraft(id);
    if (!draft) {
      const saved = await getWorkout(id);
      if (saved) return saved.id;
      throw new Error('Workout draft is no longer available.');
    }

    const exercises = completedWorkoutExercises(draft);
    if (!exercises.length) throw new Error('Complete a set to finish this workout.');

    const finishedAt = Math.max(Date.now(), draft.startedAt);
    const database = await getGymDatabase();
    // Save the sets and mark the same row complete together. A removed draft cannot be recreated here.
    const saved = await database.getFirstAsync<{ id: WorkoutRecord['id'] }>(`
      UPDATE workouts SET finished_at = ?, local_date = ?, exercises_json = ?, rest_timer_json = NULL
      WHERE id = ? AND finished_at IS NULL
      RETURNING id
    `, finishedAt, localDateKey(new Date(finishedAt)), JSON.stringify(exercises), id);
    if (!saved) throw new Error('Workout draft is no longer available.');
    notifyGymChanges('draft', 'workouts');
    return saved.id;
  });
}

export async function getWorkout(id: WorkoutRecord['id']): Promise<WorkoutRecord | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE id = ? AND finished_at IS NOT NULL', id,
  );
  return row ? readWorkout(row) : null;
}

export function deleteWorkout(id: WorkoutRecord['id']): Promise<void> {
  return queueWorkoutWrite(id, async () => {
    const database = await getGymDatabase();
    // The logged sets are stored in the saved row, so one statement removes them together.
    const result = await database.runAsync('DELETE FROM workouts WHERE id = ? AND finished_at IS NOT NULL', id);
    if (result.changes > 0) notifyGymChanges('workouts');
  });
}

export async function listWorkoutsOn(localDate: WorkoutRecord['localDate']): Promise<WorkoutRecord[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE finished_at IS NOT NULL AND local_date = ? ORDER BY finished_at DESC, id',
    localDate,
  );
  return rows.map(readWorkout);
}

export async function listWorkouts(): Promise<WorkoutRecord[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY finished_at DESC, id',
  );
  return rows.map(readWorkout);
}

export async function getLatestWorkout(): Promise<WorkoutRecord | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY finished_at DESC, id LIMIT 1',
  );
  return row ? readWorkout(row) : null;
}
