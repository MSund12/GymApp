import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { ImportWeightsButton } from '@/components/import-weights-button';
import { WeightHistoryRow } from '@/components/weight-history-row';
import { WeightActionFooter, WeightStorageError, weightStyles } from '@/components/weight-ui';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { formatDate } from '@/utils/weight';

export default function WeightHistoryScreen() {
  const history = useWeightHistory();
  const [message, setMessage] = useState('');
  const entries = [...history.entries].reverse();

  return (
    <View style={weightStyles.screen}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.date}
        contentContainerStyle={[weightStyles.content, styles.content]}
        ListHeaderComponent={(
          <View style={styles.header}>
            <Text accessibilityRole="header" style={weightStyles.title}>Weight history</Text>
            <Text style={weightStyles.muted}>Browse and edit your saved weigh-ins.</Text>
            <ImportWeightsButton />
            <WeightStorageError message={history.error} retry={!history.ready ? history.reload : undefined} />
            {message ? <Text accessibilityLiveRegion="polite" style={weightStyles.link}>{message}</Text> : null}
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
            {(index === 0 || entries[index - 1].date.slice(0, 7) !== item.date.slice(0, 7)) && (
              <Text accessibilityRole="header" style={weightStyles.heading}>
                {formatDate(item.date, { month: 'long', year: 'numeric' })}
              </Text>
            )}
            <WeightHistoryRow
              entry={item}
              unit={history.unit}
              onEdit={() => router.push({ pathname: '/weigh-in', params: { date: item.date } })}
              onDelete={() => {
                setMessage('');
                if (history.removeEntry(item.date)) setMessage('Entry deleted.');
              }}
            />
          </View>
        )}
      />
      <WeightActionFooter label="Log weight" onPress={() => router.push('/weigh-in')} disabled={!history.ready} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  header: { gap: 8, paddingBottom: 12 },
  group: { gap: 8 },
  separator: { height: 6 },
});
