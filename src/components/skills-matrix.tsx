import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { PrimaryAction } from '@/components/primary-action';
import { ProgressViewSwitch } from '@/components/progress-view-switch';
import { colors } from '@/constants/theme';
import { exerciseLoadModeLabels, muscleGroupLabels } from '@/data/exercise-catalog';
import { skillsMatrixStart, summarizeSkillsMatrix } from '@/data/skills-matrix';
import { useLiftHistory } from '@/hooks/use-lift-history';
import { useLocalToday } from '@/hooks/use-local-today';
import { useWorkoutSettings } from '@/hooks/use-workout-settings';
import { formatDate } from '@/utils/weight';
import { formatWorkoutLoad } from '@/utils/workout-load';

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const signedNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

function BenchmarkRow({ row, separated }: { row: ReturnType<typeof summarizeSkillsMatrix>[number]; separated: boolean }) {
  const { settings: { loadUnit } } = useWorkoutSettings();
  const { group, exerciseId, setup, best, change } = row;
  const { name, catalog, variantName } = workoutExerciseDetails({ exerciseId, variantId: setup?.variantId });
  const groupName = muscleGroupLabels[group];
  const mode = setup?.loadMode;
  const variation = variantName ?? (setup && catalog?.variants ? 'Unspecified variation' : undefined);
  const liftLabel = [name, variation, mode && mode !== 'weight' && exerciseLoadModeLabels[mode]].filter(Boolean).join(' · ');
  const bestLabel = best ? (mode === 'bodyweight' ? `${number.format(best.value)} reps` : formatWorkoutLoad(best.value, loadUnit)) : '—';
  const changeLabel = change === undefined ? '—' : mode === 'bodyweight' ? `${signedNumber.format(change)} reps`
    : `${change > 0 ? '+' : ''}${formatWorkoutLoad(change, loadUnit)}`;
  const bestDescription = best ? `best ${bestLabel}` : 'no working sets logged';
  const changeDescription = change === undefined ? 'no four-week comparison' : `four-week change ${changeLabel}`;

  return (
    <Pressable
      accessible
      accessibilityRole={setup ? 'link' : undefined}
      accessibilityLabel={`${groupName}, ${liftLabel}, ${bestDescription}, ${changeDescription}`}
      accessibilityHint={setup ? 'Opens this benchmark in Lifts' : undefined}
      disabled={!setup}
      onPress={setup ? () => router.setParams({ view: 'lifts', exerciseId, variantId: setup.variantId ?? '', loadMode: setup.loadMode }) : undefined}
      style={({ pressed }) => [styles.row, styles.benchmark, separated && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.lift}>
        <Text style={styles.group}>{groupName}</Text>
        <Text style={styles.liftName}>{liftLabel}</Text>
      </View>
      <Text style={[styles.column, styles.best]}>{bestLabel}</Text>
      <View style={[styles.column, styles.change]}><Text style={styles.changeText}>{changeLabel}</Text></View>
    </Pressable>
  );
}

export function SkillsMatrix() {
  const today = useLocalToday();
  const from = today && skillsMatrixStart(today);
  const { state, retry } = useLiftHistory();
  const matrix = useMemo(() => state.status === 'ready' && from && today
    ? summarizeSkillsMatrix(state.lifts, from, today) : undefined, [state, from, today]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Skills matrix</Text>
          <Text style={styles.description}>Compare a benchmark lift for each main muscle group.</Text>
        </View>
        <ProgressViewSwitch current="skills" />
        {state.status === 'error' && (
          <View style={[styles.card, styles.errorCard]}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load benchmark lifts.</Text>
            <PrimaryAction label="Try again" onPress={retry} />
          </View>
        )}
        {state.status !== 'error' && !matrix && <ActivityIndicator accessibilityLabel="Loading benchmark lifts" color={colors.accent} />}
        {matrix && from && today && (
          <>
            <View style={styles.card}>
              <Text style={[styles.eyebrow, styles.dates]}>
                {`${formatDate(from, from.slice(0, 4) === today.slice(0, 4) ? { month: 'short', day: 'numeric' } : undefined)} – ${formatDate(today)}`}
              </Text>
              <View style={[styles.row, styles.columns]}>
                <Text style={[styles.eyebrow, styles.lift]}>Group / lift</Text>
                <Text style={[styles.eyebrow, styles.column]}>Best</Text>
                <Text accessibilityLabel="Four-week change" style={[styles.eyebrow, styles.column]}>4W change</Text>
              </View>
              {matrix.map((row, index) => <BenchmarkRow key={row.group} row={row} separated={index > 0} />)}
            </View>
            <Text style={styles.note}>
              {matrix.some(({ best }) => best)
                ? 'Best = heaviest logged working set. Dumbbell loads are per hand.'
                : 'Log working sets for these lifts to start tracking benchmarks.'}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 13, paddingBottom: 12, gap: 13 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  card: { paddingHorizontal: 16, paddingVertical: 15, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dates: { color: colors.accent, marginBottom: 3 },
  eyebrow: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  columns: { paddingTop: 3, borderTopWidth: 1, borderTopColor: colors.border },
  benchmark: { minHeight: 64, paddingVertical: 7 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { opacity: 0.65 },
  lift: { flex: 1, gap: 2 },
  group: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700' },
  liftName: { color: colors.muted, fontSize: 11, lineHeight: 14 },
  column: { width: 70, textAlign: 'center' },
  best: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  change: { minHeight: 30, justifyContent: 'center', borderRadius: 8, backgroundColor: colors.control },
  changeText: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500', textAlign: 'center', fontVariant: ['tabular-nums'] },
  note: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  errorCard: { gap: 10 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
