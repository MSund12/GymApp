import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { WeightAction, WeightInput, weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { type useWeightHistory } from '@/hooks/use-weight-history';
import { useWeighInForm } from '@/hooks/use-weigh-in-form';

type Props = { history: ReturnType<typeof useWeightHistory>; defaultDate: string };

export function WeighInCard({ history, defaultDate }: Props) {
  const form = useWeighInForm(history, defaultDate, true);
  const [savedDate, setSavedDate] = useState<string>();

  function save() {
    if (!form.save()) return;
    setSavedDate(form.date);
    Keyboard.dismiss();
  }

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>Log your weight</Text>
        <Text style={styles.help}>One entry per date. Saving again updates it.</Text>
      </View>
      <View style={styles.fields}>
        <WeightInput
          unit={history.unit}
          value={form.weight}
          onChange={(value) => {
            setSavedDate(undefined);
            form.changeWeight(value);
          }}
          onSubmit={save}
        />
        <DatePicker
          value={form.date}
          onChange={(value) => {
            if (value !== form.date) setSavedDate(undefined);
            form.changeDate(value);
          }}
        />
      </View>
      {form.error ? <Text accessibilityRole="alert" style={weightStyles.error}>{form.error}</Text> : null}
      <WeightAction label="Save weight" onPress={save} disabled={form.disabled} />
      {savedDate === form.date && (
        <Text accessibilityLiveRegion="polite" style={weightStyles.link}>Weight saved.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16, gap: 12, borderRadius: 20, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  help: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  fields: { gap: 10 },
});
