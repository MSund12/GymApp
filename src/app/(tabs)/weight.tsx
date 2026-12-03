import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  const latestWeight = latest && formatWeight(latest.kilograms, history.unit);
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
                  <WeightUnitPicker unit={history.unit} onChange={history.setUnit} compact />
                </View>
                <View accessible accessibilityLabel={`${latestWeight} ${history.unit}`} style={styles.valueRow}>
                  <Text style={[weightStyles.value, styles.value]}>{latestWeight}</Text>
                  <Text style={styles.unit}>{history.unit}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.date}>{formatWeightDate(latest.date)}</Text>
                  {change && <Text style={styles.badge}>{change}</Text>}
                </View>
                {history.entries.length > 1 ? (
                  date && <WeightChart entries={history.entries} unit={history.unit} through={date} />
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
                  <Link href="/weight/history" push asChild>
                    <Pressable accessibilityRole="link" style={weightStyles.linkTarget}>
                      <Text style={weightStyles.link}>View all</Text>
                    </Pressable>
                  </Link>
                </View>
                {recentEntries.map((entry) => (
                  <WeightHistoryRow
                    key={entry.date}
                    entry={entry}
                    unit={history.unit}
                    recent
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
  eyebrow: { color: colors.onBlue, fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 1 },
  valueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 6 },
  value: { color: colors.onAccent, fontSize: 40, lineHeight: 49, letterSpacing: -1.7, includeFontPadding: false },
  unit: { color: colors.onBlue, fontWeight: '500', fontSize: 19, lineHeight: 24, includeFontPadding: false },
  date: { color: colors.onBlue, fontSize: 12, lineHeight: 15 },
  badge: { color: colors.onBlue, backgroundColor: colors.badge, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8, fontSize: 13, lineHeight: 17, fontWeight: '500', includeFontPadding: false },
  recents: { gap: 6 },
  details: { paddingVertical: 12 },
});
