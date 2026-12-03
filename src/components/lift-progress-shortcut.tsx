import { Link } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { ExerciseSelection } from '@/data/exercise-catalog';
import type { LiftSetup } from '@/data/lift-progress';

export function LiftProgressShortcut({ selection, disabled }: {
  selection: ExerciseSelection & Partial<LiftSetup>;
  disabled?: boolean;
}) {
  if (Platform.OS === 'web') return null;

  const detail = selection.loadMode && selection.loadMode !== 'weight'
    ? 'Top working set by workout'
    : 'Heaviest working set by workout';

  return (
    <Link href={{ pathname: '/lift-progress', params: selection }} push asChild>
      <Pressable accessibilityRole="link" accessibilityLabel="Weight progression" disabled={disabled} style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>Weight progression</Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        <Text style={styles.action}>View ›</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface,
  },
  copy: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  action: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
});
