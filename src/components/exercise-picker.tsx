import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiftProgressShortcut } from '@/components/lift-progress-shortcut';
import { PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import {
  attachmentLabels,
  equipmentLabels,
  exerciseCatalog,
  exerciseSelectionKey,
  muscleGroupLabels,
  muscles,
  type Exercise,
  type ExerciseSelection,
  type MuscleGroup,
} from '@/data/exercise-catalog';

const searchIcon = require('../../assets/exercise-picker/search.svg');
const filters = ['all', 'chest', 'back', 'legs', 'arms'] as const;
const featuredExerciseIds = [
  'barbell-bench-press',
  'incline-dumbbell-bench-press',
  'lat-pulldown',
  'cable-fly',
  'wide-grip-pull-up',
  'seated-cable-row',
];

type Filter = (typeof filters)[number];

function exerciseGroups(exercise: Exercise): MuscleGroup[] {
  if (exercise.group) return [exercise.group];
  return [...new Set(exercise.primaryMuscles.map((muscle) => muscles[muscle].group))];
}

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[-–—]/g, ' ').trim();
}

const catalogRows = exerciseCatalog.map((exercise) => {
  const equipment = equipmentLabels[exercise.equipment];
  const groups = exerciseGroups(exercise);
  const groupLabels = groups.map((group) => muscleGroupLabels[group]);
  const variants = exercise.variants ?? [];
  const muscleLabels = exercise.primaryMuscles.map((muscle) => muscles[muscle].label);
  const searchText = normalizeSearch([
    exercise.name,
    ...(exercise.aliases ?? []),
    equipment,
    exercise.equipmentDetail,
    exercise.attachment && attachmentLabels[exercise.attachment],
    ...groupLabels,
    ...muscleLabels,
    ...variants.flatMap((variant) => [variant.label, variant.attachment && attachmentLabels[variant.attachment]]),
  ].join(' '));
  const variantKind = exercise.id === 'cable-fly' ? 'directions'
    : variants.every((variant) => variant.label.endsWith('Grip')) ? 'grips' : 'options';
  const detail = [equipment, ...groupLabels, variants.length ? `${variants.length} ${variantKind}` : null]
    .filter(Boolean).join(' · ');
  const featuredIndex = featuredExerciseIds.indexOf(exercise.id);
  return { exercise, groups, searchText, detail, rank: featuredIndex < 0 ? featuredExerciseIds.length : featuredIndex };
}).sort((left, right) => left.rank - right.rank);

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chipTarget, pressed && styles.pressed]}
    >
      <View style={[styles.chip, selected && styles.selectedChip]}>
        <Text style={[styles.chipText, selected && styles.onAccent]}>{label}</Text>
      </View>
    </Pressable>
  );
}

