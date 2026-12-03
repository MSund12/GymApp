import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { backMuscleRegions, frontMuscleRegions, type MuscleDiagramRegion } from '@/components/muscle-diagram-art';
import { PrimaryAction } from '@/components/primary-action';
import { ProgressViewSwitch } from '@/components/progress-view-switch';
import { colors } from '@/constants/theme';
import { muscleGroupLabels, type MuscleGroup } from '@/data/exercise-catalog';
import { muscleVolumePeriods, muscleVolumeStart, summarizeMuscleVolume, type MuscleVolume, type MuscleVolumePeriod } from '@/data/muscle-volume';
import { useLocalToday } from '@/hooks/use-local-today';
import { useSavedWorkouts } from '@/hooks/use-saved-workouts';
import { formatDate } from '@/utils/weight';

const groups = ['chest', 'back', 'arms', 'shoulders', 'legs', 'core', 'forearms'] as const satisfies readonly MuscleGroup[];
const intensity = ['#E0EBFD', '#B2CFFF', '#89ACFA', '#618CF3', '#3D65D2'] as const;
const formatSets = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 });

function intensityColor(sets: number) {
  if (sets >= 13) return intensity[4];
  if (sets >= 9) return intensity[3];
  if (sets >= 5) return intensity[2];
  return intensity[sets > 0 ? 1 : 0];
}

function rangeLabel(from: string | undefined, through: string) {
  if (!from) return 'All saved workouts';
  const sameYear = through.slice(0, 4) === from.slice(0, 4);
  const first = sameYear ? formatDate(from, { month: 'short', day: 'numeric' }) : formatDate(from);
  return `${first} – ${formatDate(through)}`;
}

function MuscleFigure({ regions, totals }: { regions: readonly MuscleDiagramRegion[]; totals: MuscleVolume }) {
  return (
    <Svg width={80} height={175.543} viewBox="0 0 80 175.543" aria-hidden>
      {regions.map(({ id, group, path, roundedStroke }) => (
        <Path key={id} d={path} fill={group ? intensityColor(totals[group]) : intensity[0]}
          stroke="#DDE9FC" strokeWidth={0.914286} strokeLinejoin={roundedStroke ? 'round' : 'miter'} />
      ))}
    </Svg>
  );
}

function MuscleMap({ totals }: { totals: MuscleVolume }) {
  return (
    <View style={[styles.card, styles.map]}>
      <View style={styles.figures}>
        <MuscleFigure regions={frontMuscleRegions} totals={totals} />
        <MuscleFigure regions={backMuscleRegions} totals={totals} />
      </View>
      <View style={styles.figureLabels}>
        <Text style={styles.figureLabel}>Front</Text>
        <Text style={styles.figureLabel}>Back</Text>
      </View>
      <View style={styles.legend} accessible accessibilityLabel="Muscle map scale, 0 to 13 or more weighted sets">
        <Text style={styles.legendLabel}>0 sets</Text>
        <View style={styles.swatches}>
          {intensity.map((color) => <View key={color} style={[styles.swatch, { backgroundColor: color }]} />)}
        </View>
        <Text style={styles.legendLabel}>13+ sets</Text>
      </View>
    </View>
  );
}

function GroupTotals({ totals }: { totals: MuscleVolume }) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={styles.eyebrow}>Muscle group</Text>
        <Text style={styles.eyebrow}>Weighted sets</Text>
      </View>
      {groups.map((group) => {
        const label = muscleGroupLabels[group];
        const value = formatSets.format(totals[group]);
        return (
          <View key={group} style={[styles.row, styles.total]} accessible accessibilityLabel={`${label}, ${value} weighted sets`}>
            <View style={styles.group}>
              <View style={[styles.groupSwatch, { backgroundColor: intensityColor(totals[group]) }]} />
              <Text style={styles.groupName}>{label}</Text>
            </View>
            <Text style={styles.count}>{value}</Text>
          </View>
        );
      })}
      <Text style={styles.explanation}>
        Working sets only. Each primary muscle receives 1, a second primary receives 0.5, and each secondary receives 0.25.
      </Text>
    </View>
  );
}

