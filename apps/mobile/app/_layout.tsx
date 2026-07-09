import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { darkPalette, palette } from '@/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const colors = isDark ? darkPalette : palette;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.ink,
          // React Navigation's headerTitleStyle only accepts fontFamily/fontSize/
          // fontWeight/color — letterSpacing has to be set on a custom headerTitle.
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.surface },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'HomeOS' }} />
      </Stack>
    </>
  );
}
