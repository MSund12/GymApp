import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { displayWeight, formatDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entry: WeightEntry;
  unit: WeightUnit;
  onEdit: () => void;
  onDelete?: () => void;
};

export function WeightHistoryRow({ entry, unit, onEdit, onDelete }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text selectable style={styles.date}>{formatDate(entry.date)}</Text>
        <Text selectable style={styles.weight}>{displayWeight(entry.kilograms, unit).toFixed(2)} {unit}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit weight for ${formatDate(entry.date)}`} onPress={onEdit} style={styles.action}>
        <Text style={styles.link}>Edit</Text>
      </Pressable>
      {onDelete && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete weight for ${formatDate(entry.date)}`} onPress={onDelete} style={styles.action}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.surface },
  copy: { flex: 1, minWidth: 110, gap: 3, paddingVertical: 6 },
  date: { fontSize: 15, color: colors.text, fontWeight: '500' },
  weight: { fontSize: 14, color: colors.muted, fontVariant: ['tabular-nums'] },
  action: { minWidth: 50, minHeight: 44, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center' },
  link: { fontSize: 13, fontWeight: '600', color: colors.accent },
  deleteText: { color: colors.error, fontSize: 13 },
});
