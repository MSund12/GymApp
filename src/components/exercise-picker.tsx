import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { PrimaryAction } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import {
  attachmentLabels,
  equipmentLabels,
  exerciseCatalog,
  exerciseLoadModeLabels,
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
  'seated-cable-row-wide-grip',
];

type CatalogRow = (typeof catalogRows)[number];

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
  const choices = (exercise.variants ?? [undefined]).flatMap((variant) =>
    (exercise.loadModes ?? [undefined]).map((loadMode) => ({
      selection: { exerciseId: exercise.id, variantId: variant?.id, loadMode },
      label: [variant?.label, loadMode && exerciseLoadModeLabels[loadMode]].filter(Boolean).join(' · '),
    })),
  );
  return { exercise, choices, groups, searchText, detail, rank: featuredIndex < 0 ? featuredExerciseIds.length : featuredIndex };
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

function PickerCatalog({ added, forWorkout, busy, query, filter, onChangeQuery, onChangeFilter, onPressExercise }: {
  added?: ReadonlySet<string>;
  forWorkout?: boolean;
  busy?: boolean;
  query: string;
  filter: Filter;
  onChangeQuery: (query: string) => void;
  onChangeFilter: (filter: Filter) => void;
  onPressExercise: (row: CatalogRow) => void;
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
        const alreadyAdded = item.choices.every(({ selection }) => added?.has(exerciseSelectionKey(selection)));
        return (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.exerciseName}>{item.exercise.name}</Text>
              <Text style={styles.rowDetail}>{item.detail}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${alreadyAdded ? 'Added' : 'Add'} ${item.exercise.name}`}
              accessibilityState={{ disabled: alreadyAdded || busy }}
              disabled={alreadyAdded || busy}
              onPress={() => onPressExercise(item)}
              style={({ pressed }) => [styles.add, (pressed || alreadyAdded || busy) && styles.pressed]}
            >
              <Text style={styles.rowAction}>{alreadyAdded ? 'Added' : 'Add'}</Text>
            </Pressable>
          </View>
        );
      }}
    />
  );
}

export function ExercisePicker({ added, forWorkout, busy, error, onBack, onSelect }: {
  added?: ReadonlySet<string>;
  forWorkout?: boolean;
  busy?: boolean;
  error?: string;
  onBack: () => void;
  onSelect: (selection: ExerciseSelection) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [choosing, setChoosing] = useState<CatalogRow>();

  function select(selection: ExerciseSelection) {
    setChoosing(undefined);
    onSelect(selection);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={added && !forWorkout ? 'Routines' : 'Exercise catalog'} onBack={onBack} disabled={busy} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <PickerCatalog
        added={added}
        forWorkout={forWorkout}
        busy={busy}
        query={query}
        filter={filter}
        onChangeQuery={setQuery}
        onChangeFilter={setFilter}
        onPressExercise={(row) => {
          Keyboard.dismiss();
          if (row.choices.length === 1) select(row.choices[0].selection);
          else setChoosing(row);
        }}
      />
      {choosing && (
        <ActionDialog title={choosing.exercise.name}
          message={choosing.exercise.loadModes && !choosing.exercise.variants ? 'Choose a load mode' :
            choosing.exercise.id === 'cable-fly' ? 'Choose a direction' :
              choosing.exercise.variants?.every(({ label }) => label.endsWith('Grip')) ? 'Choose a grip' : 'Choose a variation'}
          onCancel={() => setChoosing(undefined)}>
          <View style={styles.options}>
            {choosing.choices.map(({ selection, label }) => {
              const key = exerciseSelectionKey(selection);
              return <PrimaryAction key={key} variant="secondary" label={label} disabled={added?.has(key)} onPress={() => select(selection)} />;
            })}
          </View>
        </ActionDialog>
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
    borderRadius: 12, paddingLeft: 12, paddingRight: 4, paddingVertical: 3, backgroundColor: colors.surface,
  },
  rowText: { flex: 1, gap: 3 },
  exerciseName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  add: { minHeight: 48, minWidth: 62, paddingHorizontal: 8, borderRadius: 12, backgroundColor: colors.control, justifyContent: 'center', alignItems: 'center' },
  rowAction: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  separator: { height: 5 },
  options: { gap: 8, marginTop: 6 },
  pressed: { opacity: 0.75 },
});
