import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const SCHEMA_VERSION = 7;
let databasePromise: Promise<SQLiteDatabase> | undefined;

async function openGymDatabase() {
  const database = await openDatabaseAsync('gymapp-routines.db');
  try {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      const version = (await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version;
      if (version === SCHEMA_VERSION) return;
      if (version === undefined || !Number.isInteger(version) || version < 0 || version > SCHEMA_VERSION) {
        throw new Error(`Unsupported gym database version ${version ?? 'unknown'}.`);
      }

      if (version === 0) {
        // An unversioned database can already contain saved routines.
        await transaction.execAsync(`
          CREATE TABLE IF NOT EXISTS routines (
            id TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            weekdays_json TEXT NOT NULL,
            exercises_json TEXT NOT NULL
          );
        `);
      }

      if (version < 2) {
        await transaction.execAsync(`
          CREATE TABLE workouts (
            id TEXT PRIMARY KEY NOT NULL,
            started_at INTEGER NOT NULL,
            finished_at INTEGER,
            local_date TEXT,
            routine_id TEXT,
            routine_json TEXT,
            exercises_json TEXT NOT NULL,
            CHECK ((finished_at IS NULL) = (local_date IS NULL)),
            CHECK (finished_at >= started_at),
            CHECK ((routine_id IS NULL) = (routine_json IS NULL))
          );
          CREATE INDEX workouts_finished_at ON workouts(finished_at DESC, id) WHERE finished_at IS NOT NULL;
        `);
      }

      if (version < 3) {
        // Keep the original routine ID with its snapshot when the current link is cleared.
        await transaction.execAsync(`
          ALTER TABLE workouts RENAME COLUMN routine_id TO routine_snapshot_id;
          ALTER TABLE workouts ADD COLUMN routine_id TEXT
            CHECK (routine_id IS NULL OR (routine_snapshot_id IS NOT NULL AND routine_id = routine_snapshot_id));
          UPDATE workouts SET routine_id = routine_snapshot_id WHERE routine_snapshot_id IN (SELECT id FROM routines);
        `);
      }
      if (version < 4) {
        await transaction.execAsync('ALTER TABLE workouts ADD COLUMN rest_timer_json TEXT;');
      }
      if (version < 5) {
        await transaction.execAsync(`
          CREATE TABLE day_notes (
            local_date TEXT PRIMARY KEY NOT NULL,
            body TEXT NOT NULL
          );
        `);
      }
      if (version < 6) {
        await transaction.execAsync('ALTER TABLE workouts ADD COLUMN custom_name TEXT;');
      }
      if (version < 7) {
        await transaction.execAsync(`
          CREATE TABLE workout_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            warm_up TEXT NOT NULL CHECK (warm_up IN ('every', 'first', 'none')),
            load_unit TEXT NOT NULL CHECK (load_unit IN ('kg', 'lb'))
          );
        `);
      }
      await transaction.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
    });
    return database;
  } catch (error) {
    await database.closeAsync().catch(() => {});
    throw error;
  }
}

export function getGymDatabase() {
  databasePromise ??= openGymDatabase().catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}
