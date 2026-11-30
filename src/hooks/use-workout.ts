import { useSyncExternalStore } from 'react';

import { discardWorkoutDraft, loadWorkoutDraft, saveWorkout, writeWorkoutDraft } from '@/data/workout-storage';
import { createWorkout, prepareWorkout, type WorkoutDraft } from '@/utils/workout';
import type { WeightUnit } from '@/utils/weight';

type WorkoutState = {
  ready: boolean;
  draft: WorkoutDraft | null;
  saving: boolean;
  busy: boolean;
  error: string;
};

const initialSnapshot: WorkoutState = { ready: false, draft: null, saving: false, busy: false, error: '' };
let snapshot = initialSnapshot;
let loading = false;
let pending = Promise.resolve();
const listeners = new Set<() => void>();

function update(changes: Partial<WorkoutState>) {
  snapshot = { ...snapshot, ...changes };
  for (const listener of listeners) listener();
}

async function reload() {
  if (loading || snapshot.ready) return;
  loading = true;
  update({ error: '' });
  try {
    update({ draft: await loadWorkoutDraft(), ready: true });
  } catch {
    update({ error: 'Could not open your workout log. Try again.' });
  } finally {
    loading = false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!snapshot.ready && !snapshot.error) void reload();
  return () => { listeners.delete(listener); };
}

function enqueue(operation: () => Promise<void>) {
  pending = pending.then(operation);
  return pending;
}

function persist(draft: WorkoutDraft) {
  update({ draft, saving: true, error: '' });
  void enqueue(async () => {
    // The most recent snapshot contains every edit, so skip stale writes still in the queue.
    if (snapshot.draft !== draft) return;
    try {
      await writeWorkoutDraft(draft);
      if (snapshot.draft === draft) update({ saving: false });
    } catch {
      if (snapshot.draft === draft) {
        update({ saving: false, error: 'Could not autosave this draft. Try saving again before leaving.' });
      }
    }
  });
}

function retrySave() {
  if (snapshot.draft && !snapshot.busy && !snapshot.saving) persist(snapshot.draft);
}

function start(unit: WeightUnit) {
  if (!snapshot.ready || snapshot.busy) return false;
  if (!snapshot.draft) persist(createWorkout(unit));
  return true;
}

function edit(change: (draft: WorkoutDraft) => WorkoutDraft) {
  if (!snapshot.draft || snapshot.busy) return false;
  const next = change(snapshot.draft);
  if (next !== snapshot.draft) persist(next);
  return true;
}

async function clearDraft(
  operation: () => Promise<void>,
  failureMessage: string,
) {
  if (snapshot.busy || !snapshot.draft) return false;
  update({ busy: true, error: '' });
  let succeeded = false;
  await enqueue(async () => {
    try {
      await operation();
      succeeded = true;
      update({ draft: null, busy: false, saving: false, error: '' });
    } catch {
      update({ busy: false, saving: false, error: failureMessage });
    }
  });
  return succeeded;
}

async function finish(): Promise<{ saved?: boolean; error?: string }> {
  const draft = snapshot.draft;
  if (!draft || snapshot.busy) return {};
  const result = prepareWorkout(draft);
  if ('error' in result) return result;
  const finishedAt = Math.max(Date.now(), draft.startedAt);
  const saved = await clearDraft(
    () => saveWorkout(draft, result.sets, finishedAt),
    'Could not finish the workout. Your entries are still here. Try again.',
  );
  return { saved };
}

function discard() {
  return clearDraft(discardWorkoutDraft, 'Could not discard the workout. Try again.');
}

export function useWorkout() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => initialSnapshot);
  return { ...state, reload, start, edit, retrySave, finish, discard };
}
