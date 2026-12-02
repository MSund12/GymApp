import type { Routine } from './routine';

export async function listRoutines(): Promise<Routine[]> {
  throw new Error('Routine storage is available in the mobile app.');
}
