import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { muscles, type Exercise, type ExerciseVariant, type Muscle } from '@/data/exercise-catalog';

export function WorkoutButton({ label, onPress, disabled, variant = 'primary' }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        workoutStyles.button,
        variant === 'primary' ? workoutStyles.primaryButton : workoutStyles.secondaryButton,
        (disabled || pressed) && workoutStyles.dimmed,
      ]}
    >
      <Text style={[
        workoutStyles.buttonText,
        variant === 'primary' && workoutStyles.primaryButtonText,
        variant === 'danger' && workoutStyles.errorText,
      ]}>{label}</Text>
    </Pressable>
  );
}

export function MuscleTargets({ exercise, variant }: { exercise: Exercise; variant?: ExerciseVariant }) {
  const primary = variant?.primaryMuscles ?? exercise.primaryMuscles;
  const second = variant?.secondPrimaryMuscle ?? exercise.secondPrimaryMuscle;
  const secondary = variant?.secondaryMuscles ?? exercise.secondaryMuscles;
  const labels = (ids: readonly Muscle[]) => ids.map((id) => muscles[id].label).join(', ');
  return (
    <View style={workoutStyles.targets}>
      <Text style={workoutStyles.muted}><Text style={workoutStyles.targetLabel}>Primary </Text>{labels(primary)}</Text>
      {second && <Text style={workoutStyles.muted}><Text style={workoutStyles.targetLabel}>Second primary </Text>{muscles[second].label}</Text>}
      <Text style={workoutStyles.muted}><Text style={workoutStyles.targetLabel}>Secondary </Text>{secondary.length ? labels(secondary) : 'None'}</Text>
    </View>
  );
}

export function confirmRemoval(title: string, message: string, remove: () => void, label: string) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) remove();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, style: 'destructive', onPress: remove },
  ]);
}

export const workoutStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  card: { gap: 14, padding: 16, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  targets: { gap: 2 },
  targetLabel: { color: colors.text, fontWeight: '600' },
  input: {
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: colors.control,
    borderRadius: 10, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 16,
  },
  button: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  primaryButton: { backgroundColor: colors.accent },
  secondaryButton: { backgroundColor: colors.control, borderWidth: 1, borderColor: colors.border },
  buttonText: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center' },
  primaryButtonText: { color: colors.onAccent },
  dimmed: { opacity: 0.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.control },
  selectedChip: { borderColor: colors.accent, backgroundColor: colors.selected },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  errorText: { color: colors.error },
  errorBox: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 12, gap: 8 },
});
