import { useMemo } from 'react';

import { summarizeLiftHistory, type LoggedLift } from '@/data/lift-progress';
import { useSavedWorkouts } from '@/hooks/use-saved-workouts';

type LiftHistory =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; lifts: LoggedLift[] };

export function useLiftHistory() {
  const { state: history, retry } = useSavedWorkouts();
  const state = useMemo<LiftHistory>(() => (
    history.status === 'ready' ? { status: 'ready', lifts: summarizeLiftHistory(history.workouts) } : history
  ), [history]);
  return { state, retry };
}
