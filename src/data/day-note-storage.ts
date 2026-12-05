import { isValidDate } from '../utils/weight';
import { notifyGymChanges } from './gym-changes';
import { getGymDatabase } from './gym-database';

export async function getDayNote(date: string): Promise<string | null> {
  if (!isValidDate(date)) throw new Error('Invalid day note date.');
  const database = await getGymDatabase();
  const row = await database.getFirstAsync<{ body: string }>('SELECT body FROM day_notes WHERE local_date = ?', date);
  return row?.body ?? null;
}

export async function saveDayNote(date: string, text: string): Promise<void> {
  if (!isValidDate(date)) throw new Error('Invalid day note date.');
  const body = text.trim();
  if (!body) throw new Error('A day note must contain text.');
  const database = await getGymDatabase();
  await database.runAsync(`
    INSERT INTO day_notes (local_date, body) VALUES (?, ?)
    ON CONFLICT (local_date) DO UPDATE SET body = excluded.body
  `, date, body);
  notifyGymChanges('notes');
}

export async function deleteDayNote(date: string): Promise<void> {
  if (!isValidDate(date)) throw new Error('Invalid day note date.');
  const database = await getGymDatabase();
  await database.runAsync('DELETE FROM day_notes WHERE local_date = ?', date);
  notifyGymChanges('notes');
}
