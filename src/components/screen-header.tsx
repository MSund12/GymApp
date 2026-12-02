import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

const backIcon = require('../../assets/exercise-picker/back.svg');

export function ScreenHeader({ title, onBack, disabled }: { title: string; onBack: () => void; disabled?: boolean }) {
  return (
    <View style={styles.navigation}>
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
      <Text style={styles.title}>{title}</Text>
      <View style={styles.spacer} />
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
  spacer: { width: 44 },
  dimmed: { opacity: 0.75 },
});
