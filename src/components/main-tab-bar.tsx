import { Image } from 'expo-image';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

const icons: Record<string, { source: number; width: number; height: number; slotHeight?: number }> = {
  index: { source: require('../../assets/home-tab.svg'), width: 15.075, height: 16.575 },
  weight: { source: require('../../assets/weighing-scale.png'), width: 16, height: 16 },
  workouts: { source: require('../../assets/workouts-tab.png'), width: 17, height: 16 },
  'workout-history': { source: require('../../assets/calendar/calendar.svg'), width: 15.5, height: 17 },
  progress: { source: require('../../assets/progress-tab.svg'), width: 10.6875, height: 13.6875, slotHeight: 18 },
};
const tabsToPrepare = ['progress', 'weight', 'workouts', 'workout-history'] as const;

export function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const nextTabToPrepare = useRef(0);

  useEffect(() => {
    let pending: ReturnType<typeof requestIdleCallback> | undefined;
    function prepareNext() {
      const tab = tabsToPrepare[nextTabToPrepare.current];
      if (!tab) return;
      pending = requestIdleCallback(() => {
        nextTabToPrepare.current += 1;
        navigation.preload(tab);
        prepareNext();
      });
    }
    prepareNext();
    return () => {
      if (pending !== undefined) cancelIdleCallback(pending);
    };
  }, [navigation]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View role="tablist" style={[styles.bar, {
      paddingBottom: Math.max(insets.bottom, 7),
      paddingLeft: Math.max(insets.left, 8),
      paddingRight: Math.max(insets.right, 8),
    }]}>
      {state.routes.map((route, index) => {
        const selected = state.index === index;
        const label = descriptors[route.key].options.title ?? route.name;
        const icon = icons[route.name];
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            aria-selected={selected}
            style={styles.target}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
          >
            <View style={[styles.pill, selected && styles.current]}>
              {icon && (
                <Image source={icon.source} style={{
                  width: icon.width,
                  height: icon.height,
                  marginVertical: ((icon.slotHeight ?? icon.height) - icon.height) / 2,
                }} tintColor={colors.icon} />
              )}
              <Text style={[styles.label, selected && styles.currentLabel]}>{label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 7 },
  target: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { width: '100%', maxWidth: 70, minHeight: 52, borderWidth: 1, borderColor: 'transparent', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 5, gap: 4, alignItems: 'center', justifyContent: 'center' },
  current: { backgroundColor: colors.control, borderColor: colors.control },
  label: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '500', textAlign: 'center' },
  currentLabel: { color: colors.accent, fontWeight: '700' },
});
