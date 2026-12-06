import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { PrimaryAction, PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { deleteDayNote, getDayNote, saveDayNote } from '@/data/day-note-storage';
import { formatDate, isValidDate } from '@/utils/weight';

type LoadState = { status: 'loading' | 'error' } | { status: 'ready'; savedText: string };
type EditStatus = 'idle' | 'saving' | 'save-error' | 'confirm-delete' | 'deleting' | 'delete-error' | 'done';

function close(date?: string) {
  Keyboard.dismiss();
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/workout-history', params: { view: 'calendar', date } });
}

function DayNote({ date }: { date?: string }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<EditStatus>('idle');
  const writing = useRef(false);
  const deleting = status === 'deleting';
  const busy = status === 'saving' || deleting || status === 'done';
  const showDeleteDialog = status === 'confirm-delete' || deleting || status === 'delete-error';
  const hasSavedNote = load.status === 'ready' && load.savedText !== '';
  const changed = load.status === 'ready' && text.trim() !== load.savedText;
  const dateLabel = date && formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    if (!date) return;
    let active = true;
    void getDayNote(date).then((body) => {
      if (!active) return;
      const savedText = body ?? '';
      setText(savedText);
      setLoad({ status: 'ready', savedText });
    }, () => { if (active) setLoad({ status: 'error' }); });
    return () => { active = false; };
  }, [attempt, date]);

  usePreventRemove(status === 'saving' || deleting, () => {});
  useEffect(() => {
    if (status === 'done') close(date);
  }, [date, status]);

  function requestDelete() {
    if (busy || writing.current || !hasSavedNote) return;
    Keyboard.dismiss();
    setStatus('confirm-delete');
  }

  async function commit(action: 'save' | 'delete') {
    if (!date || busy || writing.current) return;
    const remove = action === 'delete';
    writing.current = true;
    setStatus(remove ? 'deleting' : 'saving');
    Keyboard.dismiss();
    try {
      if (remove) await deleteDayNote(date);
      else await saveDayNote(date, text);
      setStatus('done');
    } catch {
      setStatus(remove ? 'delete-error' : 'save-error');
    } finally {
      writing.current = false;
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="History" onBack={() => close(date)} disabled={busy}
        trailingAction={hasSavedNote ? {
          label: 'Delete', accessibilityLabel: 'Delete note', onPress: requestDelete, disabled: busy, destructive: true,
        } : undefined}
      />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Day note</Text>
          {dateLabel && <Text style={styles.date}>{dateLabel}</Text>}
        </View>
        {!date ? <Text accessibilityRole="alert" style={styles.detail}>Select a date in the calendar to write a note.</Text>
          : load.status === 'loading' ? <ActivityIndicator accessibilityLabel="Loading day note" color={colors.accent} />
          : load.status === 'error' ? (
            <>
              <Text accessibilityRole="alert" style={styles.error}>Couldn’t load this note.</Text>
              <PrimaryAction label="Try again" onPress={() => {
                setLoad({ status: 'loading' });
                setAttempt((value) => value + 1);
              }} />
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Notes</Text>
                <TextInput
                  accessibilityLabel="Notes"
                  multiline
                  textAlignVertical="top"
                  value={text}
                  onChangeText={setText}
                  editable={!busy}
                  placeholder="Write a note about this day…"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
              </View>
              <Text style={styles.detail}>This note is saved to the selected date.</Text>
              {status === 'save-error' && <Text accessibilityRole="alert" style={styles.error}>Couldn’t save this note. Try again.</Text>}
            </>
          )}
      </ScrollView>
      {load.status === 'ready' && (
        <PrimaryActionFooter label={status === 'saving' ? 'Saving note…' : 'Save note'} disabled={!changed || busy}
          onPress={() => {
            if (text.trim()) void commit('save');
            else requestDelete();
          }}
        />
      )}
      {showDeleteDialog && (
        <ActionDialog title="Delete note?" detail={dateLabel}
          message="This will permanently delete the note for this date."
          action={deleting ? 'Deleting note…' : 'Delete note'}
          busy={deleting}
          error={status === 'delete-error' ? 'Couldn’t delete this note. Try again.' : undefined}
          onConfirm={() => void commit('delete')}
          onCancel={() => { if (!writing.current) setStatus('idle'); }}
        />
      )}
    </SafeAreaView>
  );
}

export default function DayNoteScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const selectedDate = typeof date === 'string' && isValidDate(date) ? date : undefined;
  return <DayNote key={selectedDate} date={selectedDate} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12, gap: 15 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  date: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  field: { gap: 6 },
  label: { color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  input: {
    height: 176, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
    paddingHorizontal: 16, paddingVertical: 15, color: colors.text, fontSize: 15, lineHeight: 19,
  },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  error: { color: colors.error, fontSize: 13, lineHeight: 18 },
});
