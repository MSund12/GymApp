import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TodayWorkout } from '@/components/today-workout';
import { WeighInCard } from '@/components/weigh-in-card';
import { WeightStorageError, weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { useLocalToday } from '@/hooks/use-local-today';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { formatDate, formatWeight, formatWeightDate, fourWeekChange, lastFourWeeks } from '@/utils/weight';

export default function HomeScreen() {
  const history = useWeightHistory();
  const date = useLocalToday();
  const latest = history.entries.at(-1);
  const recent = date ? lastFourWeeks(history.entries, date) : [];
  const change = fourWeekChange(recent, history.unit);

  return (
    <SafeAreaView style={weightStyles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={weightStyles.screen}
        contentContainerStyle={[weightStyles.content, styles.content]}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={weightStyles.title}>Home</Text>
          {date && <Text style={weightStyles.muted}>{formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}</Text>}
        </View>
        {date && <TodayWorkout date={date} firstUse={history.ready && !latest} />}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text accessibilityRole="header" style={weightStyles.heading}>Weight</Text>
            <Link href="/weight" style={[weightStyles.link, styles.details]}>View details</Link>
          </View>
          <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
          {history.ready ? (
            <View style={[weightStyles.card, styles.card]}>
              {latest ? (
                <>
                  <View style={styles.row}>
                    <Text style={[weightStyles.value, styles.value]}>
                      {formatWeight(latest.kilograms, history.unit)}{' '}
                      <Text style={styles.unit}>{history.unit}</Text>
                    </Text>
                    <Text style={styles.date}>{formatWeightDate(latest.date)}</Text>
                  </View>
                  <Text style={styles.trend}>{change ?? 'No four-week trend yet.'}</Text>
                </>
              ) : <Text style={weightStyles.muted}>No weigh-ins yet</Text>}
            </View>
          ) : (!history.error && <Text style={weightStyles.muted}>Loading your weigh-ins…</Text>)}
        </View>
        {history.ready && date && <WeighInCard history={history} defaultDate={date} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 24 },
  heading: { gap: 4 },
  section: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12 },
  details: { paddingVertical: 10 },
  card: { gap: 6 },
  value: { fontSize: 32, lineHeight: 40 },
  unit: { fontSize: 16, fontWeight: '500', color: colors.onBlue },
  date: { color: colors.onBlue, fontSize: 12, lineHeight: 16 },
  trend: { color: colors.onBlue, fontSize: 12, lineHeight: 16, fontWeight: '500' },
});
