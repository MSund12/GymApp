import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const SCHEMA_VERSION = 2;
let databasePromise: Promise<SQLiteDatabase> | undefined;

async function openGymDatabase() {
  const database = await openDatabaseAsync('gymapp-routines.db');
  try {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      const version = (await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version;
      if (version === SCHEMA_VERSION) return;
      if (version !== 0 && version !== 1) {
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
        PRAGMA user_version = ${SCHEMA_VERSION};
      `);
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
