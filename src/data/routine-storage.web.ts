import type { Routine } from './routine';

export const createRoutine: (routine: Omit<Routine, 'id'>) => Promise<void> = async () => {
  throw new Error('Routine storage is available in the mobile app.');
};

export async function listRoutines(): Promise<Routine[]> {
  throw new Error('Routine storage is available in the mobile app.');
}
