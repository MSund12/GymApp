import { notifyGymChanges } from './gym-changes';
import { getGymDatabase } from './gym-database';
import { isRoutineExerciseList, type Routine, type RoutineWeekday } from './routine';

type RoutineRow = {
  id: Routine['id'];
  name: Routine['name'];
  weekdays_json: string;
  exercises_json: string;
};

function isWeekday(value: unknown): value is RoutineWeekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6;
}

function readRoutineDetails(weekdays: unknown, exercises: unknown): Pick<Routine, 'weekdays' | 'exercises'> {
  if (!Array.isArray(weekdays) || !weekdays.every(isWeekday) || !isRoutineExerciseList(exercises)) {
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
  const database = await getGymDatabase();
  await database.runAsync(`
    INSERT INTO routines (id, name, weekdays_json, exercises_json)
    VALUES (lower(hex(randomblob(16))), ?, ?, ?)
  `, [routine.name, JSON.stringify(weekdays), JSON.stringify(exercises)]);
  notifyGymChanges('routines');
}

export async function saveRoutine(routine: Routine): Promise<void> {
  const { weekdays, exercises } = readRoutineDetails(routine.weekdays, routine.exercises);
  const parameters = [routine.id, routine.name, JSON.stringify(weekdays), JSON.stringify(exercises)];
  const database = await getGymDatabase();
  // Saving both arrays in one row preserves their order and updates the plan atomically.
  await database.runAsync(`
    INSERT INTO routines (id, name, weekdays_json, exercises_json) VALUES (?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      name = excluded.name,
      weekdays_json = excluded.weekdays_json,
      exercises_json = excluded.exercises_json
  `, parameters);
  notifyGymChanges('routines');
}

export async function getRoutine(id: Routine['id']): Promise<Routine | null> {
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<RoutineRow>(
    'SELECT id, name, weekdays_json, exercises_json FROM routines WHERE id = ?',
    id,
  );
  return row ? readRoutine(row) : null;
}

export async function deleteRoutine(id: Routine['id']): Promise<void> {
  const database = await getGymDatabase();
  await database.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync('DELETE FROM routines WHERE id = ?', id);
    await transaction.runAsync('UPDATE workouts SET routine_id = NULL WHERE routine_id = ?', id);
  });
  notifyGymChanges('routines', 'workouts', 'draft');
}

export async function listRoutines(): Promise<Routine[]> {
  const database = await getGymDatabase();
  const rows = await database.getAllAsync<RoutineRow>(`
    SELECT id, name, weekdays_json, exercises_json FROM routines ORDER BY name COLLATE NOCASE, id
  `);
  return rows.map(readRoutine);
}