function PickerCatalog({ added, forWorkout, quickStart, busy, query, filter, onChangeQuery, onChangeFilter, onPressExercise }: {
  added?: ReadonlySet<string>;
  forWorkout?: boolean;
  quickStart?: boolean;
  busy?: boolean;
  query: string;
  filter: Filter;
  onChangeQuery: (query: string) => void;
  onChangeFilter: (filter: Filter) => void;
  onPressExercise: (exercise: Exercise) => void;
}) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const rows = catalogRows.filter(({ groups, searchText }) => (
    (filter === 'all' || groups.includes(filter)) && terms.every((term) => searchText.includes(term))
  ));

  return (
    <FlatList
      data={rows}
      keyExtractor={({ exercise }) => exercise.id}
      contentContainerStyle={styles.list}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={(
        <View style={styles.catalogHeader}>
          <View style={styles.heading}>
            <Text style={styles.title} accessibilityRole="header">{added && !forWorkout ? 'Add to routine' : 'Add exercise'}</Text>
            <Text style={styles.description}>Find an exercise by name, equipment, or muscle group.</Text>
          </View>
          <View style={styles.search}>
            <Image source={searchIcon} style={styles.searchIcon} />
            <TextInput
              accessibilityLabel="Search exercises"
              value={query}
              onChangeText={onChangeQuery}
              placeholder="Search exercises"
              placeholderTextColor={colors.muted}
              selectionColor={colors.accent}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
          <View style={styles.chips}>
            {filters.map((value) => (
              <Chip
                key={value}
                label={value === 'all' ? 'All' : muscleGroupLabels[value]}
                selected={value === filter}
                onPress={() => onChangeFilter(value)}
              />
            ))}
          </View>
          <Text style={styles.sectionTitle} accessibilityRole="header">Exercise catalog</Text>
        </View>
      )}
      ListEmptyComponent={(
        <Text accessibilityLiveRegion="polite" style={styles.description}>No exercises match your search.</Text>
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => {
        const { id, variants } = item.exercise;
        const alreadyAdded = variants
          ? variants.every(({ id: variantId }) => added?.has(exerciseSelectionKey({ exerciseId: id, variantId })))
          : Boolean(added?.has(id));

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.exercise.name}, ${item.detail}${alreadyAdded ? ', added' : ''}`}
            accessibilityState={{ disabled: alreadyAdded || busy }}
            disabled={alreadyAdded || busy}
            onPress={() => onPressExercise(item.exercise)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.rowText}>
              <Text style={styles.exerciseName}>{item.exercise.name}</Text>
              <Text style={styles.rowDetail}>{item.detail}</Text>
            </View>
            <Text aria-hidden style={styles.rowAction}>
              {alreadyAdded ? 'Added' : quickStart || (added && !variants) ? 'Add' : '›'}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

function VariationPicker({ exercise, variants, added, busy, onSelect }: {
  exercise: Exercise;
  variants: NonNullable<Exercise['variants']>;
  added?: ReadonlySet<string>;
  busy?: boolean;
  onSelect: (selection: ExerciseSelection) => void;
}) {
  const exerciseId = exercise.id;
  const [variant, setVariant] = useState(() => variants.find(({ id }) => (
    !added?.has(exerciseSelectionKey({ exerciseId, variantId: id }))
  )) ?? variants[0]);
  const selection = { exerciseId, variantId: variant.id };
  const alreadyAdded = added?.has(exerciseSelectionKey(selection));
  const attachment = variant.attachment ?? exercise.attachment;
  const detail = [
    equipmentLabels[exercise.equipment],
    ...exerciseGroups(exercise).map((group) => muscleGroupLabels[group]),
    attachment && attachmentLabels[attachment],
  ].filter(Boolean).join(' · ');
  const primary = variant.primaryMuscles ?? exercise.primaryMuscles;
  const secondary = variant.secondaryMuscles ?? exercise.secondaryMuscles;
  const secondPrimary = variant.secondPrimaryMuscle ?? exercise.secondPrimaryMuscle;
  const targets = [
    { label: 'Primary', value: primary.map((muscle) => muscles[muscle].label).join(', ') },
    { label: 'Second primary', value: secondPrimary && muscles[secondPrimary].label },
    { label: 'Secondary', value: secondary.map((muscle) => muscles[muscle].label).join(', ') },
  ];

  return (
    <>
      <ScrollView contentContainerStyle={styles.variationContent}>
        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">{exercise.name}</Text>
          <Text style={styles.description}>{detail}</Text>
        </View>
        <View style={styles.panel}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Variation</Text>
          <View style={styles.chips}>
            {variants.map((option) => (
              <Chip
                key={option.id}
                label={option.label}
                selected={variant.id === option.id}
                onPress={() => setVariant(option)}
              />
            ))}
          </View>
        </View>
        <View style={styles.panel}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Muscle targets</Text>
          {targets.filter(({ value }) => value).map(({ label, value }) => (
            <View key={label} style={styles.target}>
              <Text style={styles.targetLabel}>{label}</Text>
              <Text style={styles.targetValue}>{value}</Text>
            </View>
          ))}
        </View>
        <LiftProgressShortcut selection={selection} disabled={busy} />
      </ScrollView>
      <PrimaryActionFooter
        label={alreadyAdded ? 'Already added' : `Add ${variant.label}`}
        disabled={alreadyAdded || busy}
        onPress={() => onSelect(selection)}
      />
    </>
  );
}

export function ExercisePicker({ exercise, added, forWorkout, quickStart, busy, error, onBack, onChooseVariation, onSelect }: {
  exercise?: Exercise;
  added?: ReadonlySet<string>;
  forWorkout?: boolean;
  quickStart?: boolean;
  busy?: boolean;
  error?: string;
  onBack: () => void;
  onChooseVariation: (exerciseId: string) => void;
  onSelect: (selection: ExerciseSelection) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <SafeAreaView style={styles.screen} edges={exercise ? ['top', 'left', 'right'] : undefined}>
      <ScreenHeader title={exercise ? 'Exercise details' : forWorkout ? 'Workout log' : added ? 'Routines' : 'Exercise catalog'} onBack={onBack} disabled={busy} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {exercise?.variants ? (
        <VariationPicker key={exercise.id} exercise={exercise} variants={exercise.variants} added={added} busy={busy} onSelect={onSelect} />
      ) : (
        <PickerCatalog
          added={added}
          forWorkout={forWorkout}
          quickStart={quickStart}
          busy={busy}
          query={query}
          filter={filter}
          onChangeQuery={setQuery}
          onChangeFilter={setFilter}
          onPressExercise={(entry) => {
            if (entry.variants) onChooseVariation(entry.id);
            else onSelect({ exerciseId: entry.id });
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12 },
  catalogHeader: { gap: 10, paddingBottom: 16 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20, marginHorizontal: 22, marginTop: 8 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, paddingHorizontal: 13, backgroundColor: colors.surface,
  },
  searchIcon: { width: 15.38, height: 15.38 },
  searchInput: { flex: 1, minHeight: 44, paddingVertical: 8, color: colors.text, fontSize: 14, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chipTarget: { minHeight: 44, justifyContent: 'center' },
  chip: { minHeight: 33, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6, backgroundColor: colors.control },
  selectedChip: { backgroundColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  onAccent: { color: colors.onAccent },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  row: {
    flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 12,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: colors.surface,
  },
  rowText: { flex: 1, gap: 3 },
  exerciseName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  rowAction: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  separator: { height: 5 },
  variationContent: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 10, gap: 14 },
  panel: { gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 16, backgroundColor: colors.surface },
  target: {
    flexDirection: 'row', justifyContent: 'space-between', gap: 16, borderTopWidth: 1,
    borderTopColor: colors.border, paddingTop: 10,
  },
  targetLabel: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  targetValue: { flexShrink: 1, color: colors.text, textAlign: 'right', fontSize: 14, lineHeight: 18, fontWeight: '500' },
  pressed: { opacity: 0.75 },
});
