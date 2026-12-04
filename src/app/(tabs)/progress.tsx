import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { LiftProgress } from '@/components/lift-progress';
import { MuscleProgress } from '@/components/muscle-progress';
import { SkillsMatrix } from '@/components/skills-matrix';
import { muscleVolumePeriods, type MuscleVolumePeriod } from '@/data/muscle-volume';

export default function ProgressScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  const [period, setPeriod] = useState<MuscleVolumePeriod>(muscleVolumePeriods[0]);
  if (view === 'muscles' && Platform.OS !== 'web') return <MuscleProgress period={period} onPeriodChange={setPeriod} />;
  if (view === 'skills' && Platform.OS !== 'web') return <SkillsMatrix />;
  return <LiftProgress />;
}
