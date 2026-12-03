import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ImportWeightsButton } from '@/components/import-weights-button';
import { ScreenHeader } from '@/components/screen-header';
import { WeightHistoryRow } from '@/components/weight-history-row';
import { WeightActionFooter, WeightStorageError, weightStyles } from '@/components/weight-ui';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { formatDate } from '@/utils/weight';

export default function WeightHistoryScreen() {
  const history = useWeightHistory();
  const entries = [...history.entries].reverse();
  const currentMonth = entries[0] && formatDate(entries[0].date, { month: 'long', year: 'numeric' });

  return (
    <SafeAreaView style={weightStyles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Bodyweight" onBack={() => router.canGoBack() ? router.back() : router.replace('/weight')} />
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.date}
        contentContainerStyle={[weightStyles.content, styles.content]}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={weightStyles.title}>Weight history</Text>
              <Text style={[weightStyles.muted, styles.subtitle]}>Browse and edit your saved weigh-ins.</Text>
            </View>
            <ImportWeightsButton heading={currentMonth} />
            <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
          </View>
        )}
        ListEmptyComponent={(
          history.ready
            ? <Text style={weightStyles.muted}>No weigh-ins yet.</Text>
            : history.error ? null : <Text style={weightStyles.muted}>Loading your weigh-ins…</Text>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item, index }) => (
          <View style={styles.group}>
            {(index > 0 && entries[index - 1].date.slice(0, 7) !== item.date.slice(0, 7)) && (
              <Text accessibilityRole="header" style={weightStyles.month}>
                {formatDate(item.date, { month: 'long', year: 'numeric' })}
              </Text>
            )}
            <WeightHistoryRow
              entry={item}
              unit={history.unit}
              onEdit={() => router.dismissTo({ pathname: '/weight', params: { editDate: item.date, editRequest: String(Date.now()) } })}
            />
          </View>
        )}
      />
      <WeightActionFooter label="Log weight" onPress={() => router.push('/weigh-in')} disabled={!history.ready} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 10, paddingBottom: 24 },
  header: { gap: 11, paddingBottom: 11 },
  heading: { gap: 4 },
  subtitle: { lineHeight: 18 },
  group: { gap: 8 },
  separator: { height: 6 },
});
