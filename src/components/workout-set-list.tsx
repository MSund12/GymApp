import type { ReactElement } from 'react';
import { FlatList, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutExerciseEditor } from '@/components/workout-exercise-editor';
import { workoutStyles } from '@/components/workout-ui';
import type { WorkoutDraft } from '@/utils/workout';

export function WorkoutSetList({ draft, disabled, showErrors, onEdit, header, footer }: {
  draft: WorkoutDraft;
  disabled: boolean;
  showErrors: boolean;
  onEdit: (change: (draft: WorkoutDraft) => WorkoutDraft) => void;
  header: ReactElement;
  footer: ReactElement;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <FlatList
      data={draft.exercises}
      keyExtractor={(entry) => String(entry.key)}
      contentContainerStyle={[workoutStyles.content, { paddingBottom: bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={workoutStyles.muted}>Add an exercise to log your first set.</Text>}
      renderItem={({ item }) => (
        <WorkoutExerciseEditor
          entry={item}
          unit={draft.unit}
          disabled={disabled}
          showErrors={showErrors}
          onEdit={(change) => onEdit((current) => ({
            ...current,
            exercises: current.exercises.map((entry) => entry.key === item.key ? change(entry) : entry),
          }))}
          onRemove={() => onEdit((current) => ({
            ...current,
            exercises: current.exercises.filter(({ key }) => key !== item.key),
          }))}
        />
      )}
      ListFooterComponent={footer}
    />
  );
}
