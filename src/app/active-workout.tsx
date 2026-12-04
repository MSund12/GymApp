import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { ActionDialog } from '@/components/action-dialog';
import { ActiveWorkoutLog, workoutCardTitle, WorkoutLoadStatus } from '@/components/active-workout-log';
import { RenameWorkoutDialog } from '@/components/rename-workout-dialog';
import { exerciseSelectionKey, workoutExerciseSelection } from '@/data/exercise-catalog';
import { initialWorkoutExercise, workoutRoutineId, workoutTitle, type WorkoutDraft, type WorkoutExercise, type WorkoutRecord } from '@/data/workout';
import { discardWorkoutDraft, finishWorkoutDraft, getWorkoutDraft, renameWorkout, updateWorkoutDraft } from '@/data/workout-storage';

type State = { status: 'loading' | 'missing' | 'error' } | { status: 'ready'; draft: WorkoutDraft };
type FinishState = { status: 'idle' | 'saving' | 'error' } | { status: 'saved'; id: WorkoutRecord['id'] };

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/workouts');
}

function WorkoutSession({ workoutId }: { workoutId?: string }) {
  const { exerciseId, variantId, loadMode, pickRequest } = useLocalSearchParams<{
    exerciseId?: string; variantId?: string; loadMode?: string; pickRequest?: string;
  }>();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [deletingExercise, setDeletingExercise] = useState<number | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [finishState, setFinishState] = useState<FinishState>({ status: 'idle' });
  const [discardStatus, setDiscardStatus] = useState<'closed' | 'confirm' | 'discarding' | 'error' | 'discarded'>('closed');
  const draftRef = useRef<WorkoutDraft | null>(null);
  const closing = useRef(false);
  const revision = useRef(0);
  const pickSequence = useRef(0);
  const pendingPick = useRef<string | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const load = workoutId ? getWorkoutDraft(workoutId) : Promise.resolve(null);
    void load.then((draft) => {
      if (!active) return;
      draftRef.current = draft;
      setState(draft ? { status: 'ready', draft } : { status: 'missing' });
    }, () => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [attempt, workoutId]);

  const save = useCallback((draft: WorkoutDraft) => {
    if (closing.current) return;
    const request = ++revision.current;
    setSaveStatus('saving');
    void updateWorkoutDraft(draft.id, () => draft.exercises).then((saved) => {
      if (request !== revision.current) return;
      setSaveStatus('saved');
      if (!saved) {
        draftRef.current = null;
        setState({ status: 'missing' });
      }
    }, () => { if (request === revision.current) setSaveStatus('error'); });
  }, []);

  const edit = useCallback((change: (exercises: WorkoutDraft['exercises']) => WorkoutDraft['exercises']) => {
    const current = draftRef.current;
    if (!current || closing.current) return;
    const exercises = change(current.exercises);
    if (exercises === current.exercises) return;
    const draft = { ...current, exercises };
    draftRef.current = draft;
    setState({ status: 'ready', draft });
    save(draft);
  }, [save]);

  useFocusEffect(useCallback(() => {
    if (!pickRequest || pickRequest !== pendingPick.current) return;
    pendingPick.current = undefined;
    router.setParams<'/active-workout'>({ exerciseId: undefined, variantId: undefined, loadMode: undefined, pickRequest: undefined });
    const selection = workoutExerciseSelection(exerciseId, variantId, loadMode);
    if (!selection) return;
    edit((current) => current.some((entry) => exerciseSelectionKey(entry) === exerciseSelectionKey(selection))
      ? current
      : [...current, initialWorkoutExercise(selection)]);
  }, [edit, exerciseId, loadMode, pickRequest, variantId]));

  usePreventRemove(discardStatus !== 'discarded' && finishState.status !== 'saved' && (
    saveStatus === 'saving' || discardStatus === 'discarding' || finishState.status === 'saving'
  ), () => {});

  useEffect(() => {
    if (discardStatus === 'discarded') router.dismissTo('/workouts');
    if (finishState.status === 'saved') {
      router.replace({ pathname: '/workout-summary', params: { workoutId: finishState.id, saved: '1' } });
    }
  }, [discardStatus, finishState]);

  function releaseDraft() {
    revision.current += 1;
    draftRef.current = null;
    pendingPick.current = undefined;
  }

  async function finish() {
    const draft = draftRef.current;
    if (!draft || closing.current || saveStatus !== 'saved' || discardStatus !== 'closed') return;

    closing.current = true;
    setFinishState({ status: 'saving' });
    try {
      const id = await finishWorkoutDraft(draft.id);
      releaseDraft();
      setFinishState({ status: 'saved', id });
    } catch {
      closing.current = false;
      setFinishState({ status: 'error' });
    }
  }

  async function discard() {
    const draft = draftRef.current;
    if (!draft || closing.current) return;

    closing.current = true;
    setDiscardStatus('discarding');
    try {
      await discardWorkoutDraft(draft.id);
      releaseDraft();
      setDiscardStatus('discarded');
    } catch {
      closing.current = false;
      setDiscardStatus('error');
    }
  }

  if (state.status !== 'ready') {
    return <WorkoutLoadStatus status={state.status} onBack={goBack} onRetry={() => {
      setState({ status: 'loading' });
      setAttempt((value) => value + 1);
    }} />;
  }

  const { draft } = state;
  const selected = deletingExercise === null ? undefined : draft.exercises[deletingExercise];
  const retrySave = () => { if (draftRef.current) save(draftRef.current); };
  const finishing = finishState.status === 'saving' || finishState.status === 'saved';

  function changeExercise(position: number, change: (entry: WorkoutExercise) => WorkoutExercise) {
    edit((current) => current.map((entry, index) => index === position ? change(entry) : entry));
  }

  async function saveName(customName: string) {
    if (!await renameWorkout(draft.id, customName)) throw new Error('Could not rename workout.');
    if (draftRef.current?.id === draft.id) {
      const renamed = { ...draftRef.current, customName };
      draftRef.current = renamed;
      setState({ status: 'ready', draft: renamed });
    }
    setRenaming(false);
  }

  const discardBusy = discardStatus === 'discarding' || discardStatus === 'discarded';
  return (
    <>
      <ActiveWorkoutLog
        draft={draft}
        saving={saveStatus === 'saving'}
        saveFailed={saveStatus === 'error'}
        finishing={finishing}
        finishFailed={finishState.status === 'error'}
        onRetrySave={retrySave}
        onBack={goBack}
        onDiscard={() => { if (!closing.current) setDiscardStatus('confirm'); }}
        onFinish={() => void finish()}
        onChange={changeExercise}
        onDelete={(index) => {
          Keyboard.dismiss();
          setDeletingExercise(index);
        }}
        onRename={workoutRoutineId(draft) === null ? () => {
          Keyboard.dismiss();
          setRenaming(true);
        } : undefined}
        onAdd={() => {
          if (closing.current) return;
          Keyboard.dismiss();
          const request = String(++pickSequence.current);
          pendingPick.current = request;
          router.push({ pathname: '/exercise-picker', params: {
            workoutId: draft.id, pickRequest: request,
            added: draft.exercises.map(exerciseSelectionKey).join(','),
          } });
        }}
      />
      {selected && (
        <ActionDialog
          title="Delete exercise?"
          name={workoutCardTitle(selected)}
          message="This will delete the exercise and its sets from this workout."
          action="Delete exercise"
          onCancel={() => setDeletingExercise(null)}
          onConfirm={() => {
            edit((exercises) => exercises.filter((_, index) => index !== deletingExercise));
            setDeletingExercise(null);
          }}
        />
      )}
      {renaming && <RenameWorkoutDialog name={workoutTitle(draft)} onSave={saveName} onCancel={() => setRenaming(false)} />}
      {discardStatus !== 'closed' && (
        <ActionDialog
          title="Discard workout?"
          message="This will delete this workout draft and any sets you’ve logged."
          action={discardBusy ? 'Discarding…' : 'Discard workout'}
          cancelLabel="Keep workout"
          busy={discardBusy}
          error={discardStatus === 'error' ? 'Couldn’t discard the workout. Try again.' : undefined}
          onConfirm={() => void discard()}
          onCancel={() => { if (!closing.current) setDiscardStatus('closed'); }}
        />
      )}
    </>
  );
}

export default function ActiveWorkoutScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  return <WorkoutSession key={workoutId} workoutId={workoutId} />;
}
