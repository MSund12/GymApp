import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { DatePicker } from '@/components/date-picker';
import { ScreenHeader } from '@/components/screen-header';
import { WeightActionFooter, WeightInput, WeightStorageError, WeightUnitPicker, weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { useWeighInForm } from '@/hooks/use-weigh-in-form';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { formatDate, formatWeight, formatWeightDate, isValidDate, today } from '@/utils/weight';

export default function WeighInScreen() {
  const { date: requestedDate } = useLocalSearchParams<{ date?: string }>();
  const fixedDate = typeof requestedDate === 'string' && isValidDate(requestedDate) && requestedDate <= today();
  const history = useWeightHistory();
  const form = useWeighInForm(history, fixedDate ? requestedDate : today());
  const { date, entry } = form;
  const [deleteOpen, setDeleteOpen] = useState(false);
  const previous = history.entries.findLast((item) => item.date < date);
  const isToday = date === today();
  const first = history.entries.length === 0;
  const title = entry
    ? (isToday ? 'Update today’s weight' : 'Edit weigh-in')
    : (first ? 'Log your first weigh-in' : fixedDate && isToday ? 'Log today’s weight' : 'Log weight');

  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/weight');
  }

  function save() {
    if (form.save()) close();
  }

  return (
    <SafeAreaView style={weightStyles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Bodyweight" onBack={close} />
      <KeyboardAvoidingView
        style={weightStyles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[weightStyles.content, styles.content]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[weightStyles.title, (first || (fixedDate && isToday)) && styles.todayTitle]}>
              {history.ready ? title : 'Weigh-in'}
            </Text>
            {history.ready && entry && isToday && <Text style={weightStyles.muted}>Edit the weigh-in you saved for today.</Text>}
            {history.ready && !entry && fixedDate && isToday && <Text style={weightStyles.muted}>Add a weigh-in for today.</Text>}
            {history.ready && !first && !fixedDate && <Text style={weightStyles.muted}>One entry per day. Saving again updates that date.</Text>}
          </View>
          <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
          {history.ready ? (
            <>
              <View style={[styles.form, first && styles.firstForm]}>
                <WeightInput
                  unit={history.unit}
                  value={form.weight}
                  form={!first}
                  showUnitInLabel={fixedDate && isToday && !first}
                  onChange={form.changeWeight}
                  onSubmit={save}
                />
                {fixedDate ? (
                  <View style={weightStyles.field}>
                    <Text style={weightStyles.fieldLabel}>Date</Text>
                    <View style={[weightStyles.fieldControl, styles.fixedDate]}>
                      <Text style={styles.date}>
                        {formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}
                      </Text>
                      <Text style={styles.inputUnit}>{isToday ? 'Today' : date.slice(0, 4)}</Text>
                    </View>
                  </View>
                ) : (
                  <DatePicker value={date} onChange={form.changeDate} form={!first} />
                )}
                {(!fixedDate || first) && (
                  <View style={styles.row}>
                    <Text style={weightStyles.fieldLabel}>Weight unit</Text>
                    <WeightUnitPicker
                      unit={history.unit}
                      onChange={(unit) => {
                        if (unit === history.unit || !history.setUnit(unit)) return;
                        form.clearDraft();
                      }}
                    />
                  </View>
                )}
                {form.error ? <Text accessibilityRole="alert" style={weightStyles.error}>{form.error}</Text> : null}
              </View>
              {previous && (
                <View style={styles.previous}>
                  <Text style={styles.eyebrow}>PREVIOUS WEIGH-IN</Text>
                  <View style={styles.row}>
                    <Text style={weightStyles.muted}>{formatWeightDate(previous.date)}</Text>
                    <Text style={styles.date}>{formatWeight(previous.kilograms, history.unit)} {history.unit}</Text>
                  </View>
                </View>
              )}
              {entry && (
                <Pressable accessibilityRole="button" onPress={() => {
                  Keyboard.dismiss();
                  setDeleteOpen(true);
                }} style={styles.delete}>
                  <Text style={styles.deleteText}>Delete weigh-in</Text>
                </Pressable>
              )}
            </>
          ) : (!history.error && <Text style={weightStyles.muted}>Loading your weigh-ins…</Text>)}
        </ScrollView>
        <WeightActionFooter label={entry ? 'Save changes' : 'Save weight'} onPress={save} disabled={form.disabled} />
      </KeyboardAvoidingView>
      {deleteOpen && entry && (
        <ActionDialog
          title="Delete weigh-in?"
          message={`Delete the weigh-in for ${formatDate(entry.date)}?`}
          action="Delete weigh-in"
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            setDeleteOpen(false);
            if (history.removeEntry(entry.date)) close();
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 15, paddingTop: 10, paddingBottom: 16 },
  heading: { gap: 4 },
  todayTitle: { fontSize: 28, lineHeight: 36, letterSpacing: -1.2 },
  form: { padding: 16, gap: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  firstForm: { borderWidth: 0, gap: 12 },
  inputUnit: { color: colors.muted, fontSize: 13 },
  fixedDate: { minHeight: 48, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: colors.surface },
  date: { color: colors.text, fontSize: 15, flexShrink: 1, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  previous: { gap: 8, borderRadius: 20, padding: 16, backgroundColor: colors.control },
  eyebrow: { color: colors.accent, fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8 },
  delete: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  deleteText: { color: colors.error, fontSize: 14, fontWeight: '500' },
});
