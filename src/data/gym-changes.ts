export type GymData = 'draft' | 'workouts' | 'routines' | 'notes';

const revisions: Record<GymData, number> = { draft: 0, workouts: 0, routines: 0, notes: 0 };
const listeners = new Set<() => void>();

export function gymDataRevision(groups: readonly GymData[]) {
  return groups.reduce((revision, group) => revision + revisions[group], 0);
}

export function notifyGymChanges(...groups: GymData[]) {
  for (const group of groups) revisions[group] += 1;
  for (const listener of listeners) listener();
}

export function subscribeToGymChanges(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
