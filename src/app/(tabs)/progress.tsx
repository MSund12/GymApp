import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { LiftProgress } from '@/components/lift-progress';
import { MuscleProgress } from '@/components/muscle-progress';
import { SkillsMatrix } from '@/components/skills-matrix';
import { muscleVolumePeriods, type MuscleVolumePeriod } from '@/data/muscle-volume';
import { useSummarizedLiftHistory } from '@/hooks/use-lift-history';
import { useLocalToday } from '@/hooks/use-local-today';
import { useSavedWorkouts } from '@/hooks/use-saved-workouts';

export default function ProgressScreen() {
  const { view: requestedView } = useLocalSearchParams<{ view?: string }>();
  const view = (requestedView === 'muscles' || requestedView === 'skills') && Platform.OS !== 'web' ? requestedView : 'lifts';
  const [period, setPeriod] = useState<MuscleVolumePeriod>(muscleVolumePeriods[0]);
  const [visited, setVisited] = useState(() => new Set([view]));
  const { state: history, retry } = useSavedWorkouts();
  const liftHistory = useSummarizedLiftHistory(history);
  const today = useLocalToday();

  // Keep the charts and scroll positions for views that have already been opened.
  if (!visited.has(view)) setVisited(new Set(visited).add(view));

  const lifts = <LiftProgress state={liftHistory} retry={retry} />;
  if (Platform.OS === 'web') return lifts;

  const panels = {
    lifts,
    muscles: <MuscleProgress period={period} onPeriodChange={setPeriod} today={today} state={history} retry={retry} />,
    skills: <SkillsMatrix today={today} state={liftHistory} retry={retry} />,
  };
  return (['lifts', 'muscles', 'skills'] as const).map((id) => (
    visited.has(id) && (
      <View key={id} style={view === id ? styles.panel : styles.hidden}>
        {panels[id]}
      </View>
    )
  ));
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  hidden: { display: 'none' },
});
