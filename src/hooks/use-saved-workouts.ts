import { useMemo } from 'react';

import { preparedWorkouts } from '@/data/prepared-tab-data';
import type { WorkoutRecord } from '@/data/workout';
import { usePreparedData } from '@/hooks/use-prepared-data';

export type SavedWorkouts = { status: 'loading' | 'error' } | { status: 'ready'; workouts: WorkoutRecord[] };

export function useSavedWorkouts() {
  const history = usePreparedData(preparedWorkouts);
  const state = useMemo<SavedWorkouts>(() => (
    history.status === 'ready' ? { status: 'ready', workouts: history.data } : history
  ), [history]);
  return { state, retry: preparedWorkouts.retry };
}
