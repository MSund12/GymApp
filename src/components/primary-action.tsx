import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function PrimaryAction({ label, onPress, disabled }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

export function PrimaryActionFooter(props: ActionProps) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.footer, { paddingBottom: Math.max(bottom, 12) }]}>
      <View style={styles.footerContent}>
        <PrimaryAction {...props} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 10 },
  actionText: { color: colors.onAccent, fontSize: 15, fontWeight: '500', textAlign: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  footerContent: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22 },
});
