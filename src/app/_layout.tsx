import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { WorkoutSettingsProvider } from '@/hooks/use-workout-settings';

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

export default function RootLayout() {
  return (
    <WorkoutSettingsProvider>
      <Navigation />
    </WorkoutSettingsProvider>
  );
}

function Navigation() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="light" />
        <Stack screenOptions={{
          title: 'Bodyweight',
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTitleStyle: { color: colors.text },
          headerTintColor: colors.icon,
          contentStyle: { backgroundColor: colors.background },
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="exercise-picker" options={{ headerShown: false }} />
          <Stack.Screen name="routine-editor" options={{ headerShown: false }} />
          <Stack.Screen name="active-workout" options={{ headerShown: false }} />
          <Stack.Screen name="workout-summary" options={{ headerShown: false }} />
          <Stack.Screen name="weigh-in" options={{ headerShown: false }} />
          <Stack.Screen name="weight/history" options={{ headerShown: false }} />
          <Stack.Protected guard={Platform.OS !== 'web'}>
            <Stack.Screen name="choose-lift" options={{ headerShown: false }} />
            <Stack.Screen name="lift-progress" options={{ headerShown: false }} />
            <Stack.Screen name="rest-timer" options={{ headerShown: false }} />
            <Stack.Screen name="day-note" options={{ headerShown: false }} />
            <Stack.Screen name="workout-settings" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
