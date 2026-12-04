import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { WorkoutRecord } from '@/data/workout';
import { listWorkouts } from '@/data/workout-storage';

export type SavedWorkouts = { status: 'loading' | 'error' } | { status: 'ready'; workouts: WorkoutRecord[] };

export function useSavedWorkouts() {
  const [state, setState] = useState<SavedWorkouts>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const workouts = await listWorkouts();
      if (request === latestRequest.current) setState({ status: 'ready', workouts });
    } catch {
      if (request === latestRequest.current) setState({ status: 'error' });
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { latestRequest.current += 1; };
  }, [load]));

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void load();
  }, [load]);

  return { state, retry };
}
