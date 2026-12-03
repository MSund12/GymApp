import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { formatDate, formatWeight, formatWeightDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entry: WeightEntry;
  unit: WeightUnit;
  onEdit: () => void;
};

export function WeightHistoryRow({ entry, unit, onEdit }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text selectable style={styles.date}>{formatWeightDate(entry.date)}</Text>
        <Text selectable style={styles.weight}>{formatWeight(entry.kilograms, unit)} {unit}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit weight for ${formatDate(entry.date)}`} onPress={onEdit} style={styles.action}>
        <Text style={styles.link}>Edit</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 54, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.surface },
  copy: { flex: 1, minWidth: 110, gap: 3, paddingVertical: 3 },
  date: { fontSize: 15, lineHeight: 19, color: colors.text, fontWeight: '500' },
  weight: { fontSize: 12, lineHeight: 15, color: colors.muted, fontVariant: ['tabular-nums'] },
  action: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  link: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.accent },
});
