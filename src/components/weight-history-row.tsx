import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { formatDate, formatWeight, formatWeightDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entry: WeightEntry;
  unit: WeightUnit;
  onEdit: () => void;
  onDelete?: () => void;
  recent?: boolean;
};

export function WeightHistoryRow({ entry, unit, onEdit, onDelete, recent = false }: Props) {
  const weight = `${formatWeight(entry.kilograms, unit)} ${unit}`;
  const dateLabel = formatDate(entry.date);
  const editLabel = `Edit weight for ${dateLabel}`;
  const copy = (
    <View style={styles.copy}>
      <Text selectable={!recent} style={styles.date}>{formatWeightDate(entry.date)}</Text>
      {!recent && <Text selectable style={styles.detail}>{weight}</Text>}
    </View>
  );

  if (recent) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${editLabel}, ${weight}`} onPress={onEdit} style={styles.row}>
        {copy}
        <Text style={styles.link}>{weight}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.row}>
      {copy}
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={styles.action}>
          <Text style={styles.link}>Edit</Text>
        </Pressable>
        {onDelete && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete weight for ${dateLabel}`}
            onPress={onDelete}
            style={[styles.action, styles.deleteAction]}
          >
            <Text style={[styles.link, styles.deleteText]}>Delete</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.surface },
  copy: { flex: 1, gap: 3, paddingVertical: 3 },
  date: { fontSize: 15, lineHeight: 19, color: colors.text, fontWeight: '500', includeFontPadding: false },
  detail: { fontSize: 12, lineHeight: 15, color: colors.muted, fontVariant: ['tabular-nums'], includeFontPadding: false },
  actions: { flexDirection: 'row', gap: 4 },
  action: { minWidth: 48, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  deleteAction: { minWidth: 52 },
  link: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.accent, includeFontPadding: false },
  deleteText: { color: colors.error },
});