function PeriodPicker({ period, onSelect, onClose }: {
  period: MuscleVolumePeriod; onSelect: (period: MuscleVolumePeriod) => void; onClose: () => void;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <ScrollView style={styles.scrim} contentContainerStyle={styles.dialogCenter}>
        <View style={[styles.card, styles.dialog]} role="dialog" accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.dialogTitle}>Muscle volume period</Text>
          <View role="radiogroup" accessibilityLabel="Muscle volume period" style={styles.periodOptions}>
            {muscleVolumePeriods.map((option) => {
              const selected = option.key === period.key;
              return (
                <Pressable key={option.key} role="radio" aria-checked={selected}
                  onPress={() => { onSelect(option); onClose(); }} style={[styles.periodButton, selected && styles.selectedPeriod]}>
                  <Text style={[styles.periodText, selected && styles.selectedPeriodText]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <PrimaryAction label="Cancel" variant="secondary" onPress={onClose} />
        </View>
      </ScrollView>
    </Modal>
  );
}

export function MuscleProgress({ period, onPeriodChange }: {
  period: MuscleVolumePeriod; onPeriodChange: (period: MuscleVolumePeriod) => void;
}) {
  const [choosingPeriod, setChoosingPeriod] = useState(false);
  const today = useLocalToday();
  const { state, retry } = useSavedWorkouts();
  const from = today && muscleVolumeStart(today, period);
  const totals = useMemo(() => state.status === 'ready' && today
    ? summarizeMuscleVolume(state.workouts, today, from) : undefined, [state, today, from]);
  const hasVolume = totals && Object.values(totals).some((value) => value > 0);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Muscle volume</Text>
          <Text style={styles.description}>Weighted working sets by muscle group.</Text>
        </View>
        <ProgressViewSwitch current="muscles" />
        <View style={styles.row}>
          <Text style={[styles.eyebrow, styles.dates]}>{today ? rangeLabel(from, today) : ''}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Change muscle volume period, ${period.label}`}
            onPress={() => setChoosingPeriod(true)} style={styles.periodButton}>
            <Text style={styles.periodText}>{period.label}</Text>
          </Pressable>
        </View>
        {state.status === 'error' && (
          <View style={[styles.card, styles.errorCard]}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load muscle volume.</Text>
            <PrimaryAction label="Try again" onPress={retry} />
          </View>
        )}
        {state.status !== 'error' && !totals && <ActivityIndicator accessibilityLabel="Loading muscle volume" color={colors.accent} />}
        {totals && (
          <>
            {!hasVolume && <Text style={styles.description}>No working sets logged for this period.</Text>}
            <MuscleMap totals={totals} />
            <GroupTotals totals={totals} />
          </>
        )}
      </ScrollView>
      {choosingPeriod && <PeriodPicker period={period} onSelect={onPeriodChange} onClose={() => setChoosingPeriod(false)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 13, paddingBottom: 12, gap: 8 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  eyebrow: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  dates: { color: colors.accent, flexShrink: 1 },
  periodButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.control },
  periodText: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  selectedPeriod: { backgroundColor: colors.primary },
  selectedPeriodText: { color: colors.onAccent },
  card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 9, gap: 3 },
  map: { paddingTop: 8, gap: 4 },
  figures: { minHeight: 192, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 30 },
  figureLabels: { flexDirection: 'row' },
  figureLabel: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 12, lineHeight: 15, fontWeight: '500' },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, flexWrap: 'wrap' },
  legendLabel: { color: colors.muted, fontSize: 11, lineHeight: 14 },
  swatches: { flexDirection: 'row', gap: 3 },
  swatch: { width: 20, height: 8, borderRadius: 2 },
  total: { minHeight: 26, paddingVertical: 3 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1 },
  groupSwatch: { width: 11, height: 11, borderRadius: 3 },
  groupName: { color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500', flexShrink: 1 },
  count: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  explanation: { color: colors.muted, fontSize: 11, lineHeight: 14, borderTopWidth: 1, borderColor: colors.border, paddingTop: 3 },
  errorCard: { gap: 10, padding: 16 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  scrim: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  dialogCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  dialog: { width: '100%', maxWidth: 344, padding: 20, gap: 12 },
  dialogTitle: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  periodOptions: { gap: 6 },
});
