import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import {
  attachmentLabels,
  equipmentLabels,
  exerciseCatalog,
  muscleGroupLabels,
  muscles,
  type Exercise,
  type ExerciseVariant,
  type MuscleGroup,
} from '@/data/exercise-catalog';

const backIcon = require('../../assets/exercise-picker/back.svg');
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
type ExerciseSelection = { exerciseId: Exercise['id']; variantId?: ExerciseVariant['id'] };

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

function PickerCatalog({ onPressExercise }: { onPressExercise: (exercise: Exercise) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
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
            <Text style={styles.title} accessibilityRole="header">Add exercise</Text>
            <Text style={styles.description}>Find an exercise by name, equipment, or muscle group.</Text>
          </View>
          <View style={styles.search}>
            <Image source={searchIcon} style={styles.searchIcon} />
            <TextInput
              accessibilityLabel="Search exercises"
              value={query}
              onChangeText={setQuery}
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
                onPress={() => setFilter(value)}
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
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.exercise.name}, ${item.detail}`}
          onPress={() => onPressExercise(item.exercise)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.rowText}>
            <Text style={styles.exerciseName}>{item.exercise.name}</Text>
            <Text style={styles.rowDetail}>{item.detail}</Text>
          </View>
          <Text aria-hidden style={styles.chevron}>›</Text>
        </Pressable>
      )}
    />
  );
}

function VariationPicker({ exercise, variants, onSelect }: {
  exercise: Exercise;
  variants: NonNullable<Exercise['variants']>;
  onSelect: (selection: ExerciseSelection) => void;
}) {
  const [variant, setVariant] = useState(variants[0]);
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
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.confirm, pressed && styles.pressed]}
          onPress={() => onSelect({ exerciseId: exercise.id, variantId: variant.id })}
        >
          <Text style={styles.confirmText}>Add {variant.label}</Text>
        </Pressable>
      </View>
    </>
  );
}

export function ExercisePicker({ exercise, onBack, onChooseVariation, onSelect }: {
  exercise?: Exercise;
  onBack: () => void;
  onChooseVariation: (exerciseId: string) => void;
  onSelect: (selection: ExerciseSelection) => void;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.navigation}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Image source={backIcon} style={styles.backIcon} />
        </Pressable>
        <Text style={styles.navigationTitle}>{exercise ? 'Exercise details' : 'Exercise catalog'}</Text>
        <View style={styles.navigationSpacer} />
      </View>
      {exercise?.variants ? (
        <VariationPicker exercise={exercise} variants={exercise.variants} onSelect={onSelect} />
      ) : (
        <PickerCatalog onPressExercise={(entry) => {
          if (entry.variants) onChooseVariation(entry.id);
          else onSelect({ exerciseId: entry.id });
        }} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  navigation: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
  },
  navigationTitle: { flexShrink: 1, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '500' },
  back: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 13.54, height: 13.54 },
  navigationSpacer: { width: 44 },
  list: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12 },
  catalogHeader: { gap: 12, paddingBottom: 16 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, paddingHorizontal: 13, backgroundColor: colors.surface,
  },
  searchIcon: { width: 15.38, height: 15.38 },
  searchInput: { flex: 1, minHeight: 44, paddingVertical: 8, color: colors.text, fontSize: 15 },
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
  chevron: { color: colors.accent, fontSize: 14 },
  separator: { height: 5 },
  variationContent: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 10, gap: 14 },
  panel: { gap: 7, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 16, backgroundColor: colors.surface },
  target: {
    flexDirection: 'row', justifyContent: 'space-between', gap: 16, borderTopWidth: 1,
    borderTopColor: colors.border, paddingTop: 9,
  },
  targetLabel: { color: colors.muted, fontSize: 13 },
  targetValue: { flexShrink: 1, color: colors.text, textAlign: 'right', fontSize: 14, fontWeight: '500' },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 22, paddingVertical: 10 },
  confirm: {
    width: '100%', maxWidth: 576, minHeight: 48, alignSelf: 'center', alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8,
  },
  confirmText: { color: colors.onAccent, textAlign: 'center', fontSize: 15, fontWeight: '500' },
  pressed: { opacity: 0.75 },
});
