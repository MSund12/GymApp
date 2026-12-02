import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { exerciseCatalog } from '@/data/exercise-catalog';
import type { Routine } from '@/data/routine';
import { listRoutines } from '@/data/routine-storage';

const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

type RoutinesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; routines: Routine[] };

function RoutineCard({ routine }: { routine: Routine }) {
  const exerciseCount = routine.exercises.length;
  const setCount = routine.exercises.reduce((total, exercise) => total + exercise.targetWorkingSets, 0);
  const schedule = routine.weekdays.map((day) => weekdayLabels[day]).join(', ');

  return (
    <View style={styles.routineCard}>
      <Text style={styles.routineName}>{routine.name}</Text>
      <Text style={styles.routineDetail}>
        {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'} · {setCount} {setCount === 1 ? 'working set' : 'working sets'}
      </Text>
      <Text style={styles.schedule}>{schedule || 'No repeat days'}</Text>
    </View>
  );
}

export default function WorkoutsScreen() {
  const { exerciseId, variantId } = useLocalSearchParams<{ exerciseId?: string; variantId?: string }>();
  const selectedExercise = exerciseCatalog.find((exercise) => exercise.id === exerciseId);
  const selectedVariant = selectedExercise?.variants?.find((variant) => variant.id === variantId);
  const [state, setState] = useState<RoutinesState>({ status: 'loading' });
  const latestRequest = useRef(0);

  const loadRoutines = useCallback(async () => {
    const request = ++latestRequest.current;
    setState((current) => current.status === 'ready' ? current : { status: 'loading' });

    try {
      const routines = await listRoutines();
      if (request === latestRequest.current) setState({ status: 'ready', routines });
    } catch {
      if (request === latestRequest.current) setState({ status: 'error' });
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadRoutines();
    return () => { latestRequest.current += 1; };
  }, [loadRoutines]));

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      data={state.status === 'ready' ? state.routines : []}
      keyExtractor={(routine) => routine.id}
      renderItem={({ item }) => <RoutineCard routine={item} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={(
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>Workouts</Text>
            <Link href="/exercise-picker" push asChild>
              <Pressable style={({ pressed }) => [styles.browse, pressed && styles.pressed]}>
                <Text style={styles.browseText}>Browse exercises</Text>
              </Pressable>
            </Link>
          </View>
          {selectedExercise && (
            <Text accessibilityLiveRegion="polite" style={styles.routineDetail}>
              Selected exercise · {selectedExercise.name}{selectedVariant ? ` · ${selectedVariant.label}` : ''}
            </Text>
          )}
          <Text accessibilityRole="header" style={styles.sectionTitle}>Your routines</Text>
        </View>
      )}
      ListEmptyComponent={state.status === 'loading' ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text accessibilityLiveRegion="polite" style={styles.routineDetail}>Loading routines…</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.errorCard}>
          <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t load your routines.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={loadRoutines}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.sectionTitle}>No routines yet</Text>
          <Text style={styles.routineDetail}>Save a set of exercises you can repeat.</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    paddingTop: 20, paddingBottom: 24,
  },
  header: { gap: 20, paddingBottom: 12 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  browse: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 12, backgroundColor: colors.surface,
  },
  browseText: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  pressed: { opacity: 0.75 },
  title: { color: colors.text, fontSize: 34, fontWeight: '700', letterSpacing: -1 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  routineCard: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  emptyCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 4 },
  routineName: { color: colors.text, fontSize: 16, lineHeight: 20, fontWeight: '700' },
  routineDetail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  schedule: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  separator: { height: 8 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  errorCard: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 14 },
  errorText: { color: colors.error, fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  retryText: { color: colors.accent, fontSize: 14, fontWeight: '500' },
});
