import type { Routine } from './routine';

async function mobileOnly(): Promise<never> {
  throw new Error('Routine storage is available in the mobile app.');
}

export const createRoutine: (routine: Omit<Routine, 'id'>) => Promise<void> = mobileOnly;
export const saveRoutine: (routine: Routine) => Promise<void> = mobileOnly;
export const getRoutine: (id: Routine['id']) => Promise<Routine | null> = mobileOnly;
export const deleteRoutine: (id: Routine['id']) => Promise<void> = mobileOnly;
export const listRoutines: () => Promise<Routine[]> = mobileOnly;
