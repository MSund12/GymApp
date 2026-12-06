import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryAction } from '@/components/primary-action';
import { colors } from '@/constants/theme';

export function ActionDialog({ title, name, detail, message, children, action, onConfirm, onCancel, cancelLabel = 'Cancel', busy, error, confirmDisabled, actionsInline }: {
  title: string;
  name?: string;
  detail?: string;
  message?: string;
  children?: ReactNode;
  action?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
  busy?: boolean;
  error?: string;
  confirmDisabled?: boolean;
  actionsInline?: boolean;
}) {
  const cancel = onCancel && (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={onCancel}
      style={({ pressed }) => [styles.cancel, (pressed || busy) && styles.pressed]}>
      <Text style={styles.cancelText}>{cancelLabel}</Text>
    </Pressable>
  );
  const confirm = action && onConfirm && <PrimaryAction label={action} onPress={onConfirm} disabled={busy || confirmDisabled} />;
  return (
    <Modal transparent animationType="fade" onRequestClose={() => { if (!busy) (onCancel ?? onConfirm)?.(); }}>
      <View style={styles.scrim}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
          <View accessibilityViewIsModal role="dialog" accessibilityLabel={title} style={styles.card}>
            <View style={[styles.copy, detail && styles.detailedCopy]}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {(name || detail) && (
                <View style={styles.subject}>
                  {name && <Text style={styles.name}>{name}</Text>}
                  {detail && <Text style={styles.description}>{detail}</Text>}
                </View>
              )}
              {message && <Text style={styles.description}>{message}</Text>}
              {children}
              {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
            </View>
            {actionsInline ? (
              <View style={styles.inlineActions}>
                {cancel && <View style={styles.inlineAction}>{cancel}</View>}
                <View style={styles.inlineAction}>{confirm}</View>
              </View>
            ) : <>{confirm}{cancel}</>}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  scroll: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  card: {
    width: '100%', maxWidth: 344, padding: 20, gap: 13, backgroundColor: colors.surface,
    borderRadius: 20, borderWidth: 1, borderColor: colors.border,
  },
  copy: { gap: 6 },
  detailedCopy: { gap: 8 },
  subject: { gap: 2 },
  title: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  name: { color: colors.text, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  description: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  cancel: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 8 },
  cancelText: { color: colors.accent, fontSize: 15, lineHeight: 19, fontWeight: '500', textAlign: 'center' },
  pressed: { opacity: 0.75 },
  inlineActions: { flexDirection: 'row', gap: 8 },
  inlineAction: { flex: 1 },
});
