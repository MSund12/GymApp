import { useMemo } from 'react';

import { summarizeLiftHistory, type LoggedLift } from '@/data/lift-progress';
import { useSavedWorkouts, type SavedWorkouts } from '@/hooks/use-saved-workouts';

export type LiftHistory =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; lifts: LoggedLift[] };

export function useLiftHistory() {
  const { state: history, retry } = useSavedWorkouts();
  return { state: useSummarizedLiftHistory(history), retry };
}

export function useSummarizedLiftHistory(history: SavedWorkouts) {
  return useMemo<LiftHistory>(() => (
    history.status === 'ready' ? { status: 'ready', lifts: summarizeLiftHistory(history.workouts) } : history
  ), [history]);
}
