import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { WeightActionFooter, WeightInput, WeightStorageError, WeightUnitPicker, weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { useWeighInForm } from '@/hooks/use-weigh-in-form';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { displayWeight, formatDate, isValidDate, today } from '@/utils/weight';

export default function WeighInScreen() {
  const { date: requestedDate } = useLocalSearchParams<{ date?: string }>();
  const fixedDate = typeof requestedDate === 'string' && isValidDate(requestedDate) && requestedDate <= today();
  const history = useWeightHistory();
  const form = useWeighInForm(history, fixedDate ? requestedDate : today());
  const { date, entry } = form;
  const headerHeight = useHeaderHeight();
  const previous = history.entries.findLast((item) => item.date < date);
  const isToday = date === today();
  const first = history.entries.length === 0;
  const title = entry
    ? (isToday ? 'Update today’s weight' : 'Edit weigh-in')
    : (first ? 'Log your first weigh-in' : fixedDate && isToday ? 'Log today’s weight' : 'Log weight');

  function save() {
    if (!form.save()) return;
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/weight');
  }

  return (
    <KeyboardAvoidingView
      style={weightStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        contentContainerStyle={[weightStyles.content, styles.content]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={weightStyles.title}>{history.ready ? title : 'Weigh-in'}</Text>
          {history.ready && entry && isToday && <Text style={weightStyles.muted}>Edit the weigh-in you saved for today.</Text>}
          {history.ready && !fixedDate && <Text style={weightStyles.muted}>One entry per day. Saving again updates that date.</Text>}
        </View>
        <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
        {history.ready ? (
          <>
            <View style={styles.form}>
              <WeightInput unit={history.unit} value={form.weight} onChange={form.changeWeight} onSubmit={save} />
              {fixedDate ? (
                <View style={weightStyles.field}>
                  <Text style={weightStyles.fieldLabel}>Date</Text>
                  <View style={[weightStyles.fieldControl, styles.fixedDate]}>
                    <Text style={styles.date}>
                      {formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: isToday ? undefined : 'numeric' })}
                    </Text>
                    {isToday && <Text style={styles.inputUnit}>Today</Text>}
                  </View>
                </View>
              ) : (
                <DatePicker value={date} onChange={form.changeDate} />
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
                  <Text style={weightStyles.muted}>{formatDate(previous.date)}</Text>
                  <Text style={styles.date}>{displayWeight(previous.kilograms, history.unit).toFixed(2)} {history.unit}</Text>
                </View>
              </View>
            )}
          </>
        ) : (!history.error && <Text style={weightStyles.muted}>Loading your weigh-ins…</Text>)}
      </ScrollView>
      <WeightActionFooter label={entry ? 'Save changes' : 'Save weight'} onPress={save} disabled={form.disabled} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 16 },
  heading: { gap: 4 },
  form: { padding: 16, gap: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  inputUnit: { color: colors.muted, fontSize: 13 },
  fixedDate: { paddingVertical: 10 },
  date: { color: colors.text, fontSize: 15, flexShrink: 1, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  previous: { gap: 8, borderRadius: 20, padding: 16, backgroundColor: colors.control },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
});
