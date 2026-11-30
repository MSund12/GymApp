import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { readWorkoutDraft, type LoggedSet, type SavedWorkout, type SavedWorkoutSummary, type WorkoutDraft } from '@/utils/workout';

async function openWorkoutDatabase() {
  const db = await openDatabaseAsync('workouts.db');
  try {
    await db.execAsync(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS workout_draft (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY,
        date TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        finished_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workout_sets (
        workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
        exercise_position INTEGER NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('warmup', 'working')),
        position INTEGER NOT NULL,
        exercise_id TEXT NOT NULL,
        variant_id TEXT,
        reps INTEGER NOT NULL CHECK (reps > 0),
        load_mode TEXT NOT NULL CHECK (load_mode IN ('weighted', 'bodyweight', 'added-weight', 'assisted')),
        kilograms REAL,
        CHECK ((load_mode = 'bodyweight' AND kilograms IS NULL)
          OR (load_mode <> 'bodyweight' AND kilograms IS NOT NULL AND kilograms >= 0)),
        PRIMARY KEY (workout_id, exercise_position, kind, position)
      );
    `);
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

let database: ReturnType<typeof openWorkoutDatabase> | undefined;

function getDatabase() {
  database ??= openWorkoutDatabase().catch((error) => {
    database = undefined;
    throw error;
  });
  return database;
}

// Keep reads and writes from joining another operation's SQLite transaction.
let pending = Promise.resolve();

function withDatabase<T>(operation: (db: SQLiteDatabase) => Promise<T>) {
  const result = pending.then(getDatabase).then(operation);
  pending = result.then(() => undefined, () => undefined);
  return result;
}

export function loadWorkoutDraft() {
  return withDatabase(async (db) => {
    const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM workout_draft WHERE id = 1');
    return row ? readWorkoutDraft(row.data) : null;
  });
}

export function writeWorkoutDraft(draft: WorkoutDraft) {
  return withDatabase(async (db) => {
    await db.runAsync(
      'INSERT INTO workout_draft (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
      JSON.stringify(draft),
    );
  });
}

async function deleteDraft(db: SQLiteDatabase) {
  await db.runAsync('DELETE FROM workout_draft WHERE id = 1');
}

export function discardWorkoutDraft() {
  return withDatabase(deleteDraft);
}

async function writeSets(db: SQLiteDatabase, id: number, sets: LoggedSet[]) {
  for (const set of sets) {
    await db.runAsync(
      `INSERT INTO workout_sets (
        workout_id, exercise_position, kind, position, exercise_id, variant_id, reps, load_mode, kilograms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, set.exercisePosition, set.kind, set.position, set.exerciseId,
      set.variantId, set.reps, set.mode, set.kilograms,
    );
  }
}

export function saveWorkout(draft: WorkoutDraft, sets: LoggedSet[], finishedAt: number) {
  return withDatabase((db) => db.withTransactionAsync(async () => {
    const workout = await db.runAsync(
      'INSERT INTO workouts (date, started_at, finished_at) VALUES (?, ?, ?)',
      draft.date, draft.startedAt, finishedAt,
    );
    await writeSets(db, workout.lastInsertRowId, sets);
    await deleteDraft(db);
  }));
}

export function listSavedWorkouts() {
  return withDatabase((db) => db.getAllAsync<SavedWorkoutSummary>(`
    SELECT w.id, w.date, w.started_at AS startedAt, w.finished_at AS finishedAt,
      COUNT(DISTINCT s.exercise_position) AS exerciseCount, COUNT(s.position) AS setCount
    FROM workouts w LEFT JOIN workout_sets s ON s.workout_id = w.id
    GROUP BY w.id
    ORDER BY w.date DESC, w.started_at DESC, w.id DESC
  `));
}

export function loadSavedWorkout(id: number) {
  return withDatabase(async (db): Promise<SavedWorkout | null> => {
    const workout = await db.getFirstAsync<Omit<SavedWorkout, 'sets'>>(
      'SELECT id, date, started_at AS startedAt, finished_at AS finishedAt FROM workouts WHERE id = ?', id,
    );
    if (!workout) return null;
    const sets = await db.getAllAsync<LoggedSet>(`
      SELECT exercise_id AS exerciseId, variant_id AS variantId, exercise_position AS exercisePosition,
        kind, position, reps, load_mode AS mode, kilograms
      FROM workout_sets WHERE workout_id = ?
      ORDER BY exercise_position, kind, position
    `, id);
    return { ...workout, sets };
  });
}

export function updateSavedWorkout(id: number, date: string, sets: LoggedSet[]) {
  return withDatabase((db) => db.withTransactionAsync(async () => {
    const result = await db.runAsync('UPDATE workouts SET date = ? WHERE id = ?', date, id);
    if (!result.changes) throw new Error('Workout not found');
    await db.runAsync('DELETE FROM workout_sets WHERE workout_id = ?', id);
    await writeSets(db, id, sets);
  }));
}
