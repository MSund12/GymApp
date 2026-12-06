import { useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MuscleTargets, WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { colors } from '@/constants/theme';
import { exerciseCatalog, type Exercise, type ExerciseVariant } from '@/data/exercise-catalog';
import { getExerciseSetup } from '@/utils/workout';

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const catalog = [...exerciseCatalog].sort((a, b) => a.name.localeCompare(b.name)).map((exercise) => ({
  exercise,
  search: normalizeSearch([
    exercise.name,
    ...(exercise.aliases ?? []),
    exercise.equipmentDetail,
    getExerciseSetup(exercise),
    ...(exercise.variants?.map((variant) => getExerciseSetup(exercise, variant)) ?? []),
  ].join(' ')),
}));

export function WorkoutExercisePicker({ onAdd, disabled, onClose }: {
  onAdd: (exercise: Exercise, variant?: ExerciseVariant) => boolean;
  disabled?: boolean;
  onClose?: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [variant, setVariant] = useState<ExerciseVariant>();
  const added = useRef(false);
  const terms = normalizeSearch(query).split(' ').filter(Boolean);
  const results = catalog.filter(({ search }) => terms.every((term) => search.includes(term)));
  const contentStyle = [workoutStyles.content, { paddingBottom: bottom + 24 }];

  function addExercise() {
    if (!exercise || (exercise.variants && !variant) || added.current) return;
    added.current = onAdd(exercise, variant);
  }

  return (
    <View style={workoutStyles.screen}>
      {exercise ? (
        <ScrollView contentContainerStyle={contentStyle} contentInsetAdjustmentBehavior="automatic">
          <WorkoutButton label="Back to exercises" variant="secondary" onPress={() => setExercise(null)} />
          <View style={workoutStyles.card}>
            <Text accessibilityRole="header" style={workoutStyles.title}>{exercise.name}</Text>
            <Text style={workoutStyles.muted}>{getExerciseSetup(exercise, variant)}</Text>
            {exercise.equipmentDetail && <Text style={workoutStyles.muted}>{exercise.equipmentDetail}</Text>}
            {exercise.variants && (
              <View style={styles.options}>
                <Text style={workoutStyles.label}>Choose a setup</Text>
                <View style={workoutStyles.chips}>
                  {exercise.variants.map((option) => (
                    <Pressable
                      key={option.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: option.id === variant?.id }}
                      onPress={() => setVariant(option)}
                      style={[workoutStyles.chip, option.id === variant?.id && workoutStyles.selectedChip]}
                    >
                      <Text style={workoutStyles.chipText}>{option.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            <MuscleTargets exercise={exercise} variant={variant} />
          </View>
          <WorkoutButton label="Add to workout" disabled={disabled || Boolean(exercise.variants && !variant)} onPress={addExercise} />
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          keyExtractor={({ exercise: item }) => item.id}
          contentContainerStyle={contentStyle}
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <View style={styles.options}>
              {onClose && <WorkoutButton label="Cancel exercise selection" variant="secondary" onPress={onClose} />}
              <TextInput
                accessibilityLabel="Search exercises"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardAppearance="dark"
                placeholder="Search exercises"
                placeholderTextColor={colors.placeholder}
                returnKeyType="search"
                value={query}
                onChangeText={setQuery}
                style={workoutStyles.input}
              />
            </View>
          }
          ListEmptyComponent={<Text style={workoutStyles.muted}>No exercises match your search.</Text>}
          renderItem={({ item: { exercise: item } }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => { setExercise(item); setVariant(undefined); }}
              style={({ pressed }) => [styles.exerciseRow, pressed && workoutStyles.selectedChip]}
            >
              <View style={styles.exerciseText}>
                <Text style={workoutStyles.sectionTitle}>{item.name}</Text>
                <Text style={workoutStyles.muted}>{getExerciseSetup(item)}</Text>
              </View>
              <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.chevron}>›</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: 8 },
  exerciseRow: {
    minHeight: 60, gap: 12, padding: 12, flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12,
  },
  exerciseText: { flex: 1, gap: 3 },
  chevron: { color: colors.accent, fontSize: 25 },
});
