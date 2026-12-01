import { Link, router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ImportWeightsButton } from '@/components/import-weights-button';
import { WeightHistoryRow } from '@/components/weight-history-row';
import { colors } from '@/constants/theme';
import { useWeightHistory } from '@/hooks/use-weight-history';

export default function WeightHistoryScreen() {
  const history = useWeightHistory();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState('');

  return (
    <FlatList
      data={[...history.entries].reverse()}
      keyExtractor={(entry) => entry.date}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={{ gap: 6 }}>
            <Link href="/weight" dismissTo asChild>
              <Pressable accessibilityRole="link" style={styles.backLink}>
                <Text style={styles.link}>‹ Weight tracker</Text>
              </Pressable>
            </Link>
            <Text accessibilityRole="header" style={styles.title}>Weight history</Text>
            <Text style={styles.muted}>{history.ready ? `${history.entries.length} saved ${history.entries.length === 1 ? 'entry' : 'entries'}, newest first.` : 'Loading your history…'}</Text>
          </View>
          <ImportWeightsButton />
          {history.error ? (
            <View style={styles.errorBox}>
              <Text selectable accessibilityRole="alert" style={styles.error}>{history.error}</Text>
              {!history.ready && (
                <Pressable accessibilityRole="button" onPress={history.reload} style={styles.retryButton}>
                  <Text style={styles.link}>Try again</Text>
                </Pressable>
              )}
            </View>
          ) : null}
          {message ? <Text selectable accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}
        </View>
      }
      ListEmptyComponent={history.ready ? <Text style={styles.empty}>Your saved weigh-ins will appear here. Import a CSV or log your first weight in the Weight tab.</Text> : null}
      renderItem={({ item }) => (
        <WeightHistoryRow
          entry={item}
          unit={history.unit}
          onEdit={() => router.dismissTo({ pathname: '/weight', params: { editDate: item.date } })}
          onDelete={() => {
            setMessage('');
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
  header: { gap: 20, paddingBottom: 12 },
  backLink: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.7 },
  muted: { fontSize: 13, lineHeight: 20, color: colors.muted },
  error: { color: colors.error, fontSize: 13, lineHeight: 20 },
  errorBox: { padding: 14, backgroundColor: colors.errorSurface, borderRadius: 12 },
  retryButton: { minHeight: 44, justifyContent: 'center' },
  link: { fontSize: 13, fontWeight: '600', color: colors.accent },
  success: { fontSize: 13, color: colors.accent, lineHeight: 20 },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 20, paddingVertical: 20 },
  footer: { color: colors.muted, textAlign: 'center', paddingVertical: 24, fontSize: 11 },
});
