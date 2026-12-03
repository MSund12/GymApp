import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

const backIcon = require('../../assets/exercise-picker/back.svg');

export function ScreenHeader({ title, onBack, disabled, trailingAction }: {
  title: string;
  onBack: () => void;
  disabled?: boolean;
  trailingAction?: { label: string; accessibilityLabel?: string; onPress: () => void; disabled?: boolean; destructive?: boolean };
}) {
  return (
    <View style={styles.navigation}>
      <View style={trailingAction && styles.side}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onBack}
          style={({ pressed }) => [styles.back, (pressed || disabled) && styles.dimmed]}
        >
          <Image source={backIcon} style={styles.backIcon} />
        </Pressable>
      </View>
      <Text style={styles.title}>{title}</Text>
      {trailingAction ? (
        <View style={[styles.side, styles.trailing]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trailingAction.accessibilityLabel}
            accessibilityState={{ disabled: trailingAction.disabled }}
            disabled={trailingAction.disabled}
            onPress={trailingAction.onPress}
            style={({ pressed }) => [styles.action, (pressed || trailingAction.disabled) && styles.dimmed]}
          >
            <Text style={[styles.actionText, trailingAction.destructive && styles.destructive]}>{trailingAction.label}</Text>
          </Pressable>
        </View>
      ) : <View style={styles.spacer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  navigation: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
  },
  title: { flexShrink: 1, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '500' },
  back: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 13.54, height: 13.54 },
  side: { flex: 1, minWidth: 44, alignItems: 'flex-start' },
  trailing: { alignItems: 'flex-end' },
  action: { minWidth: 44, minHeight: 44, maxWidth: '100%', alignItems: 'center', justifyContent: 'center' },
  actionText: { color: colors.accent, textAlign: 'center', fontSize: 14, fontWeight: '500' },
  destructive: { color: colors.error },
  spacer: { width: 44 },
  dimmed: { opacity: 0.75 },
});
