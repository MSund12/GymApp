import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { formatDate, formatWeight, formatWeightDate, type WeightEntry, type WeightUnit } from '@/utils/weight';

type Props = {
  entry: WeightEntry;
  unit: WeightUnit;
  onEdit: () => void;
  recent?: boolean;
};

export function WeightHistoryRow({ entry, unit, onEdit, recent = false }: Props) {
  const weight = `${formatWeight(entry.kilograms, unit)} ${unit}`;
  const editLabel = `Edit weight for ${formatDate(entry.date)}`;
  const copy = (
    <View style={styles.copy}>
      <Text selectable={!recent} style={styles.date}>{formatWeightDate(entry.date)}</Text>
      <Text selectable={!recent} style={styles.detail}>{recent ? 'Weigh-in' : weight}</Text>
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
      <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={styles.action}>
        <Text style={styles.link}>Edit</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.surface },
  copy: { flex: 1, gap: 3, paddingVertical: 3 },
  date: { fontSize: 15, lineHeight: 19, color: colors.text, fontWeight: '500', includeFontPadding: false },
  detail: { fontSize: 12, lineHeight: 15, color: colors.muted, fontVariant: ['tabular-nums'], includeFontPadding: false },
  action: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  link: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.accent, includeFontPadding: false },
});
