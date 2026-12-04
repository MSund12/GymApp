import { getGymDatabase } from './gym-database';

export type WarmUpAvailability = 'every' | 'first' | 'none';
export type WorkoutLoadUnit = 'kg' | 'lb';
export type WorkoutSettings = { warmUp: WarmUpAvailability; loadUnit: WorkoutLoadUnit };

export const defaultWorkoutSettings: WorkoutSettings = { warmUp: 'every', loadUnit: 'kg' };

export async function getWorkoutSettings() {
  const database = await getGymDatabase();
  return await database.getFirstAsync<WorkoutSettings>(
    'SELECT warm_up AS warmUp, load_unit AS loadUnit FROM workout_settings WHERE id = 1',
  ) ?? defaultWorkoutSettings;
}

export async function saveWorkoutSettings({ warmUp, loadUnit }: WorkoutSettings) {
  const database = await getGymDatabase();
  await database.runAsync(`
    INSERT INTO workout_settings (id, warm_up, load_unit) VALUES (1, ?, ?)
    ON CONFLICT (id) DO UPDATE SET warm_up = excluded.warm_up, load_unit = excluded.load_unit
  `, warmUp, loadUnit);
}
