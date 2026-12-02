import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import type { Routine, RoutineExercise, RoutineWeekday } from './routine';

const ROUTINE_SCHEMA_VERSION = 1;

type RoutineRow = {
  id: Routine['id'];
  name: Routine['name'];
  weekdays_json: string;
  exercises_json: string;
};

let databasePromise: Promise<SQLiteDatabase> | undefined;

async function openRoutineDatabase() {
  const database = await openDatabaseAsync('gymapp-routines.db');
  try {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      const result = await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      const version = result?.user_version;
      if (version === ROUTINE_SCHEMA_VERSION) return;
      if (version !== 0) {
        throw new Error(`Unsupported routine database version ${version ?? 'unknown'}.`);
      }

      // Version 0 may already contain routines saved before schema versioning.
      await transaction.execAsync(`
        CREATE TABLE IF NOT EXISTS routines (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          weekdays_json TEXT NOT NULL,
          exercises_json TEXT NOT NULL
        );
        PRAGMA user_version = ${ROUTINE_SCHEMA_VERSION};
      `);
    });
    return database;
  } catch (error) {
    await database.closeAsync().catch(() => {});
    throw error;
  }
}

function getDatabase() {
  databasePromise ??= openRoutineDatabase().catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

function isWeekday(value: unknown): value is RoutineWeekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6;
}

function isRoutineExercise(value: unknown): value is RoutineExercise {
  if (typeof value !== 'object' || value === null) return false;
  const { exerciseId, variantId, targetWorkingSets } = value as Partial<Record<keyof RoutineExercise, unknown>>;
  return typeof exerciseId === 'string' && exerciseId.length > 0 &&
    (variantId === undefined || (typeof variantId === 'string' && variantId.length > 0)) &&
    typeof targetWorkingSets === 'number' && Number.isSafeInteger(targetWorkingSets) && targetWorkingSets > 0;
}

function isExerciseList(value: unknown): value is Routine['exercises'] {
  return Array.isArray(value) && value.length > 0 && value.every(isRoutineExercise);
}

function readRoutineDetails(weekdays: unknown, exercises: unknown): Pick<Routine, 'weekdays' | 'exercises'> {
  if (!Array.isArray(weekdays) || !weekdays.every(isWeekday) || !isExerciseList(exercises)) {
    throw new Error('Invalid routine weekdays or exercises.');
  }
  return { weekdays, exercises };
}

function readRoutine(row: RoutineRow): Routine {
  const details = readRoutineDetails(JSON.parse(row.weekdays_json), JSON.parse(row.exercises_json));
  return { id: row.id, name: row.name, ...details };
}

export async function createRoutine(routine: Omit<Routine, 'id'>): Promise<void> {
  const { weekdays, exercises } = readRoutineDetails(routine.weekdays, routine.exercises);
  const database = await getDatabase();
  await database.runAsync(`
    INSERT INTO routines (id, name, weekdays_json, exercises_json)
    VALUES (lower(hex(randomblob(16))), ?, ?, ?)
  `, [routine.name, JSON.stringify(weekdays), JSON.stringify(exercises)]);
}

export async function saveRoutine(routine: Routine): Promise<void> {
  const { weekdays, exercises } = readRoutineDetails(routine.weekdays, routine.exercises);
  const parameters = [routine.id, routine.name, JSON.stringify(weekdays), JSON.stringify(exercises)];
  const database = await getDatabase();
  // Saving both arrays in one row preserves their order and updates the plan atomically.
  await database.runAsync(`
    INSERT INTO routines (id, name, weekdays_json, exercises_json) VALUES (?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      name = excluded.name,
      weekdays_json = excluded.weekdays_json,
      exercises_json = excluded.exercises_json
  `, parameters);
}

export async function getRoutine(id: Routine['id']): Promise<Routine | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<RoutineRow>(
    'SELECT id, name, weekdays_json, exercises_json FROM routines WHERE id = ?',
    id,
  );
  return row ? readRoutine(row) : null;
}

export async function listRoutines(): Promise<Routine[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<RoutineRow>(`
    SELECT id, name, weekdays_json, exercises_json FROM routines ORDER BY name COLLATE NOCASE, id
  `);
  return rows.map(readRoutine);
}
