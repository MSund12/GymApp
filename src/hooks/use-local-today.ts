import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { localDateKey } from '@/utils/weight';

export function useLocalToday() {
  // Static pages have no device date or locale until they mount on the client.
  const [date, setDate] = useState(() => Platform.OS === 'web' ? undefined : localDateKey(new Date()));

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;

    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      setDate(localDateKey(now));
      timer = setTimeout(refresh, midnight.getTime() - now.getTime());
    }

    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      subscription.remove();
      clearTimeout(timer);
    };
  }, []));

  return date;
}
