import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';

import { RestTimerStatus, RestTimerView } from '@/components/rest-timer';
import type { RestContext, RestTimer, RestTimerAction } from '@/data/rest-timer';
import type { WorkoutDraft } from '@/data/workout';
import { getWorkoutDraft, getWorkoutRestTimer, updateWorkoutRestTimer } from '@/data/workout-storage';

type State = { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; timer: RestTimer; after?: RestContext };

function latestWorkingSet(draft: WorkoutDraft): RestContext | undefined {
  let latest: (RestContext & { loggedAt: number }) | undefined;
  for (const { exerciseId, sets } of draft.exercises) {
    let setNumber = 0;
    for (const { kind, logged, loggedAt } of sets) {
      if (kind !== 'working') continue;
      setNumber += 1;
      if (logged && loggedAt !== undefined && (!latest || loggedAt >= latest.loggedAt)) {
        latest = { exerciseId, setNumber, loggedAt };
      }
    }
  }
  if (latest) return { exerciseId: latest.exerciseId, setNumber: latest.setNumber };
}

function close(workoutId?: string) {
  if (router.canGoBack()) router.back();
  else if (workoutId) router.replace({ pathname: '/active-workout', params: { workoutId } });
  else router.replace('/workouts');
}

function RestTimerSession({ workoutId }: { workoutId?: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [done, setDone] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    const load = workoutId ? Promise.all([getWorkoutDraft(workoutId), getWorkoutRestTimer(workoutId)]) : Promise.resolve(null);
    void load.then((result) => {
      if (!active) return;
      const [draft, timer] = result ?? [];
      setState(draft && timer ? { status: 'ready', timer, after: latestWorkingSet(draft) } : { status: 'missing' });
    }, () => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [attempt, workoutId]);

  usePreventRemove(busy, () => {});
  useEffect(() => {
    if (done && !busy) close(workoutId);
  }, [busy, done, workoutId]);

  async function act(action: RestTimerAction) {
    if (!workoutId || state.status !== 'ready' || saving.current || done) return;
    saving.current = true;
    setBusy(true);
    setSaveError(false);
    try {
      const timer = await updateWorkoutRestTimer(workoutId, action.type === 'start' ? { ...action, after: state.after } : action);
      setState(timer ? { ...state, timer } : { status: 'missing' });
      if (action.type === 'skip') setDone(true);
    } catch {
      setSaveError(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  if (state.status !== 'ready') return (
    <RestTimerStatus status={state.status} onBack={() => close(workoutId)} onRetry={() => {
      setState({ status: 'loading' });
      setAttempt((value) => value + 1);
    }} />
  );

  return <RestTimerView timer={state.timer} busy={busy || done} saveError={saveError}
    onBack={() => close(workoutId)} onAction={(action) => void act(action)} />;
}

export default function RestTimerScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  return <RestTimerSession key={workoutId} workoutId={workoutId} />;
}
