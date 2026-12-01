import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { type WeightUnit } from '@/utils/weight';

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function WeightAction({ label, onPress, disabled }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

type WeightInputProps = {
  unit: WeightUnit;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function WeightInput({ unit, value, onChange, onSubmit }: WeightInputProps) {
  return (
    <View style={weightStyles.field}>
      <Text style={weightStyles.fieldLabel}>Weight</Text>
      <View style={weightStyles.fieldControl}>
        <TextInput
          accessibilityLabel={`Weight in ${unit}`}
          value={value}
          onChangeText={onChange}
          placeholder="Enter weight"
          placeholderTextColor={colors.muted}
          keyboardAppearance="dark"
          selectionColor={colors.accent}
          keyboardType="decimal-pad"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          maxLength={9}
          style={styles.weightInput}
        />
        <Text style={styles.inputUnit}>{unit}</Text>
      </View>
    </View>
  );
}

export function WeightActionFooter(props: ActionProps) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.footer, { paddingBottom: Math.max(bottom, 12) }]}>
      <View style={styles.footerContent}>
        <WeightAction {...props} />
      </View>
    </View>
  );
}

export function WeightUnitPicker({ unit, onChange }: { unit: WeightUnit; onChange: (unit: WeightUnit) => void }) {
  return (
    <View style={styles.units}>
      {(['kg', 'lb'] as const).map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityLabel={option === 'kg' ? 'Kilograms' : 'Pounds'}
          accessibilityState={{ selected: option === unit }}
          onPress={() => onChange(option)}
          style={styles.unitTarget}
        >
          <View style={[styles.unitPill, option === unit && styles.selectedUnit]}>
            <Text style={[weightStyles.muted, option === unit && styles.selectedUnitText]}>{option}</Text>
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
  title: { color: colors.text, fontSize: 34, fontWeight: '700', letterSpacing: -1 },
  heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  link: { color: colors.accent, fontSize: 14, fontWeight: '500' },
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
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 10 },
  actionText: { color: colors.onAccent, fontSize: 15, fontWeight: '500', textAlign: 'center' },
  dimmed: { opacity: 0.6 },
  weightInput: { flex: 1, minWidth: 0, minHeight: 42, paddingVertical: 8, color: colors.text, fontSize: 16, fontVariant: ['tabular-nums'] },
  inputUnit: { color: colors.muted, fontSize: 12 },
  units: { flexDirection: 'row', gap: 4 },
  unitTarget: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  unitPill: { minWidth: 38, minHeight: 34, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: colors.control, paddingHorizontal: 8, paddingVertical: 6 },
  selectedUnit: { backgroundColor: colors.primary },
  selectedUnitText: { color: colors.onAccent },
  errorBox: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 14 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  footerContent: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22 },
});
