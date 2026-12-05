import { useSyncExternalStore } from 'react';

export function usePreparedData<T>(query: {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
}) {
  return useSyncExternalStore(query.subscribe, query.getSnapshot, query.getServerSnapshot);
}
