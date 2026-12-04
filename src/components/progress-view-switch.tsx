import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

const views = [
  { id: 'lifts', label: 'Lifts' },
  { id: 'muscles', label: 'Muscles' },
  { id: 'skills', label: 'Skills matrix' },
] as const;

export function ProgressViewSwitch({ current }: { current: (typeof views)[number]['id'] }) {
  return (
    <View role="tablist" accessibilityLabel="Progress views" style={styles.row}>
      {views.map(({ id, label }) => {
        const selected = id === current;
        return (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected }}
            style={[styles.pill, selected && styles.selected]} onPress={() => {
              if (!selected) router.setParams({ view: id });
            }}>
            <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  pill: { minWidth: 48, minHeight: 44, paddingHorizontal: 11, paddingVertical: 6, justifyContent: 'center', borderRadius: 12, backgroundColor: colors.control },
  selected: { backgroundColor: colors.primary },
  label: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  selectedLabel: { color: colors.onAccent },
});
