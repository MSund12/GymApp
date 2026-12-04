import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { defaultWorkoutSettings, getWorkoutSettings, saveWorkoutSettings, type WorkoutSettings } from '@/data/workout-settings';

function useWorkoutSettingsStore() {
  const [settings, setSettings] = useState(defaultWorkoutSettings);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(Platform.OS === 'web' ? 'ready' : 'loading');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const writing = useRef(false);

  const reload = useCallback(() => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    void getWorkoutSettings().then((saved) => {
      if (!active) return;
      setSettings(saved);
      setStatus('ready');
    }, () => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);

  const update = useCallback(async (next: WorkoutSettings) => {
    if (status !== 'ready' || writing.current) return;
    writing.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      await saveWorkoutSettings(next);
      setSettings(next);
    } catch {
      setSaveFailed(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }, [status]);

  return useMemo(() => ({ settings, status, saving, saveFailed, reload, update }),
    [settings, status, saving, saveFailed, reload, update]);
}

const WorkoutSettingsContext = createContext<ReturnType<typeof useWorkoutSettingsStore> | null>(null);

export function WorkoutSettingsProvider({ children }: { children: ReactNode }) {
  const value = useWorkoutSettingsStore();
  return <WorkoutSettingsContext.Provider value={value}>{children}</WorkoutSettingsContext.Provider>;
}

export function useWorkoutSettings() {
  const context = useContext(WorkoutSettingsContext);
  if (!context) throw new Error('WorkoutSettingsProvider is missing.');
  return context;
}
