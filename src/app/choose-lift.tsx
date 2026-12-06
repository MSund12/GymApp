import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { PrimaryAction } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { useLiftHistory } from '@/hooks/use-lift-history';

const searchIcon = require('../../assets/exercise-picker/search.svg');

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[-–—]/g, ' ').trim();
}

export default function ChooseLiftScreen() {
  const { exerciseId, origin } = useLocalSearchParams<{ exerciseId?: string; origin?: string }>();
  const destination = origin === 'detail' ? '/lift-progress' : '/progress';
  const [query, setQuery] = useState('');
  const { state, retry } = useLiftHistory();
  const lifts = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.lifts.map((lift) => {
      const { name, detail, catalog } = workoutExerciseDetails(lift);
      return { ...lift, name, detail, search: normalizeSearch([name, detail, ...(catalog?.aliases ?? [])].join(' ')) };
    });
  }, [state]);
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const results = lifts.filter(({ search }) => terms.every((term) => search.includes(term)));

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Lift progress" onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: destination, params: { exerciseId } });
      }} />
      <FlatList
        data={results}
        keyExtractor={(lift) => lift.exerciseId}
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>Choose a lift</Text>
              <Text style={styles.description}>Select an exercise with logged working sets.</Text>
            </View>
            <View style={styles.search}>
              <View style={styles.searchIconSlot}>
                <Image source={searchIcon} style={styles.searchIcon} />
              </View>
              <TextInput
                accessibilityLabel="Search logged exercises"
                value={query}
                onChangeText={setQuery}
                placeholder="Search logged exercises"
                placeholderTextColor={colors.muted}
                selectionColor={colors.accent}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                style={styles.searchInput}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={state.status === 'loading' ? (
          <ActivityIndicator accessibilityLabel="Loading logged exercises" color={colors.accent} />
        ) : state.status === 'error' ? (
          <View style={styles.errorBlock}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load logged exercises.</Text>
            <PrimaryAction label="Try again" onPress={retry} />
          </View>
        ) : (
          <Text accessibilityLiveRegion="polite" style={styles.description}>
            {lifts.length ? 'No logged exercises match your search.' : 'Log a working set in a saved workout to choose a lift.'}
          </Text>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.detail ? `${item.name}, ${item.detail}` : item.name}
            accessibilityState={{ selected: item.exerciseId === exerciseId }}
            onPress={() => {
              Keyboard.dismiss();
              router.dismissTo({ pathname: destination, params: { exerciseId: item.exerciseId } });
            }}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.rowCopy}>
              <Text style={styles.name}>{item.name}</Text>
              {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
            </View>
            <Text aria-hidden style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12 },
  header: { gap: 15, paddingBottom: 15 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  search: {
    minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 13,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12,
  },
  searchIconSlot: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  searchIcon: { width: 15.375, height: 15.375 },
  searchInput: { flex: 1, minHeight: 44, paddingVertical: 8, color: colors.text, fontSize: 15, lineHeight: 19 },
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: colors.surface, borderRadius: 12,
  },
  rowCopy: { flex: 1, gap: 3 },
  name: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  chevron: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  separator: { height: 8 },
  pressed: { opacity: 0.75 },
  errorBlock: { gap: 8 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
