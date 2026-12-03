import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

export function useFocusedClock(intervalMilliseconds?: number, end?: number) {
  const [now, setNow] = useState(Date.now);

  useFocusEffect(useCallback(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (end !== undefined && timestamp >= end) clearInterval(interval);
    };
    const sync = (active: boolean) => {
      clearInterval(interval);
      if (!active) return;
      refresh();
      if (intervalMilliseconds && (end === undefined || Date.now() < end)) {
        interval = setInterval(refresh, intervalMilliseconds);
      }
    };

    sync(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
    const subscription = AppState.addEventListener('change', (state) => sync(state === 'active'));
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [end, intervalMilliseconds]));

  return now;
}
