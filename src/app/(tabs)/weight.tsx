import { Link, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WeighInCard } from '@/components/weigh-in-card';
import { WeightChart } from '@/components/weight-chart';
import { WeightHistoryRow } from '@/components/weight-history-row';
import { WeightStorageError, WeightUnitPicker, weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { useLocalToday } from '@/hooks/use-local-today';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { formatWeight, formatWeightDate, fourWeekChange, lastFourWeeks } from '@/utils/weight';

export default function WeightScreen() {
  const history = useWeightHistory();
  const date = useLocalToday();
  const latest = history.entries.at(-1);
  const change = date ? fourWeekChange(lastFourWeeks(history.entries, date), history.unit) : null;
  const recentEntries = history.entries.slice(-2).reverse();

  return (
    <SafeAreaView style={weightStyles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={weightStyles.screen}
        contentContainerStyle={[weightStyles.content, styles.content]}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text accessibilityRole="header" style={weightStyles.title}>Weight tracker</Text>
        <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
        {history.ready ? (
          <>
            {latest ? (
              <View style={[weightStyles.card, styles.summary]}>
                <View style={styles.row}>
                  <Text style={styles.eyebrow}>LATEST WEIGHT</Text>
                  <WeightUnitPicker unit={history.unit} onChange={history.setUnit} />
                </View>
                <Text style={[weightStyles.value, styles.value]}>
                  {formatWeight(latest.kilograms, history.unit)}{' '}
                  <Text style={styles.unit}>{history.unit}</Text>
                </Text>
                <View style={styles.row}>
                  <Text style={styles.date}>{formatWeightDate(latest.date)}</Text>
                  {change && <Text style={styles.badge}>{change}</Text>}
                </View>
                {history.entries.length > 1 ? (
                  <WeightChart entries={history.entries} unit={history.unit} />
                ) : <Text style={weightStyles.muted}>Log another weigh-in to see your trend.</Text>}
              </View>
            ) : (
              <View style={[weightStyles.card, styles.empty]}>
                <View style={styles.row}>
                  <Text accessibilityRole="header" style={weightStyles.heading}>No weigh-ins yet</Text>
                  <WeightUnitPicker unit={history.unit} onChange={history.setUnit} />
                </View>
                <Text style={weightStyles.muted}>Log your first weight to start tracking your trend.</Text>
              </View>
            )}
            {date && <WeighInCard history={history} today={date} />}
            {latest ? (
              <View style={styles.recents}>
                <View style={styles.row}>
                  <Text accessibilityRole="header" style={weightStyles.heading}>Recent weigh-ins</Text>
                  <Link href="/weight/history" push style={[weightStyles.link, styles.details]}>View all</Link>
                </View>
                {recentEntries.map((entry) => (
                  <WeightHistoryRow
                    key={entry.date}
                    entry={entry}
                    unit={history.unit}
                    onEdit={() => router.push({ pathname: '/weigh-in', params: { date: entry.date } })}
                  />
                ))}
              </View>
            ) : (
              <Link href="/weight/history" push style={[weightStyles.link, styles.details]}>Weight history and CSV import</Link>
            )}
          </>
        ) : (!history.error && <Text style={weightStyles.muted}>Loading your weigh-ins…</Text>)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 24 },
  summary: { gap: 4, paddingBottom: 14 },
  empty: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  eyebrow: { color: colors.onBlue, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  value: { fontSize: 40, lineHeight: 49, letterSpacing: -1.7 },
  unit: { fontWeight: '500', fontSize: 19, letterSpacing: 0, color: colors.onBlue },
  date: { color: colors.onBlue, fontSize: 12, lineHeight: 15 },
  badge: { color: colors.onBlue, backgroundColor: colors.badge, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, fontWeight: '500' },
  recents: { gap: 6 },
  details: { paddingVertical: 12 },
});
