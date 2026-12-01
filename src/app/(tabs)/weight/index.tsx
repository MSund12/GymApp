import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatePicker } from '@/components/date-picker';
import { WeightHistoryRow } from '@/components/weight-history-row';
import { colors } from '@/constants/theme';
import { WeightChart } from '@/components/weight-chart';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { displayWeight, formatDate, isValidDate, parseWeight, today, upsertEntry, type WeightEntry, type WeightUnit } from '@/utils/weight';

export default function WeightScreen() {
  const history = useWeightHistory();
  const { editDate } = useLocalSearchParams<{ editDate?: string }>();
  const list = useRef<FlatList<WeightEntry>>(null);
  const insets = useSafeAreaInsets();
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(today);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const latest = history.entries[history.entries.length - 1];
  const updating = history.entries.some((entry) => entry.date === date);
  const recentEntries = history.entries.slice(-6).reverse();

  const editEntry = useCallback((entry: WeightEntry) => {
    setDate(entry.date);
    setWeight(displayWeight(entry.kilograms, history.unit).toFixed(2));
    setMessage('Edit the entry below, then tap Update weight.');
    setFormError('');
    list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [history.unit]);

  useFocusEffect(useCallback(() => {
    if (!history.ready || typeof editDate !== 'string') return;
    const entry = history.entries.find((item) => item.date === editDate);
    router.setParams({ editDate: undefined });
    if (entry) editEntry(entry);
  }, [editDate, history.ready, history.entries, editEntry]));

  function saveEntry() {
    setMessage('');
    const kilograms = parseWeight(weight, history.unit);
    if (kilograms === null) {
      setFormError(`Enter a weight greater than 0 and no more than ${history.unit === 'kg' ? '1,000 kg' : '2,204.62 lb'}, using up to 2 decimal places.`);
      return;
    }
    if (!isValidDate(date) || date > today()) {
      setFormError('Choose today or an earlier date.');
      return;
    }
    if (history.save({ unit: history.unit, entries: upsertEntry(history.entries, { date, kilograms }) })) {
      setWeight('');
      setFormError('');
      setMessage(updating ? 'Entry updated.' : 'Weight saved.');
      Keyboard.dismiss();
    }
  }

  function changeUnit(unit: WeightUnit) {
    if (unit === history.unit) return;
    if (history.save({ entries: history.entries, unit })) {
      // Clear unsubmitted input so a unit change cannot reinterpret a measurement.
      setWeight('');
      setFormError('');
      setMessage('');
    }
  }

  return (
    <FlatList
      ref={list}
      data={recentEntries}
      keyExtractor={(entry) => entry.date}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.sections}>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text accessibilityRole="header" style={styles.title}>Weight tracker</Text>
              <Text style={styles.muted}>A simple view of your weight over time.</Text>
            </View>
            <View style={styles.unitSwitch} accessibilityLabel="Weight unit">
              {(['kg', 'lb'] as const).map((unit) => (
                <Pressable
                  key={unit}
                  accessibilityRole="button"
                  accessibilityLabel={unit === 'kg' ? 'Kilograms' : 'Pounds'}
                  accessibilityState={{ selected: history.unit === unit, disabled: !history.ready }}
                  disabled={!history.ready}
                  onPress={() => changeUnit(unit)}
                  style={[styles.unitButton, history.unit === unit && styles.unitSelected]}
                >
                  <Text style={[styles.unitText, history.unit === unit && styles.unitTextSelected]}>{unit}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {history.error ? (
            <View style={styles.errorBox}>
              <Text selectable accessibilityRole="alert" style={styles.error}>{history.error}</Text>
              {!history.ready && <Pressable accessibilityRole="button" onPress={history.reload} style={styles.retryButton}><Text style={styles.link}>Try again</Text></Pressable>}
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.label}>LATEST WEIGHT</Text>
            <Text selectable style={styles.latestWeight}>
              {latest ? displayWeight(latest.kilograms, history.unit).toFixed(2) : '—'}
              <Text style={styles.latestUnit}> {history.unit}</Text>
            </Text>
            <Text style={styles.muted}>
              {!history.ready ? 'Loading your history…' : latest ? formatDate(latest.date) : 'No entries yet'}
            </Text>
            <View style={styles.chart}>
              <WeightChart entries={history.entries} unit={history.unit} />
            </View>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Log your weight</Text>
            <Text style={styles.muted}>One entry per day. Saving the same date updates it.</Text>
            <View style={styles.fields}>
              <View style={styles.weightField}>
                <Text style={styles.fieldLabel}>Weight ({history.unit})</Text>
                <TextInput
                  accessibilityLabel={`Weight in ${history.unit}`}
                  style={styles.input}
                  value={weight}
                  onChangeText={(value) => { setWeight(value); setMessage(''); setFormError(''); }}
                  placeholder={history.unit === 'kg' ? 'e.g. 75.5' : 'e.g. 166.4'}
                  placeholderTextColor={colors.placeholder}
                  keyboardAppearance="dark"
                  selectionColor={colors.accent}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  onSubmitEditing={saveEntry}
                  editable={history.ready}
                  maxLength={9}
                />
              </View>
              <DatePicker
                value={date}
                onChange={(value) => { setDate(value); setMessage(''); setFormError(''); }}
                disabled={!history.ready}
              />
            </View>
            {formError ? <Text selectable accessibilityRole="alert" style={styles.error}>{formError}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !history.ready }}
              disabled={!history.ready}
              onPress={saveEntry}
              style={({ pressed }) => [styles.saveButton, (!history.ready || pressed) && styles.dimmed]}
            >
              <Text style={styles.saveText}>{updating ? 'Update weight' : 'Save weight'}</Text>
            </Pressable>
            {message ? <Text selectable accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}
          </View>

          <View style={styles.historyHeading}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Recent logs</Text>
            <Link href="/weight/history" asChild>
              <Pressable accessibilityRole="link" style={styles.historyAction}>
                <Text style={styles.link}>View all</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      }
      ListEmptyComponent={<Text style={styles.emptyHistory}>{history.ready ? 'Your saved weigh-ins will appear here.' : 'Loading your history…'}</Text>}
      renderItem={({ item }) => (
        <WeightHistoryRow
          entry={item}
          unit={history.unit}
          onEdit={() => editEntry(item)}
          onDelete={() => {
            if (history.save({ unit: history.unit, entries: history.entries.filter((entry) => entry.date !== item.date) })) {
              setMessage('Entry deleted.');
            }
          }}
        />
      )}
      ListFooterComponent={<Text style={styles.footer}>Saved on this device.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20 },
  sections: { gap: 20 },
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  headingCopy: { flexShrink: 1, gap: 6 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.7 },
  muted: { fontSize: 13, lineHeight: 20, color: colors.muted },
  unitSwitch: { flexDirection: 'row', backgroundColor: colors.control, borderRadius: 12, padding: 3 },
  unitButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  unitSelected: { backgroundColor: colors.selected },
  unitText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  unitTextSelected: { color: colors.text },
  card: { backgroundColor: colors.surface, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.border, gap: 8 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.3, color: colors.muted },
  latestWeight: { fontSize: 38, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  latestUnit: { fontSize: 18, fontWeight: '500', color: colors.muted },
  chart: { paddingTop: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  fields: { gap: 12, paddingVertical: 10 },
  weightField: { gap: 8 },
  fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  input: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 10, color: colors.text, backgroundColor: colors.control, fontSize: 16, fontVariant: ['tabular-nums'] },
  saveButton: { backgroundColor: colors.accent, minHeight: 48, padding: 14, borderRadius: 12, alignItems: 'center' },
  saveText: { color: colors.onAccent, fontSize: 15, fontWeight: '600' },
  dimmed: { opacity: 0.55 },
  success: { fontSize: 13, color: colors.accent, lineHeight: 20 },
  error: { color: colors.error, fontSize: 13, lineHeight: 20 },
  errorBox: { padding: 14, backgroundColor: colors.errorSurface, borderRadius: 12 },
  retryButton: { minHeight: 44, justifyContent: 'center' },
  historyHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 4 },
  historyAction: { minWidth: 50, minHeight: 44, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center' },
  link: { fontSize: 13, fontWeight: '600', color: colors.accent },
  emptyHistory: { color: colors.muted, fontSize: 13, paddingVertical: 20 },
  footer: { color: colors.muted, textAlign: 'center', paddingVertical: 24, fontSize: 11 },
});
