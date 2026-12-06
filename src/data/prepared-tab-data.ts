import { getDayNote } from './day-note-storage';
import { gymDataRevision, subscribeToGymChanges, type GymData } from './gym-changes';
import { listRoutines } from './routine-storage';
import { getActiveWorkoutDraft, listWorkouts, listWorkoutsOn } from './workout-storage';

type PreparedState<T> = { status: 'loading' | 'error' } | { status: 'ready'; data: T };

function prepare<T>(read: () => Promise<T>, ...groups: GymData[]) {
  const initial: PreparedState<T> = { status: 'loading' };
  let snapshot: PreparedState<T> = initial;
  let requestedRevision: number | undefined;
  let request = 0;
  let cancelScheduled: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined;
  const listeners = new Set<() => void>();

  function commit(next: PreparedState<T>) {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  function schedule() {
    if (cancelScheduled || requestedRevision === gymDataRevision(groups)) return;

    function load() {
      cancelScheduled = undefined;
      const revision = gymDataRevision(groups);
      requestedRevision = revision;
      const readId = ++request;
      // A write can invalidate this result before SQLite returns it.
      const isCurrent = () => readId === request && revision === gymDataRevision(groups);
      void read().then((data) => {
        if (isCurrent()) commit({ status: 'ready', data });
      }, () => {
        if (isCurrent()) commit({ status: 'error' });
      });
    }

    if (typeof requestIdleCallback === 'function') {
      const handle = requestIdleCallback(load);
      cancelScheduled = () => cancelIdleCallback(handle);
    } else {
      const handle = setTimeout(load, 0);
      cancelScheduled = () => clearTimeout(handle);
    }
  }

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      unsubscribe ??= subscribeToGymChanges(schedule);
      schedule();
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        unsubscribe?.();
        unsubscribe = undefined;
        cancelScheduled?.();
        cancelScheduled = undefined;
      };
    },
    retry() {
      requestedRevision = undefined;
      schedule();
    },
  };
}

export const preparedRoutines = prepare(listRoutines, 'routines');
export const preparedDraft = prepare(getActiveWorkoutDraft, 'draft');
export const preparedWorkouts = prepare(listWorkouts, 'workouts');
export const prepareWorkoutsOn = (date: string) => prepare(() => listWorkoutsOn(date), 'workouts');
const noDayNote = prepare((): Promise<string | null> => Promise.resolve(null));
export const prepareDayNote = (date?: string) => date ? prepare(() => getDayNote(date), 'notes') : noDayNote;
