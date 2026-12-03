import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { ExerciseSelection } from '@/data/exercise-catalog';
import type { WorkoutRecord } from '@/data/workout';
import { listWorkouts } from '@/data/workout-storage';

type LoggedLift = {
  exerciseId: ExerciseSelection['exerciseId'];
  workoutId: WorkoutRecord['id'];
  date: WorkoutRecord['localDate'];
};

type LiftHistory =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; lifts: LoggedLift[]; sessionCount: number };

function summarizeLifts(workouts: readonly WorkoutRecord[]): LiftHistory {
  const lifts = new Map<LoggedLift['exerciseId'], LoggedLift>();
  let sessionCount = 0;

  // Workouts are returned newest first, so the first recorded workout for each lift is its latest.
  for (const workout of workouts) {
    let hasLoggedLift = false;
    for (const { exerciseId, sets } of workout.exercises) {
      if (!sets.some((set) => set.kind === 'working' && set.logged)) continue;
      hasLoggedLift = true;
      if (!lifts.has(exerciseId)) lifts.set(exerciseId, { exerciseId, workoutId: workout.id, date: workout.localDate });
    }
    if (hasLoggedLift) sessionCount += 1;
  }
  return { status: 'ready', lifts: [...lifts.values()], sessionCount };
}

export function useLiftHistory() {
  const [state, setState] = useState<LiftHistory>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const workouts = await listWorkouts();
      if (request === latestRequest.current) setState(summarizeLifts(workouts));
    } catch {
      if (request === latestRequest.current) setState({ status: 'error' });
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { latestRequest.current += 1; };
  }, [load]));

  return {
    state,
    retry: () => {
      setState({ status: 'loading' });
      void load();
    },
  };
}
