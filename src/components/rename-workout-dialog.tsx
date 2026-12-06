import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionDialog } from '@/components/action-dialog';
import { colors } from '@/constants/theme';

export function RenameWorkoutDialog({ name, onSave, onCancel }: {
  name: string;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const saving = useRef(false);

  async function save() {
    const trimmed = value.trim();
    if (!trimmed || saving.current) return;
    saving.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await onSave(trimmed);
    } catch {
      saving.current = false;
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <ActionDialog title="Rename workout" action="Save name" actionsInline busy={busy}
      confirmDisabled={!value.trim()} error={failed ? 'Couldn’t save the workout name. Try again.' : undefined}
      onConfirm={() => void save()} onCancel={onCancel}>
      <View style={styles.field}>
        <Text style={styles.label}>Workout name</Text>
        <TextInput accessibilityLabel="Workout name" editable={!busy} value={value} onChangeText={setValue}
          returnKeyType="done" onSubmitEditing={() => void save()} selectionColor={colors.accent} style={styles.input} />
      </View>
    </ActionDialog>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6, marginTop: 8 },
  label: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  input: {
    minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1,
    borderColor: colors.accent, backgroundColor: colors.background, color: colors.text, fontSize: 15,
  },
});
