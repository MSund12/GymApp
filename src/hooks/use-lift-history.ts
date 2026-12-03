import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { summarizeLiftHistory, type LoggedLift } from '@/data/lift-progress';
import { listWorkouts } from '@/data/workout-storage';

type LiftHistory =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; lifts: LoggedLift[] };

export function useLiftHistory() {
  const [state, setState] = useState<LiftHistory>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const workouts = await listWorkouts();
      if (request === latestRequest.current) setState({ status: 'ready', lifts: summarizeLiftHistory(workouts) });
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
