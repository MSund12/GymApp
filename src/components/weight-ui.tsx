import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@/constants/theme';
import { type WeightUnit } from '@/utils/weight';

export { PrimaryAction as WeightAction, PrimaryActionFooter as WeightActionFooter } from '@/components/primary-action';

type WeightInputProps = {
  unit: WeightUnit;
  value: string;
  form?: boolean;
  showUnitInLabel?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function WeightInput({ unit, value, form, showUnitInLabel, onChange, onSubmit }: WeightInputProps) {
  return (
    <View style={weightStyles.field}>
      <Text style={weightStyles.fieldLabel}>{showUnitInLabel ? `Weight (${unit})` : 'Weight'}</Text>
      <View style={[weightStyles.fieldControl, form && styles.formControl]}>
        <TextInput
          accessibilityLabel={`Weight in ${unit}`}
          value={value}
          onChangeText={onChange}
          placeholder="Enter weight"
          placeholderTextColor={colors.text}
          keyboardAppearance="dark"
          selectionColor={colors.accent}
          keyboardType="decimal-pad"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          maxLength={9}
          style={[styles.weightInput, form && styles.formInput]}
        />
        <Text style={styles.inputUnit}>{unit}</Text>
      </View>
    </View>
  );
}

export function WeightUnitPicker({ unit, onChange, compact }: { unit: WeightUnit; onChange: (unit: WeightUnit) => void; compact?: boolean }) {
  return (
    <View style={[styles.units, compact && styles.compactUnits]}>
      {(['kg', 'lb'] as const).map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityLabel={option === 'kg' ? 'Kilograms' : 'Pounds'}
          accessibilityState={{ selected: option === unit }}
          onPress={() => onChange(option)}
          style={[styles.unitTarget, compact && styles.compactUnitTarget]}
        >
          <View style={[styles.unitPill, compact && styles.compactUnitPill, option === unit && styles.selectedUnit]}>
            <Text style={[weightStyles.muted, compact && styles.compactUnitText, option === unit && styles.selectedUnitText]}>{option}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

export function WeightStorageError({ message, retry }: { message: string; retry?: () => void }) {
  if (!message) return null;

  return (
    <View style={styles.errorBox}>
      <Text selectable accessibilityRole="alert" style={weightStyles.error}>{message}</Text>
      {retry && (
        <Pressable accessibilityRole="button" onPress={retry} style={weightStyles.linkTarget}>
          <Text style={weightStyles.link}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

export const weightStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 20 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  heading: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  month: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  linkTarget: { minHeight: 44, justifyContent: 'center' },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: colors.highlight, borderRadius: 20, padding: 16 },
  value: { color: colors.text, fontWeight: '700', fontVariant: ['tabular-nums'] },
  field: { gap: 5 },
  fieldLabel: { color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  fieldControl: {
    minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, backgroundColor: colors.background,
  },
});

const styles = StyleSheet.create({
  weightInput: { flex: 1, minWidth: 0, minHeight: 42, paddingVertical: 8, color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500', fontVariant: ['tabular-nums'] },
  formControl: { minHeight: 48, paddingHorizontal: 13, backgroundColor: colors.surface },
  formInput: { minHeight: 46, fontSize: 16, lineHeight: 20 },
  inputUnit: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  units: { flexDirection: 'row', gap: 4 },
  compactUnits: { marginVertical: -5.5 },
  unitTarget: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  compactUnitTarget: { minWidth: 0 },
  unitPill: { minWidth: 38, minHeight: 34, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: colors.control, paddingHorizontal: 8, paddingVertical: 6 },
  compactUnitPill: { minWidth: 0, minHeight: 33, paddingHorizontal: 11 },
  compactUnitText: { fontSize: 13, lineHeight: 17, fontWeight: '500', includeFontPadding: false },
  selectedUnit: { backgroundColor: colors.primary },
  selectedUnitText: { color: colors.onAccent },
  errorBox: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 14 },
});
