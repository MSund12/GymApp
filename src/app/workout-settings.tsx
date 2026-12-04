import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryAction } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import type { WarmUpAvailability } from '@/data/workout-settings';
import { useWorkoutSettings } from '@/hooks/use-workout-settings';

const selectedRadio = require('../../assets/workout/radio-selected.svg');
const emptyRadio = require('../../assets/workout/radio-unselected.svg');
const warmUpOptions: { value: WarmUpAvailability; label: string }[] = [
  { value: 'every', label: 'Every exercise' },
  { value: 'first', label: 'First exercise only' },
  { value: 'none', label: 'None' },
];

export default function WorkoutSettingsScreen() {
  const { settings, status, saving, saveFailed, reload, update } = useWorkoutSettings();

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Workout settings" onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/workouts');
      }} />
      <ScrollView contentContainerStyle={styles.content}>
        {status === 'loading' && <ActivityIndicator accessibilityLabel="Loading workout settings" color={colors.accent} />}
        {status === 'error' && (
          <View style={styles.section}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load workout settings.</Text>
            <PrimaryAction label="Try again" onPress={reload} />
          </View>
        )}
        {status === 'ready' && (
          <>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.heading}>Warm-up sets</Text>
              <View style={styles.choices}>
                {warmUpOptions.map(({ value, label }) => {
                  const checked = value === settings.warmUp;
                  return (
                    <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked, disabled: saving }}
                      disabled={saving}
                      onPress={() => { if (!checked) void update({ ...settings, warmUp: value }); }}
                      style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                      <Text style={[styles.label, styles.optionLabel]}>{label}</Text>
                      <Image accessible={false} source={checked ? selectedRadio : emptyRadio} style={styles.radio} />
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.heading}>Workout load unit</Text>
              <View style={styles.units}>
                {(['kg', 'lb'] as const).map((unit) => {
                  const checked = unit === settings.loadUnit;
                  return (
                    <Pressable key={unit} accessibilityRole="radio" accessibilityState={{ checked, disabled: saving }}
                      disabled={saving}
                      onPress={() => { if (!checked) void update({ ...settings, loadUnit: unit }); }}
                      style={({ pressed }) => [styles.unit, checked && styles.selected, pressed && styles.pressed]}>
                      <Text style={[styles.label, checked ? styles.selectedLabel : styles.unitLabel]}>{unit}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.hint}>Weigh-ins use their own unit setting.</Text>
            </View>
            {saveFailed && <Text accessibilityRole="alert" style={styles.error}>Couldn’t save workout settings. Try selecting the option again.</Text>}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12, gap: 24 },
  section: { gap: 10 },
  heading: { color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  choices: { gap: 6 },
  option: {
    minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 10, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surface, borderRadius: 12,
  },
  label: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  optionLabel: { flexShrink: 1 },
  radio: { width: 22, height: 22 },
  units: { flexDirection: 'row', gap: 6 },
  unit: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.control, borderRadius: 12 },
  unitLabel: { color: colors.accent },
  selected: { backgroundColor: colors.primary },
  selectedLabel: { color: colors.onAccent },
  pressed: { opacity: 0.75 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
